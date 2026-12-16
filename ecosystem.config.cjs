module.exports = {
    apps: [{
        name: 'cryptosignal-pro',
        script: 'server/index.mjs',
        cwd: __dirname,
        instances: 1,
        exec_mode: 'fork',
        autorestart: true,
        max_restarts: 20,
        restart_delay: 5000,
        env: {
            NODE_ENV: 'production',
            HOST: '0.0.0.0',
            PORT: '5173'
        }
    }]
};
