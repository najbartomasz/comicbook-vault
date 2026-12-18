import { RuleConfigSeverity, type UserConfig } from '@commitlint/types';
import base from './commitlint.config';

export default {
    ...base,
    rules: {
        ...base.rules,
        'subject-max-length': [RuleConfigSeverity.Disabled],
        'body-empty': [RuleConfigSeverity.Disabled],
        'body-max-line-length': [RuleConfigSeverity.Disabled],
        'breaking-change-footer': [RuleConfigSeverity.Disabled],
        'footer-leading-blank': [RuleConfigSeverity.Disabled],
    },
} satisfies UserConfig;
