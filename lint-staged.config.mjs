export default {
    '*.{ts,mjs,html}': ['eslint --fix', 'prettier --write --ignore-unknown'],
    '*.{json,md,yaml,yml,scss,css}': 'prettier --write --ignore-unknown',
};
