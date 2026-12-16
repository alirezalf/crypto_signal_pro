<?php
declare(strict_types=1);

ini_set('display_errors', '0');
error_reporting(E_ALL);

const SESSION_TTL_MS = 2592000000;
const MAX_BODY_BYTES = 5242880;
const STORAGE_KEYS = ['app_config', 'app_ui', 'signals', 'weights', 'forecasts', 'learning'];
const UI_FIELDS = [
    'activeTabs', 'chartSettings', 'autoSignalEnabled', 'alertsEnabled',
    'strategy', 'timeFrame', 'dashboardVisibility'
];

class ApiError extends RuntimeException
{
    public $status;

    public function __construct(int $status, string $message)
    {
        parent::__construct($message);
        $this->status = $status;
    }
}

function sendJson(int $status, array $body): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    exit;
}

function normalizeUsername(string $username): string
{
    if (class_exists('Normalizer')) {
        $normalized = Normalizer::normalize($username, Normalizer::FORM_KC);
        if (is_string($normalized)) {
            $username = $normalized;
        }
    }

    $trimmed = trim($username);
    $collapsed = preg_replace('/\s+/u', ' ', $trimmed);
    return is_string($collapsed) ? $collapsed : $trimmed;
}

function validUsername($username): bool
{
    return is_string($username)
        && preg_match('/^[\p{L}\p{N}][\p{L}\p{M}\p{N}._ @+-]{2,31}$/u', normalizeUsername($username)) === 1;
}

function validPassword($password): bool
{
    if (!is_string($password)) {
        return false;
    }

    $length = preg_match_all('/./us', $password);
    return $length !== false && $length >= 8 && $length <= 256;
}

