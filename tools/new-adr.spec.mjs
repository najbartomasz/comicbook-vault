// Tests for tools/new-adr.mjs, which scaffolds a numbered ADR from
// docs/adr/template.md and appends its row to docs/adr/README.md.
// Run them with: node --test tools/new-adr.spec.mjs
// The script's coverage must stay at 100%; this command fails below it:
//   node --test --experimental-test-coverage --test-coverage-exclude='**/*.spec.mjs' \
//     --test-coverage-lines=100 --test-coverage-branches=100 \
//     --test-coverage-functions=100 tools/new-adr.spec.mjs
//
// Every test works on a throwaway copy of the real template and the real
// index, so the tests also fail when those two files stop being something the
// script can use. The ADR files are the only stand-ins: the script reads their
// names, not their content.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { createAdr } from './new-adr.mjs';

const SCRIPT_PATH = fileURLToPath(new URL('./new-adr.mjs', import.meta.url));
const REAL_ADR_FOLDER_URL = new URL('../docs/adr/', import.meta.url);

// The real files, read once. The tests never write to them.
const REAL_TEMPLATE_CONTENT = fs.readFileSync(new URL('template.md', REAL_ADR_FOLDER_URL), 'utf8');
const REAL_INDEX_CONTENT = fs.readFileSync(new URL('README.md', REAL_ADR_FOLDER_URL), 'utf8');

// The real index without its rows: the header and the separator line stay.
const REAL_INDEX_WITHOUT_ROWS = REAL_INDEX_CONTENT.split('\n')
    .filter((line) => !line.startsWith('| ['))
    .join('\n');

// 26 November 2026, in local time like the script's own "today".
const FIXED_DATE = new Date(2026, 10, 26);

/**
 * An empty throwaway folder in the system temp folder. It is deleted when the
 * test ends, so the real docs/adr is never touched. `testContext` is what
 * node:test hands to the running test.
 */
function createTemporaryFolder(testContext) {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'new-adr-'));
    // Retries a few times: Windows can briefly lock files (a virus scanner, the indexer).
    testContext.after(() => fs.rmSync(folder, { recursive: true, force: true, maxRetries: 3 }));
    return folder;
}

/**
 * A throwaway ADR folder holding the real template and the real index, plus
 * the given ADR files as empty stand-ins.
 */
function createAdrFolder(
    testContext,
    {
        templateContent = REAL_TEMPLATE_CONTENT,
        indexContent = REAL_INDEX_CONTENT,
        adrFileNames = ['0001-architecture-decision-records.md'],
    } = {},
) {
    const adrFolder = createTemporaryFolder(testContext);
    fs.writeFileSync(path.join(adrFolder, 'template.md'), templateContent);
    fs.writeFileSync(path.join(adrFolder, 'README.md'), indexContent);
    for (const fileName of adrFileNames) {
        fs.writeFileSync(path.join(adrFolder, fileName), 'An existing ADR.\n');
    }
    return adrFolder;
}

/** The index as it must look after `newRow` is added right below its table. */
function indexWithRowAdded(indexContent, newRow) {
    const lines = indexContent.split('\n');
    const lastTableLine = lines.findLastIndex((line) => line.startsWith('|'));
    return lines.toSpliced(lastTableLine + 1, 0, newRow).join('\n');
}

/** A file's content; the failure message names the file when it is missing. */
function readExistingFile(folder, fileName) {
    const filePath = path.join(folder, fileName);
    assert.ok(fs.existsSync(filePath), `${fileName} should exist`);
    return fs.readFileSync(filePath, 'utf8');
}

/** The ADR files in the folder, sorted by name. */
function listAdrFiles(folder) {
    return fs
        .readdirSync(folder)
        .filter((fileName) => /^\d{4}-/.test(fileName))
        .toSorted();
}

/** Every file in the folder with its content, to show that nothing changed. */
function snapshotFolder(folder) {
    return Object.fromEntries(
        fs
            .readdirSync(folder)
            .toSorted()
            .map((fileName) => [fileName, fs.readFileSync(path.join(folder, fileName), 'utf8')]),
    );
}

/** Runs the script as a command, the way the skill will. */
function runScript(...commandLineArguments) {
    return spawnSync(process.execPath, [SCRIPT_PATH, ...commandLineArguments], {
        encoding: 'utf8',
    });
}

