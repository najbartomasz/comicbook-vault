export default {
    '*.{ts,mjs,html}': ['eslint --fix', 'prettier --write --ignore-unknown'],
    '*.md': ['markdownlint-cli2 --no-globs', 'prettier --write --ignore-unknown'],
    '*.{json,yaml,yml,scss,css}': 'prettier --write --ignore-unknown',
};
