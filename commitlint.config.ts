import { RuleConfigSeverity, type UserConfig } from '@commitlint/types';
// commitlint loads this file through jiti, which does not resolve tsconfig paths, so the import must be relative
// eslint-disable-next-line @nx/enforce-module-boundaries
import { computeCommitScopes } from './tools/archkit/src/lib/commit-scopes';

// Scopes for changes outside a feature. Each library under libs/ adds its own <scope>-<feature>.
const FIXED_SCOPES = ['repo', 'ci', 'deps', 'adr', 'openspec', 'release', 'web', 'api', 'web-e2e', 'archkit'];

export default {
    extends: ['@commitlint/config-conventional'],
    plugins: [
        {
            rules: {
                // ADR-0002: "!" needs a "BREAKING CHANGE:" footer
                'breaking-change-footer': ({ header, footer }) => [
                    !/^\w*(?:\([^)]*\))?!: /.test(header ?? '') || /^BREAKING[ -]CHANGE: \S/m.test(footer ?? ''),
                    '"!" requires a "BREAKING CHANGE: ..." footer',
                ],
                // GitHub lists every co-author as a contributor of the repository
                'no-ai-co-author': ({ raw }) => [
                    !/^co-authored-by:.*(?:claude|anthropic)/im.test(raw ?? ''),
                    'an AI tool must not be named as a co-author',
                ],
            },
        },
    ],
    rules: {
        'breaking-change-footer': [RuleConfigSeverity.Error, 'always'],
        'no-ai-co-author': [RuleConfigSeverity.Error, 'always'],
        'scope-empty': [RuleConfigSeverity.Error, 'never'],
        'scope-enum': [RuleConfigSeverity.Error, 'always', computeCommitScopes(import.meta.dirname, FIXED_SCOPES)],
        // ADR-0002: a short description and a required body; the lengths are set here
        'subject-max-length': [RuleConfigSeverity.Error, 'always', 50],
        'body-empty': [RuleConfigSeverity.Error, 'never'],
        'body-leading-blank': [RuleConfigSeverity.Error, 'always'],
        'body-max-line-length': [RuleConfigSeverity.Error, 'always', 72],
        'footer-leading-blank': [RuleConfigSeverity.Error, 'always'],
        // trailers may hold long URLs
        'footer-max-line-length': [RuleConfigSeverity.Disabled],
    },
} satisfies UserConfig;
