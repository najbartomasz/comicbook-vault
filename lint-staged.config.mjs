export default {
    '*.{ts,mts,mjs,html}': ['eslint --fix', 'prettier --write --ignore-unknown'],
    '*.md': 'markdownlint-cli2 --no-globs',
    '*.{json,yaml,yml,scss,css}': 'prettier --write --ignore-unknown',
};