/** Runs the script as a command, after loading a module that breaks something. */
function runScriptWithPreload(preloadPath, ...commandLineArguments) {
    return spawnSync(
        process.execPath,
        ['--import', pathToFileURL(preloadPath).href, SCRIPT_PATH, ...commandLineArguments],
        { encoding: 'utf8' },
    );
}

describe('the new ADR file', () => {
    test('is numbered one above the highest existing ADR', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext, {
            adrFileNames: ['0001-first.md', '0003-third.md'],
        });

        // When
        createAdr(adrFolder, 'Commit message convention', FIXED_DATE);

        // Then
        assert.deepEqual(listAdrFiles(adrFolder), [
            '0001-first.md',
            '0003-third.md',
            '0004-commit-message-convention.md',
        ]);
    });

    test('is 0001 when there is no ADR yet', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext, {
            indexContent: REAL_INDEX_WITHOUT_ROWS,
            adrFileNames: [],
        });

        // When
        createAdr(adrFolder, 'Architecture decision records', FIXED_DATE);

        // Then
        assert.deepEqual(listAdrFiles(adrFolder), ['0001-architecture-decision-records.md']);
    });

    test('ignores files that are not ADRs when it numbers the new one', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext, {
            adrFileNames: ['0001-first.md', '0009-notes.txt'],
        });

        // When
        createAdr(adrFolder, 'Commit message convention', FIXED_DATE);

        // Then
        assert.deepEqual(listAdrFiles(adrFolder), [
            '0001-first.md',
            '0002-commit-message-convention.md',
            '0009-notes.txt',
        ]);
    });

    test('is the real template with only status, date and heading changed', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext);

        // When
        createAdr(adrFolder, 'Commit message convention', FIXED_DATE);

        // Then
        const newFileContent = readExistingFile(adrFolder, '0002-commit-message-convention.md');
        const templateLines = REAL_TEMPLATE_CONTENT.split('\n');
        const newFileLines = newFileContent.split('\n');
        assert.equal(newFileLines.length, templateLines.length);
        assert.deepEqual(
            newFileLines.filter((line, lineIndex) => line !== templateLines[lineIndex]),
            ['status: proposed', 'date: 2026-11-26', '# Commit message convention'],
        );
    });

    test('changes only the first heading when the template has more than one', (testContext) => {
        // Given
        const templateContent = `${REAL_TEMPLATE_CONTENT}# A second heading\n`;
        const adrFolder = createAdrFolder(testContext, { templateContent });

        // When
        createAdr(adrFolder, 'Commit message convention', FIXED_DATE);

        // Then
        const newFileContent = readExistingFile(adrFolder, '0002-commit-message-convention.md');
        assert.match(newFileContent, /^# Commit message convention$/m);
        assert.match(newFileContent, /^# A second heading$/m);
    });

    test('has the date as YYYY-MM-DD with leading zeros', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext);

        // When
        createAdr(adrFolder, 'Commit message convention', new Date(2027, 0, 5));

        // Then
        assert.match(
            readExistingFile(adrFolder, '0002-commit-message-convention.md'),
            /^date: 2027-01-05$/m,
        );
    });
});

describe('the index row', () => {
    test('is added below the table in the exact format', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext);

        // When
        createAdr(adrFolder, 'Commit message convention', FIXED_DATE);

        // Then
        assert.equal(
            readExistingFile(adrFolder, 'README.md'),
            indexWithRowAdded(
                REAL_INDEX_CONTENT,
                '| [0002](0002-commit-message-convention.md) | Commit message convention | proposed | 2026-11-26 |',
            ),
        );
    });

    test('has the same columns as the real index', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext);

        // When
        createAdr(adrFolder, 'Commit message convention', FIXED_DATE);

        // Then
        const headerRow = REAL_INDEX_CONTENT.split('\n').find((line) => line.startsWith('|'));
        const newRow = readExistingFile(adrFolder, 'README.md')
            .split('\n')
            .find((line) => line.startsWith('| [0002]'));
        assert.ok(newRow, 'the index should have a row for 0002');
        assert.equal(newRow.split('|').length, headerRow.split('|').length);
    });

    test('comes right after the separator line when the table is empty', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext, {
            indexContent: REAL_INDEX_WITHOUT_ROWS,
            adrFileNames: [],
        });

        // When
        createAdr(adrFolder, 'Architecture decision records', FIXED_DATE);

        // Then
        assert.equal(
            readExistingFile(adrFolder, 'README.md'),
            indexWithRowAdded(
                REAL_INDEX_WITHOUT_ROWS,
                '| [0001](0001-architecture-decision-records.md) | Architecture decision records | proposed | 2026-11-26 |',
            ),
        );
    });

    test('ends the table even when text follows it', (testContext) => {
        // Given
        const indexContent = `${REAL_INDEX_CONTENT}\nA note below the table.\n`;
        const adrFolder = createAdrFolder(testContext, { indexContent });

        // When
        createAdr(adrFolder, 'Commit message convention', FIXED_DATE);

        // Then
        assert.equal(
            readExistingFile(adrFolder, 'README.md'),
            indexWithRowAdded(
                indexContent,
                '| [0002](0002-commit-message-convention.md) | Commit message convention | proposed | 2026-11-26 |',
            ),
        );
    });
});

