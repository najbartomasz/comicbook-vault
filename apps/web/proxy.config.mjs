import { getReadyUrl } from '@nx/devkit';

// `nx serve web` waits for the api and passes on the address it reported, so the
// proxy follows a HOST or PORT override. Without Nx it falls back to the default.
export default {
    '/api': {
        target: getReadyUrl('http://localhost:3000'),
        secure: false,
    },
};
