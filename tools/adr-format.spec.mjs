// Tests for tools/adr-format.mjs, which checks that every record in docs/adr
// has MADR's shape.
// Run them with: node --test tools/adr-format.spec.mjs

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, test } from 'node:test';

import { findFormatProblems } from './adr-format.mjs';

const ADR_FOLDER_URL = new URL('../docs/adr/', import.meta.url);
const RECORD_FILE_NAMES = fs.readdirSync(ADR_FOLDER_URL).filter((fileName) => /^\d{4}-.+\.md$/.test(fileName));

// A real record, read once. Each case breaks a copy of it in one way.
const REAL_RECORD = fs.readFileSync(
    new URL(
        RECORD_FILE_NAMES.find((fileName) => fileName.startsWith('0001-')),
        ADR_FOLDER_URL,
    ),
    'utf8',
);

const BROKEN_RECORDS = [
    ['no front matter', (record) => record.replace(/^---\n[\s\S]*?\n---\n/, ''), /front matter/],
    ['an unknown status', (record) => record.replace(/^status: .*$/m, 'status: done'), /status/],
    ['a date that is not YYYY-MM-DD', (record) => record.replace(/^date: .*$/m, 'date: today'), /date/],
    ['no decision makers', (record) => record.replace(/^decision-makers: .*\n/m, ''), /decision-makers/],
    ['no title', (record) => record.replace(/^# .*$/m, ''), /title/],
    ['no context', (record) => record.replace('## Context and Problem Statement', ''), /Context and Problem Statement/],
    ['no considered options', (record) => record.replace('## Considered Options', ''), /Considered Options/],
    ['no decision outcome', (record) => record.replace('## Decision Outcome', ''), /Decision Outcome/],
    ['a heading MADR does not have', (record) => `${record}\n## Notes\n\nText.\n`, /Notes/],
    ['sections out of order', (record) => `${record}\n## Decision Drivers\n\n* A driver\n`, /order/],
    ['an empty section', (record) => `${record}\n## More Information\n`, /More Information/],
    ['no chosen option', (record) => record.replace('Chosen option:', 'We take'), /Chosen option/],
    ['a chosen option that was not considered', (record) => record.replace(/Chosen option: "[^"]+"/, 'Chosen option: "Wiki"'), /Wiki/],
];

describe('findFormatProblems', () => {
    for (const [name, breakRecord, expectedProblem] of BROKEN_RECORDS) {
        test(`reports ${name}`, () => {
            // Given
            const record = breakRecord(REAL_RECORD);
            assert.notEqual(record, REAL_RECORD);

            // When
            const problems = findFormatProblems(record);

            // Then
            assert.match(problems.join('\n'), expectedProblem);
        });
    }

    test('ignores headings inside a code block', () => {
        // Given
        const record = `${REAL_RECORD}\n## More Information\n\n\`\`\`markdown\n## Notes\n\`\`\`\n`;

        // When
        const problems = findFormatProblems(record);

        // Then
        assert.deepEqual(problems, []);
    });
});

describe('the records in docs/adr', () => {
    for (const fileName of RECORD_FILE_NAMES) {
        test(`${fileName} has MADR's shape`, () => {
            // Given
            const record = fs.readFileSync(new URL(fileName, ADR_FOLDER_URL), 'utf8');

            // When
            const problems = findFormatProblems(record);

            // Then
            assert.deepEqual(problems, []);
        });
    }
});