describe('the title', () => {
    test('is trimmed and starts with a capital letter', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext);

        // When
        createAdr(adrFolder, '  commit message convention  ', FIXED_DATE);

        // Then
        assert.match(
            readExistingFile(adrFolder, '0002-commit-message-convention.md'),
            /^# Commit message convention$/m,
        );
        assert.match(
            readExistingFile(adrFolder, 'README.md'),
            /\| Commit message convention \| proposed \|/,
        );
    });

    test('becomes a slug of lower-case ASCII letters and digits joined by single hyphens', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext);

        // When
        createAdr(adrFolder, 'Lint, format & test: v2!', FIXED_DATE);

        // Then
        assert.equal(listAdrFiles(adrFolder).at(-1), '0002-lint-format-test-v2.md');
    });

    test('drops punctuation at the start and at the end of the slug', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext);

        // When
        createAdr(adrFolder, '"Commit message" convention!', FIXED_DATE);

        // Then
        assert.equal(listAdrFiles(adrFolder).at(-1), '0002-commit-message-convention.md');
    });

    test('loses its accents in the slug but keeps them in the heading', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext);

        // When
        createAdr(adrFolder, 'Café décisions', FIXED_DATE);

        // Then
        assert.equal(listAdrFiles(adrFolder).at(-1), '0002-cafe-decisions.md');
        assert.match(readExistingFile(adrFolder, '0002-cafe-decisions.md'), /^# Café décisions$/m);
    });
});

describe('it refuses, and writes nothing, when', () => {
    test('the title is empty', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext);
        const filesBefore = snapshotFolder(adrFolder);

        // When, Then
        assert.throws(() => createAdr(adrFolder, '   ', FIXED_DATE), /title is empty/);
        assert.deepEqual(snapshotFolder(adrFolder), filesBefore);
    });

    test('the title has no letters or digits', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext);
        const filesBefore = snapshotFolder(adrFolder);

        // When, Then
        assert.throws(() => createAdr(adrFolder, '!?', FIXED_DATE), /no letters or digits/);
        assert.deepEqual(snapshotFolder(adrFolder), filesBefore);
    });

    test('the title contains a |', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext);
        const filesBefore = snapshotFolder(adrFolder);

        // When, Then
        assert.throws(
            () => createAdr(adrFolder, 'Either | or', FIXED_DATE),
            /must not contain "\|"/,
        );
        assert.deepEqual(snapshotFolder(adrFolder), filesBefore);
    });

    // The real template with one of the three lines the script changes removed.
    const brokenTemplates = [
        {
            missingPart: '"status:" line',
            patternToRemove: /^status:.*\n/m,
            expectedError: /template\.md has no "status:" line/,
        },
        {
            missingPart: '"date:" line',
            patternToRemove: /^date:.*\n/m,
            expectedError: /template\.md has no "date:" line/,
        },
        {
            missingPart: '"#" heading',
            patternToRemove: /^# .*\n/m,
            expectedError: /template\.md has no "#" heading/,
        },
    ];

    for (const { missingPart, patternToRemove, expectedError } of brokenTemplates) {
        test(`the template has no ${missingPart}`, (testContext) => {
            // Given
            const adrFolder = createAdrFolder(testContext, {
                templateContent: REAL_TEMPLATE_CONTENT.replace(patternToRemove, ''),
            });
            const filesBefore = snapshotFolder(adrFolder);

            // When, Then
            assert.throws(
                () => createAdr(adrFolder, 'Commit message convention', FIXED_DATE),
                expectedError,
            );
            assert.deepEqual(snapshotFolder(adrFolder), filesBefore);
        });
    }

    test('README.md has no index table', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext, { indexContent: 'No table here.\n' });
        const filesBefore = snapshotFolder(adrFolder);

        // When, Then
        assert.throws(
            () => createAdr(adrFolder, 'Commit message convention', FIXED_DATE),
            /README\.md has no index table/,
        );
        assert.deepEqual(snapshotFolder(adrFolder), filesBefore);
    });
});

