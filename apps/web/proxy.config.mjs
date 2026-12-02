// The api listens on CBV_PORT (default 3000), the same variable that apps/api reads and that nx waits for.
export default {
    '/api': {
        target: `http://127.0.0.1:${process.env['CBV_PORT'] ?? '3000'}`,
        secure: false,
    },
};
