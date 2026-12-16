import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const phpSupport = spawnSync(
    'php',
    ['-r', 'exit(extension_loaded("pdo_sqlite") ? 0 : 1);'],
    { stdio: 'ignore', timeout: 5000 }
).status === 0;

const getAvailablePort = async () => {
    const server = createServer();
    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });
    const { port } = server.address();
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    return port;
};

const waitForServer = async (server, baseUrl) => {
    for (let attempt = 0; attempt < 50; attempt++) {
        if (server.exitCode !== null) throw new Error('PHP API server exited before becoming ready');
        try {
            const response = await fetch(`${baseUrl}/api/health`);
            if (response.ok) return;
        } catch {
            await new Promise((resolve) => setTimeout(resolve, 50));
        }
    }
    throw new Error('PHP API server did not become ready');
};

test('PHP shared-host API preserves authenticated local API behavior', {
    skip: phpSupport ? false : 'PHP CLI with PDO_SQLite is unavailable'
}, async (context) => {
    const dataDirectory = mkdtempSync(path.join(os.tmpdir(), 'cryptosignal-php-api-'));
    const port = await getAvailablePort();
    const server = spawn('php', [
        '-S', `127.0.0.1:${port}`,
        '-t', path.join(root, 'public'),
        path.join(root, 'public', 'api', 'handler.php')
    ], {
        cwd: root,
        env: {
            ...process.env,
            CRYPTOSIGNAL_DB_PATH: path.join(dataDirectory, 'test.sqlite')
        },
        stdio: 'ignore'
    });
    const baseUrl = `http://127.0.0.1:${port}`;

    context.after(async () => {
        if (server.exitCode === null && server.signalCode === null) {
            const closed = once(server, 'close');
            server.kill();
            await Promise.race([
                closed,
                new Promise((resolve) => setTimeout(resolve, 2000))
            ]);
        }
        rmSync(dataDirectory, { recursive: true, force: true });
    });

    await waitForServer(server, baseUrl);

    const request = async (route, { method = 'GET', body, token, methodOverride, status = 200 } = {}) => {
        const headers = {};
        if (body !== undefined) headers['Content-Type'] = 'application/json';
        if (token) headers.Authorization = `Bearer ${token}`;
        if (methodOverride) headers['X-HTTP-Method-Override'] = methodOverride;
        const response = await fetch(`${baseUrl}${route}`, {
            method,
            headers,
            ...(body === undefined ? {} : { body: JSON.stringify(body) })
        });
        const payload = await response.json();
        assert.equal(response.status, status, `${method} ${route}: ${JSON.stringify(payload)}`);
        return payload;
    };

    assert.equal((await request('/api/auth/setup-status')).setupRequired, true);
    const unsupportedNewsProvider = await request('/api/market/news?provider=invalid', { status: 400 });
    assert.equal(unsupportedNewsProvider.error, 'Unsupported news provider');
    const setup = await request('/api/auth/setup', {
        method: 'POST',
        body: { username: 'مدیر تست', password: 'secure passphrase' },
        status: 201
    });
    const adminToken = setup.user.token;
    await request('/api/admin/users', {
        method: 'POST',
        token: adminToken,
        body: { username: 'member.one', password: 'member passphrase' },
        status: 201
    });

    const member = await request('/api/auth/login', {
        method: 'POST',
        body: { username: 'member.one', password: 'member passphrase' }
    });
    const memberToken = member.user.token;
    await request('/api/storage/app_config', {
        method: 'POST',
        methodOverride: 'PUT',
        token: memberToken,
        body: { value: { marker: 'private' } }
    });
    assert.equal((await request('/api/storage/app_config', { token: adminToken })).data, null);
    await request('/api/storage/app_ui', {
        method: 'POST',
        methodOverride: 'PATCH',
        token: memberToken,
        body: { field: 'alertsEnabled', value: false }
    });
    await request('/api/storage/app_ui', {
        method: 'POST',
        methodOverride: 'PATCH',
        token: memberToken,
        body: {
            field: 'dashboardVisibility',
            value: { marketSidebar: false, mainContent: true }
        }
    });
    await request('/api/storage/app_ui', {
        method: 'POST',
        methodOverride: 'PATCH',
        token: memberToken,
        body: { field: 'strategy', value: 'RSI' }
    });
    await request('/api/storage/app_ui', {
        method: 'POST',
        methodOverride: 'PATCH',
        token: memberToken,
        body: { field: 'timeFrame', value: '1h' }
    });
    assert.equal((await request('/api/storage/app_ui', { token: memberToken })).data.alertsEnabled, false);
    assert.deepEqual(
        (await request('/api/storage/app_ui', { token: memberToken })).data.dashboardVisibility,
        { marketSidebar: false, mainContent: true }
    );
    assert.equal((await request('/api/storage/app_ui', { token: memberToken })).data.strategy, 'RSI');
    assert.equal((await request('/api/storage/app_ui', { token: memberToken })).data.timeFrame, '1h');

    await request('/api/admin/password', {
        method: 'POST',
        token: adminToken,
        body: { target_username: 'member.one', new_password: 'renewed passphrase' }
    });
    await request('/api/auth/session', { token: memberToken, status: 401 });
    await request('/api/auth/login', {
        method: 'POST',
        body: { username: 'member.one', password: 'member passphrase' },
        status: 401
    });
    const renewed = await request('/api/auth/login', {
        method: 'POST',
        body: { username: 'member.one', password: 'renewed passphrase' }
    });
    await request('/api/auth/logout', { method: 'POST', token: renewed.user.token });
    await request('/api/auth/session', { token: renewed.user.token, status: 401 });
    await request('/api/auth/setup', {
        method: 'POST',
        body: { username: 'second-admin', password: 'another passphrase' },
        status: 409
    });
});
