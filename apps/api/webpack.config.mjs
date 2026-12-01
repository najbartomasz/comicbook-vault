import { NxAppWebpackPlugin } from '@nx/webpack/app-plugin';
import path from 'node:path';

export default {
    output: {
        path: path.join(import.meta.dirname, '../../dist/apps/api'),
        clean: true,
        ...(process.env['NODE_ENV'] !== 'production' && {
            devtoolModuleFilenameTemplate: '[absolute-resource-path]',
        }),
    },
    plugins: [
        new NxAppWebpackPlugin({
            target: 'node',
            compiler: 'tsc',
            main: './src/main.ts',
            tsConfig: './tsconfig.app.json',
            optimization: false,
            outputHashing: 'none',
            sourceMap: true,
        }),
    ],
};