describe('the command line', () => {
    test('prints the new file path and exits 0', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext);

        // When
        const commandResult = runScript('Commit message convention', '--dir', adrFolder);

        // Then
        assert.equal(commandResult.status, 0);
        assert.equal(
            commandResult.stdout,
            `${path.join(adrFolder, '0002-commit-message-convention.md')}\n`,
        );
    });

    test('joins words given without quotes into one title', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext);

        // When
        runScript('Commit', 'message', 'convention', '--dir', adrFolder);

        // Then
        assert.equal(listAdrFiles(adrFolder).at(-1), '0002-commit-message-convention.md');
    });

    test('exits 1 with a usage line when there is no title', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext);
        const filesBefore = snapshotFolder(adrFolder);

        // When
        const commandResult = runScript('--dir', adrFolder);

        // Then
        assert.equal(commandResult.status, 1);
        assert.match(commandResult.stderr, /^usage: node tools\/new-adr\.mjs <title>/m);
        assert.deepEqual(snapshotFolder(adrFolder), filesBefore);
    });

    test('exits 1 with the reason when it refuses', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext, { indexContent: 'No table here.\n' });
        const filesBefore = snapshotFolder(adrFolder);

        // When
        const commandResult = runScript('Commit message convention', '--dir', adrFolder);

        // Then
        assert.equal(commandResult.status, 1);
        assert.match(commandResult.stderr, /README\.md has no index table/);
        assert.deepEqual(snapshotFolder(adrFolder), filesBefore);
    });

    // A refused title makes the script read the real docs/adr and stop before it writes.
    test('uses the docs/adr folder next to it when --dir is missing', () => {
        // Given
        const realFolder = fileURLToPath(REAL_ADR_FOLDER_URL);
        const realFilesBefore = snapshotFolder(realFolder);

        // When
        const commandResult = runScript('!?');

        // Then
        assert.equal(commandResult.status, 1);
        assert.match(commandResult.stderr, /^error: the title has no letters or digits/m);
        assert.deepEqual(snapshotFolder(realFolder), realFilesBefore);
    });

    test('shows a missing ADR folder as a one-line error', (testContext) => {
        // Given
        const missingFolder = path.join(createTemporaryFolder(testContext), 'missing');

        // When
        const commandResult = runScript('Commit message convention', '--dir', missingFolder);

        // Then
        assert.equal(commandResult.status, 1);
        assert.match(commandResult.stderr, /^error: ENOENT: no such file or directory/m);
        assert.doesNotMatch(commandResult.stderr, /^\s+at /m);
    });

    test('shows an unknown option as a one-line error and writes nothing', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext);
        const filesBefore = snapshotFolder(adrFolder);

        // When
        const commandResult = runScript(
            'Commit message convention',
            '--bogus',
            '--dir',
            adrFolder,
        );

        // Then
        assert.equal(commandResult.status, 1);
        assert.match(commandResult.stderr, /^error: Unknown option '--bogus'/m);
        assert.doesNotMatch(commandResult.stderr, /^\s+at /m);
        assert.deepEqual(snapshotFolder(adrFolder), filesBefore);
    });

    test('shows the stack trace of a bug instead of a one-line error', (testContext) => {
        // Given
        const adrFolder = createAdrFolder(testContext);
        const bugPath = path.join(createTemporaryFolder(testContext), 'bug.mjs');
        fs.writeFileSync(
            bugPath,
            `
import fs from 'node:fs';
fs.readdirSync = () => {
    throw new TypeError('simulated bug');
};
`,
        );

        // When
        const commandResult = runScriptWithPreload(
            bugPath,
            'Commit message convention',
            '--dir',
            adrFolder,
        );

        // Then
        assert.equal(commandResult.status, 1);
        assert.match(commandResult.stderr, /TypeError: simulated bug\r?\n\s+at /);
        assert.doesNotMatch(commandResult.stderr, /^error: /m);
    });
});