function readJsonObject(): stdClass
{
    $contentLength = isset($_SERVER['CONTENT_LENGTH']) ? (int) $_SERVER['CONTENT_LENGTH'] : 0;
    if ($contentLength > MAX_BODY_BYTES) {
        throw new ApiError(413, 'Request body is too large');
    }

    $stream = fopen('php://input', 'rb');
    if ($stream === false) {
        throw new ApiError(400, 'Could not read request body');
    }

    $raw = '';
    while (!feof($stream)) {
        $chunk = fread($stream, 8192);
        if ($chunk === false) {
            fclose($stream);
            throw new ApiError(400, 'Could not read request body');
        }
        $raw .= $chunk;
        if (strlen($raw) > MAX_BODY_BYTES) {
            fclose($stream);
            throw new ApiError(413, 'Request body is too large');
        }
    }
    fclose($stream);

    if ($raw === '') {
        return new stdClass();
    }

    try {
        $body = json_decode($raw, false, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException $error) {
        throw new ApiError(400, 'Invalid JSON body');
    }

    if (!$body instanceof stdClass) {
        throw new ApiError(400, 'A JSON object is required');
    }

    return $body;
}

function encodeJson($value): string
{
    try {
        return json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    } catch (JsonException $error) {
        throw new ApiError(400, 'A valid JSON value is required');
    }
}

function database(): PDO
{
    $configuredPath = getenv('CRYPTOSIGNAL_DB_PATH');
    $databasePath = is_string($configuredPath) && $configuredPath !== ''
        ? $configuredPath
        : dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'cryptosignal-data' . DIRECTORY_SEPARATOR . 'cryptosignal-host.sqlite';
    $directory = dirname($databasePath);

    if (!is_dir($directory) && !mkdir($directory, 0700, true) && !is_dir($directory)) {
        throw new RuntimeException('Could not create the private SQLite directory');
    }
    if (!is_writable($directory)) {
        throw new RuntimeException('The private SQLite directory is not writable');
    }

    $documentRoot = isset($_SERVER['DOCUMENT_ROOT']) ? realpath($_SERVER['DOCUMENT_ROOT']) : false;
    $resolvedDirectory = realpath($directory);
    if ($documentRoot !== false && $resolvedDirectory !== false) {
        $resolvedDatabase = realpath($databasePath);
        $candidatePath = $resolvedDatabase !== false
            ? $resolvedDatabase
            : $resolvedDirectory . DIRECTORY_SEPARATOR . basename($databasePath);
        $rootPath = rtrim($documentRoot, DIRECTORY_SEPARATOR);
        $candidateForCompare = DIRECTORY_SEPARATOR === '\\' ? strtolower($candidatePath) : $candidatePath;
        $rootForCompare = DIRECTORY_SEPARATOR === '\\' ? strtolower($rootPath) : $rootPath;
        if ($candidateForCompare === $rootForCompare
            || strpos($candidateForCompare, $rootForCompare . DIRECTORY_SEPARATOR) === 0) {
            throw new RuntimeException('The SQLite database must be stored outside the document root');
        }
    }

    $database = new PDO('sqlite:' . $databasePath, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
    ]);
    $database->exec('PRAGMA foreign_keys = ON');
    $database->exec('PRAGMA busy_timeout = 5000');
    $database->exec('PRAGMA journal_mode = WAL');
    $database->exec('
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL CHECK (role IN (\'admin\', \'user\')),
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS sessions (
            token_hash TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            expires_at INTEGER NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS app_storage (
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            storage_key TEXT NOT NULL,
            storage_value TEXT NOT NULL,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (user_id, storage_key)
        );
    ');

    if (is_file($databasePath)) {
        chmod($databasePath, 0600);
    }

    return $database;
}

function hashToken(string $token): string
{
    return hash('sha256', $token);
}

function publicUser(array $row): array
{
    return [
        'username' => $row['username'],
        'role' => $row['role'],
        'userId' => (int) $row['id']
    ];
}

function requestUser(PDO $database): ?array
{
    $authorization = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (!is_string($authorization) || preg_match('/^Bearer ([A-Za-z0-9_-]+)$/D', $authorization, $matches) !== 1) {
        return null;
    }

    $statement = $database->prepare('
        SELECT users.id, users.username, users.role
        FROM sessions JOIN users ON users.id = sessions.user_id
        WHERE sessions.token_hash = :token_hash AND sessions.expires_at > :now
    ');
    $statement->execute([
        ':token_hash' => hashToken($matches[1]),
        ':now' => (int) floor(microtime(true) * 1000)
    ]);
    $user = $statement->fetch();
    if (!is_array($user)) {
        return null;
    }

    return publicUser($user) + ['token' => $matches[1]];
}

function createSession(PDO $database, int $userId): string
{
    $token = rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
    $statement = $database->prepare('
        INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (:token_hash, :user_id, :expires_at)
    ');
    $statement->execute([
        ':token_hash' => hashToken($token),
        ':user_id' => $userId,
        ':expires_at' => (int) floor(microtime(true) * 1000) + SESSION_TTL_MS
    ]);
    return $token;
}

function createUser(PDO $database, $username, $password, string $role): int
{
    if (!validUsername($username)) {
        throw new ApiError(400, 'نام کاربری باید ۳ تا ۳۲ نویسه باشد و می‌تواند شامل حروف، اعداد، فاصله و نشانه‌های ایمیل باشد');
    }
    if (!validPassword($password)) {
        throw new ApiError(400, 'Password must be between 8 and 256 characters');
    }

    try {
        $statement = $database->prepare('
            INSERT INTO users (username, password_hash, role)
            VALUES (:username, :password_hash, :role)
        ');
        $statement->execute([
            ':username' => normalizeUsername($username),
            ':password_hash' => password_hash($password, PASSWORD_DEFAULT),
            ':role' => $role
        ]);
        return (int) $database->lastInsertId();
    } catch (PDOException $error) {
        if ($error->getCode() === '23000' || (int) ($error->errorInfo[1] ?? 0) === 19) {
            throw new ApiError(409, 'Username already exists');
        }
        throw $error;
    }
}

function fetchVixIndex(): array
{
    $url = 'https://query1.finance.yahoo.com/v8/finance/chart/%5EVIX?range=5d&interval=1d';
    $payloadText = false;
    $status = 0;

    if (function_exists('curl_init')) {
        $curl = curl_init($url);
        if ($curl === false) {
            throw new ApiError(502, 'VIX data provider is unreachable');
        }
        curl_setopt_array($curl, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 4,
            CURLOPT_TIMEOUT => 8,
            CURLOPT_HTTPHEADER => ['Accept: application/json', 'Cache-Control: no-cache'],
            CURLOPT_USERAGENT => 'CryptoSignalPro/1.0'
        ]);
        $payloadText = curl_exec($curl);
        $status = (int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
        $curlError = curl_error($curl);
        curl_close($curl);
        if ($payloadText === false) {
            error_log('CryptoSignal VIX provider request failed: ' . $curlError);
            throw new ApiError(502, 'VIX data provider is unreachable');
        }
    } else {
        $context = stream_context_create([
            'http' => [
                'method' => 'GET',
                'timeout' => 8,
                'ignore_errors' => true,
                'header' => "Accept: application/json\r\nCache-Control: no-cache\r\nUser-Agent: CryptoSignalPro/1.0\r\n"
            ]
        ]);
        set_error_handler(static function ($severity, $message) {
            throw new ErrorException($message, 0, $severity);
        });
        try {
            $payloadText = file_get_contents($url, false, $context);
            $responseHeaders = $http_response_header ?? [];
        } catch (Throwable $error) {
            error_log('CryptoSignal VIX provider request failed: ' . $error->getMessage());
            throw new ApiError(502, 'VIX data provider is unreachable');
        } finally {
            restore_error_handler();
        }
        foreach ($responseHeaders as $header) {
            if (preg_match('/^HTTP\/\S+\s+(\d{3})/', $header, $matches) === 1) {
                $status = (int) $matches[1];
            }
        }
    }

    if (!is_string($payloadText) || $status < 200 || $status >= 300) {
        throw new ApiError(502, $status > 0 ? 'VIX provider returned HTTP ' . $status : 'VIX data provider is unreachable');
    }

    try {
        $payload = json_decode($payloadText, false, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException $error) {
        throw new ApiError(502, 'VIX provider returned invalid data');
    }

    $chart = is_object($payload) ? ($payload->chart ?? null) : null;
    $results = is_object($chart) && is_array($chart->result ?? null) ? $chart->result : [];
    $result = $results[0] ?? null;
    $meta = is_object($result) ? ($result->meta ?? null) : null;
    $indicators = is_object($result) ? ($result->indicators ?? null) : null;
    $quotes = is_object($indicators) && is_array($indicators->quote ?? null) ? $indicators->quote : [];
    $quote = $quotes[0] ?? null;
    $closes = is_object($quote) && is_array($quote->close ?? null) ? $quote->close : [];
    $timestamps = is_object($result) && is_array($result->timestamp ?? null) ? $result->timestamp : [];
    $value = is_object($meta) ? (float) ($meta->regularMarketPrice ?? 0) : 0;
    $updatedAt = is_object($meta) ? (float) ($meta->regularMarketTime ?? 0) * 1000 : 0;

    if (!is_finite($value) || $value <= 0) {
        for ($index = count($closes) - 1; $index >= 0; $index--) {
            if (is_numeric($closes[$index]) && (float) $closes[$index] > 0) {
                $value = (float) $closes[$index];
                $updatedAt = isset($timestamps[$index]) ? (float) $timestamps[$index] * 1000 : 0;
                break;
            }
        }
    }
    if (!is_finite($updatedAt) || $updatedAt <= 0) {
        for ($index = count($timestamps) - 1; $index >= 0; $index--) {
            if (is_numeric($timestamps[$index]) && (float) $timestamps[$index] > 0) {
                $updatedAt = (float) $timestamps[$index] * 1000;
                break;
            }
        }
    }
    if (!is_finite($value) || $value <= 0 || !is_finite($updatedAt) || $updatedAt <= 0) {
        throw new ApiError(502, 'VIX provider returned invalid data');
    }

    return ['value' => $value, 'updatedAt' => $updatedAt];
}

function fetchEconomicCalendar(): array
{
    $url = 'https://nfs.faireconomy.media/ff_calendar_thisweek.json';
    $payloadText = false;
    $status = 0;

    if (function_exists('curl_init')) {
        $curl = curl_init($url);
        if ($curl === false) {
            throw new ApiError(502, 'Economic calendar data provider is unreachable');
        }
        curl_setopt_array($curl, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 4,
            CURLOPT_TIMEOUT => 8,
            CURLOPT_HTTPHEADER => ['Accept: application/json', 'Cache-Control: no-cache'],
            CURLOPT_USERAGENT => 'CryptoSignalPro/1.0'
        ]);
        $payloadText = curl_exec($curl);
        $status = (int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
        $curlError = curl_error($curl);
        curl_close($curl);
        if ($payloadText === false) {
            error_log('CryptoSignal economic calendar provider request failed: ' . $curlError);
            throw new ApiError(502, 'Economic calendar data provider is unreachable');
        }
    } else {
        $context = stream_context_create([
            'http' => [
                'method' => 'GET',
                'timeout' => 8,
                'ignore_errors' => true,
                'header' => "Accept: application/json\r\nCache-Control: no-cache\r\nUser-Agent: CryptoSignalPro/1.0\r\n"
            ]
        ]);
        set_error_handler(static function ($severity, $message) {
            throw new ErrorException($message, 0, $severity);
        });
        try {
            $payloadText = file_get_contents($url, false, $context);
            $responseHeaders = $http_response_header ?? [];
        } catch (Throwable $error) {
            error_log('CryptoSignal economic calendar provider request failed: ' . $error->getMessage());
            throw new ApiError(502, 'Economic calendar data provider is unreachable');
        } finally {
            restore_error_handler();
        }
        foreach ($responseHeaders as $header) {
            if (preg_match('/^HTTP\/\S+\s+(\d{3})/', $header, $matches) === 1) {
                $status = (int) $matches[1];
            }
        }
    }

    if (!is_string($payloadText) || $status < 200 || $status >= 300) {
        throw new ApiError(
            502,
            $status > 0
                ? 'Economic calendar provider returned HTTP ' . $status
                : 'Economic calendar data provider is unreachable'
        );
    }

    try {
        $payload = json_decode($payloadText, false, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException $error) {
        throw new ApiError(502, 'Economic calendar provider returned invalid data');
    }
    if (!is_array($payload)) {
        throw new ApiError(502, 'Economic calendar provider returned invalid data');
    }
    return $payload;
}

function fetchNewsFeed(string $provider): array
{
    $feeds = [
        'coindesk' => 'https://www.coindesk.com/arc/outboundfeeds/rss/',
        'cointelegraph' => 'https://cointelegraph.com/rss',
        'cryptoslate' => 'https://cryptoslate.com/feed/'
    ];
    if (!isset($feeds[$provider])) {
        throw new ApiError(400, 'Unsupported news provider');
    }

    $url = $feeds[$provider];
    $payloadText = false;
    $status = 0;
    if (function_exists('curl_init')) {
        $curl = curl_init($url);
        if ($curl === false) {
            throw new ApiError(502, 'News provider is unreachable');
        }
        curl_setopt_array($curl, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 4,
            CURLOPT_TIMEOUT => 8,
            CURLOPT_MAXFILESIZE => 2000000,
            CURLOPT_HTTPHEADER => [
                'Accept: application/rss+xml, application/atom+xml, application/xml, text/xml'
            ],
            CURLOPT_USERAGENT => 'CryptoSignalPro/1.0'
        ]);
        $payloadText = curl_exec($curl);
        $status = (int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
        $curlError = curl_error($curl);
        curl_close($curl);
        if ($payloadText === false) {
            error_log('CryptoSignal news provider request failed: ' . $curlError);
            throw new ApiError(502, 'News provider is unreachable');
        }
    } else {
        $context = stream_context_create([
            'http' => [
                'method' => 'GET',
                'timeout' => 8,
                'ignore_errors' => true,
                'header' => "Accept: application/rss+xml, application/atom+xml, application/xml, text/xml\r\nUser-Agent: CryptoSignalPro/1.0\r\n"
            ]
        ]);
        set_error_handler(static function ($severity, $message) {
            throw new ErrorException($message, 0, $severity);
        });
        try {
            $payloadText = file_get_contents($url, false, $context);
            $responseHeaders = $http_response_header ?? [];
        } catch (Throwable $error) {
            error_log('CryptoSignal news provider request failed: ' . $error->getMessage());
            throw new ApiError(502, 'News provider is unreachable');
        } finally {
            restore_error_handler();
        }
        foreach ($responseHeaders as $header) {
            if (preg_match('/^HTTP\/\S+\s+(\d{3})/', $header, $matches) === 1) {
                $status = (int) $matches[1];
            }
        }
    }

    if (!is_string($payloadText) || $status < 200 || $status >= 300) {
        throw new ApiError(
            502,
            $status > 0
                ? 'News provider ' . $provider . ' returned HTTP ' . $status
                : 'News provider is unreachable'
        );
    }
    if (strlen($payloadText) > 2000000 || preg_match('/<(?:rss|feed)\b/i', $payloadText) !== 1) {
        throw new ApiError(502, 'News provider returned invalid feed data');
    }

    return ['provider' => $provider, 'xml' => $payloadText];
}

function fetchKucoinMarketResource(string $resource, string $symbol): array
{
    if (!in_array($resource, ['orderbook', 'trades'], true)
        || preg_match('/^[A-Z0-9]{1,20}-[A-Z0-9]{1,12}$/D', $symbol) !== 1) {
        throw new ApiError(400, 'Invalid KuCoin market request');
    }

    $endpoint = $resource === 'orderbook'
        ? '/api/v3/market/orderbook/level2_20?symbol=' . rawurlencode($symbol)
        : '/api/v1/market/histories?symbol=' . rawurlencode($symbol);
    $url = 'https://api.kucoin.com' . $endpoint;
    $payloadText = false;
    $status = 0;

    if (function_exists('curl_init')) {
        $curl = curl_init($url);
        if ($curl === false) {
            throw new ApiError(502, 'KuCoin market data provider is unreachable');
        }
        curl_setopt_array($curl, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 4,
            CURLOPT_TIMEOUT => 8,
            CURLOPT_HTTPHEADER => ['Accept: application/json', 'Cache-Control: no-cache'],
            CURLOPT_USERAGENT => 'CryptoSignalPro/1.0'
        ]);
        $payloadText = curl_exec($curl);
        $status = (int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
        $curlError = curl_error($curl);
        curl_close($curl);
        if ($payloadText === false) {
            error_log('CryptoSignal KuCoin ' . $resource . ' request failed: ' . $curlError);
            throw new ApiError(502, 'KuCoin market data provider is unreachable');
        }
    } else {
        $context = stream_context_create([
            'http' => [
                'method' => 'GET',
                'timeout' => 8,
                'ignore_errors' => true,
                'header' => "Accept: application/json\r\nCache-Control: no-cache\r\nUser-Agent: CryptoSignalPro/1.0\r\n"
            ]
        ]);
        set_error_handler(static function ($severity, $message) {
            throw new ErrorException($message, 0, $severity);
        });
        try {
            $payloadText = file_get_contents($url, false, $context);
            $responseHeaders = $http_response_header ?? [];
        } catch (Throwable $error) {
            error_log('CryptoSignal KuCoin ' . $resource . ' request failed: ' . $error->getMessage());
            throw new ApiError(502, 'KuCoin market data provider is unreachable');
        } finally {
            restore_error_handler();
        }
        foreach ($responseHeaders as $header) {
            if (preg_match('/^HTTP\/\S+\s+(\d{3})/', $header, $matches) === 1) {
                $status = (int) $matches[1];
            }
        }
    }

    if (!is_string($payloadText) || $status < 200 || $status >= 300) {
        throw new ApiError(
            502,
            $status > 0
                ? 'KuCoin ' . $resource . ' provider returned HTTP ' . $status
                : 'KuCoin market data provider is unreachable'
        );
    }

    try {
        $payload = json_decode($payloadText, true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException $error) {
        throw new ApiError(502, 'KuCoin market data provider returned invalid data');
    }
    if (!is_array($payload)) {
        throw new ApiError(502, 'KuCoin market data provider returned invalid data');
    }
    return $payload;
}

function runApi(): void
{
    $requestedMethod = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $methodOverride = $_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE'] ?? '';
    $method = $requestedMethod === 'POST' && in_array($methodOverride, ['PUT', 'PATCH'], true)
        ? $methodOverride
        : $requestedMethod;
    if ($method === 'OPTIONS') {
        http_response_code(204);
        header('Cache-Control: no-store');
        exit;
    }

    $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
    if (!is_string($path)) {
        throw new ApiError(400, 'Invalid request path');
    }
    $database = database();

    if ($path === '/api/health' && $method === 'GET') {
        sendJson(200, ['success' => true, 'storage' => 'SQLite']);
    }

    if ($path === '/api/auth/setup-status' && $method === 'GET') {
        $userCount = (int) $database->query('SELECT COUNT(*) FROM users')->fetchColumn();
        sendJson(200, ['setupRequired' => $userCount === 0]);
    }

    if ($path === '/api/auth/setup' && $method === 'POST') {
        $body = readJsonObject();
        $database->exec('BEGIN IMMEDIATE');
        try {
            if ((int) $database->query('SELECT COUNT(*) FROM users')->fetchColumn() !== 0) {
                throw new ApiError(409, 'Initial setup has already been completed');
            }
            $userId = createUser($database, $body->username ?? null, $body->password ?? null, 'admin');
            $database->exec('COMMIT');
        } catch (Throwable $error) {
            $database->exec('ROLLBACK');
            throw $error;
        }

        $token = createSession($database, $userId);
        sendJson(201, [
            'success' => true,
            'user' => [
                'username' => normalizeUsername($body->username),
                'role' => 'admin',
                'userId' => $userId,
                'token' => $token
            ]
        ]);
    }

    if ($path === '/api/market/vix' && $method === 'GET') {
        sendJson(200, ['success' => true, 'data' => fetchVixIndex()]);
    }

    if ($path === '/api/market/economic-calendar' && $method === 'GET') {
        sendJson(200, ['success' => true, 'data' => fetchEconomicCalendar()]);
    }

    if ($path === '/api/market/news' && $method === 'GET') {
        $provider = is_string($_GET['provider'] ?? null) ? $_GET['provider'] : '';
        sendJson(200, ['success' => true, 'data' => fetchNewsFeed($provider)]);
    }

    if (in_array($path, ['/api/market/kucoin/orderbook', '/api/market/kucoin/trades'], true)
        && $method === 'GET') {
        $resource = basename($path);
        $symbol = is_string($_GET['symbol'] ?? null) ? $_GET['symbol'] : '';
        sendJson(200, ['success' => true, 'data' => fetchKucoinMarketResource($resource, $symbol)]);
    }

    if ($path === '/api/auth/login' && $method === 'POST') {
        $body = readJsonObject();
        $username = is_string($body->username ?? null) ? normalizeUsername($body->username) : '';
        $statement = $database->prepare('SELECT * FROM users WHERE username = :username');
        $statement->execute([':username' => $username]);
        $user = $statement->fetch();
        $password = $body->password ?? null;
        $passwordMatches = is_array($user)
            && is_string($password)
            && strlen($password) <= 1024
            && password_verify($password, $user['password_hash']);
        if (!$passwordMatches) {
            throw new ApiError(401, 'Invalid username or password');
        }

        $database->prepare('DELETE FROM sessions WHERE expires_at <= :now')
            ->execute([':now' => (int) floor(microtime(true) * 1000)]);
        $token = createSession($database, (int) $user['id']);
        sendJson(200, ['success' => true, 'user' => publicUser($user) + ['token' => $token]]);
    }

    $currentUser = requestUser($database);
    if (strpos($path, '/api/auth/') === 0
        && !in_array($path, ['/api/auth/login', '/api/auth/setup', '/api/auth/setup-status'], true)) {
        if ($currentUser === null) {
            throw new ApiError(401, 'Authentication required');
        }
        if ($path === '/api/auth/session' && $method === 'GET') {
            sendJson(200, ['success' => true, 'user' => publicUser($currentUser)]);
        }
        if ($path === '/api/auth/logout' && $method === 'POST') {
            $database->prepare('DELETE FROM sessions WHERE token_hash = :token_hash')
                ->execute([':token_hash' => hashToken($currentUser['token'])]);
            sendJson(200, ['success' => true]);
        }
    }

    if ($path === '/api/admin/users' && $method === 'POST') {
        if ($currentUser === null || $currentUser['role'] !== 'admin') {
            throw new ApiError(403, 'Administrator access required');
        }
        $body = readJsonObject();
        $userId = createUser($database, $body->username ?? null, $body->password ?? null, 'user');
        sendJson(201, ['success' => true, 'userId' => $userId]);
    }

    if ($path === '/api/admin/password' && $method === 'POST') {
        if ($currentUser === null) {
            throw new ApiError(401, 'Authentication required');
        }
        $body = readJsonObject();
        $targetUsername = is_string($body->target_username ?? null)
            ? normalizeUsername($body->target_username)
            : '';
        if ($currentUser['role'] !== 'admin' && $targetUsername !== $currentUser['username']) {
            throw new ApiError(403, 'Administrator access required');
        }
        if (!validPassword($body->new_password ?? null)) {
            throw new ApiError(400, 'Password must be between 8 and 256 characters');
        }

        $statement = $database->prepare('SELECT id FROM users WHERE username = :username');
        $statement->execute([':username' => $targetUsername]);
        $target = $statement->fetch();
        if (!is_array($target)) {
            throw new ApiError(404, 'User not found');
        }

        $database->prepare('UPDATE users SET password_hash = :password_hash WHERE id = :id')
            ->execute([
                ':password_hash' => password_hash($body->new_password, PASSWORD_DEFAULT),
                ':id' => (int) $target['id']
            ]);
        $database->prepare('DELETE FROM sessions WHERE user_id = :user_id')
            ->execute([':user_id' => (int) $target['id']]);
        sendJson(200, ['success' => true]);
    }

    if (strpos($path, '/api/storage/') === 0) {
        if ($currentUser === null) {
            throw new ApiError(401, 'Authentication required');
        }
        $encodedKey = substr($path, strlen('/api/storage/'));
        $key = rawurldecode($encodedKey);
        if (!in_array($key, STORAGE_KEYS, true)) {
            throw new ApiError(404, 'Storage key not found');
        }

        if ($method === 'GET') {
            $statement = $database->prepare('
                SELECT storage_value FROM app_storage WHERE user_id = :user_id AND storage_key = :storage_key
            ');
            $statement->execute([':user_id' => $currentUser['userId'], ':storage_key' => $key]);
            $value = $statement->fetchColumn();
            sendJson(200, [
                'success' => true,
                'data' => $value === false ? null : json_decode($value, false, 512, JSON_THROW_ON_ERROR)
            ]);
        }

        if ($method === 'PUT') {
            $body = readJsonObject();
            if (!property_exists($body, 'value')) {
                throw new ApiError(400, 'A JSON value is required');
            }
            $statement = $database->prepare('
                INSERT INTO app_storage (user_id, storage_key, storage_value)
                VALUES (:user_id, :storage_key, :storage_value)
                ON CONFLICT(user_id, storage_key)
                DO UPDATE SET storage_value = excluded.storage_value, updated_at = CURRENT_TIMESTAMP
            ');
            $statement->execute([
                ':user_id' => $currentUser['userId'],
                ':storage_key' => $key,
                ':storage_value' => encodeJson($body->value)
            ]);
            sendJson(200, ['success' => true]);
        }

        if ($method === 'PATCH' && $key === 'app_ui') {
            $body = readJsonObject();
            if (!is_string($body->field ?? null) || !in_array($body->field, UI_FIELDS, true)
                || !property_exists($body, 'value')) {
                throw new ApiError(400, 'Invalid UI state field');
            }

            $statement = $database->prepare('
                SELECT storage_value FROM app_storage WHERE user_id = :user_id AND storage_key = :storage_key
            ');
            $statement->execute([':user_id' => $currentUser['userId'], ':storage_key' => $key]);
            $storedValue = $statement->fetchColumn();
            $current = $storedValue === false
                ? new stdClass()
                : json_decode($storedValue, false, 512, JSON_THROW_ON_ERROR);
            if (!$current instanceof stdClass) {
                throw new RuntimeException('Stored UI state is not a JSON object');
            }
            $current->{$body->field} = $body->value;

            $statement = $database->prepare('
                INSERT INTO app_storage (user_id, storage_key, storage_value)
                VALUES (:user_id, :storage_key, :storage_value)
                ON CONFLICT(user_id, storage_key)
                DO UPDATE SET storage_value = excluded.storage_value, updated_at = CURRENT_TIMESTAMP
            ');
            $statement->execute([
                ':user_id' => $currentUser['userId'],
                ':storage_key' => $key,
                ':storage_value' => encodeJson($current)
            ]);
            sendJson(200, ['success' => true]);
        }

        throw new ApiError(405, 'Method not allowed');
    }

    throw new ApiError(404, 'Route not found');
}

try {
    runApi();
} catch (ApiError $error) {
    sendJson($error->status, [
        'success' => false,
        'error' => $error->getMessage(),
        'message' => $error->getMessage()
    ]);
} catch (Throwable $error) {
    error_log('CryptoSignal API request failed: ' . $error->getMessage());
    sendJson(500, [
        'success' => false,
        'error' => 'Local server error',
        'message' => 'Local server error'
    ]);
}
