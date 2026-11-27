// Scaffolds a numbered ADR: copies docs/adr/template.md to the next numbered
// file in docs/adr and adds the new record's row to the table in
// docs/adr/README.md. It does only that; the decision itself is written by
// hand. The rules it follows are in
// docs/adr/0001-architecture-decision-records.md.
//
// Usage: node tools/new-adr.mjs <title> [--dir <folder>]
// Tests: node --test tools/new-adr.spec.mjs
//
// The decisions are made by pure functions that only turn values into new
// values. Reading and writing files, the clock and the command line stay in a
// thin layer around them: createAdr and runCli.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const DEFAULT_ADR_FOLDER = fileURLToPath(new URL('../docs/adr/', import.meta.url));
const TEMPLATE_FILE_NAME = 'template.md';
const INDEX_FILE_NAME = 'README.md';
const ADR_FILE_NAME_PATTERN = /^(\d{4})-.+\.md$/;
const NEW_ADR_STATUS = 'proposed';
const USAGE = 'usage: node tools/new-adr.mjs <title> [--dir <folder>]';

/**
 * Something the script refuses to do, such as a bad title or a template it
 * can't use. The command line shows only its message. Any other error is a bug
 * and keeps its stack trace.
 */
class Refusal extends Error {}

// The thin layer around the disk and the clock.

/**
 * Creates the next numbered ADR in `adrFolder` and adds its row to the index.
 * It reads the folder, asks planNewAdr what to write, and only then writes, so
 * a refusal leaves the folder as it was. Returns the path of the new file.
 */
export function createAdr(adrFolder, rawTitle, date) {
    const indexPath = path.join(adrFolder, INDEX_FILE_NAME);
    const plan = planNewAdr({
        rawTitle,
        today: formatDate(date),
        existingFileNames: fs.readdirSync(adrFolder),
        templateContent: fs.readFileSync(path.join(adrFolder, TEMPLATE_FILE_NAME), 'utf8'),
        indexContent: fs.readFileSync(indexPath, 'utf8'),
    });

    const filePath = path.join(adrFolder, plan.fileName);
    fs.writeFileSync(filePath, plan.fileContent, { flag: 'wx' });
    fs.writeFileSync(indexPath, plan.indexContent);
    return filePath;
}

// The decisions: pure functions. No disk, no clock, nothing modified in place.

/**
 * Works out what a new ADR looks like, from the title, today's date and what
 * the folder holds now. Returns the new file's name and content, and the index
 * with its new row. Throws a Refusal when it can't.
 */
function planNewAdr({ rawTitle, today, existingFileNames, templateContent, indexContent }) {
    const { heading, slug } = describeTitle(rawTitle);
    const number = nextAdrNumber(existingFileNames);
    const fileName = `${number}-${slug}.md`;
    const newRow = `| [${number}](${fileName}) | ${heading} | ${NEW_ADR_STATUS} | ${today} |`;
    return {
        fileName,
        fileContent: fillTemplate(templateContent, { heading, today }),
        indexContent: addIndexRow(indexContent, newRow),
    };
}

/** Checks a title and returns its heading text and its file-name slug. */
function describeTitle(rawTitle) {
    const title = rawTitle.trim();
    if (title === '') {
        throw new Refusal('the title is empty');
    }
    if (title.includes('|')) {
        throw new Refusal('the title must not contain "|"');
    }
    const slug = makeSlug(title);
    if (slug === '') {
        throw new Refusal('the title has no letters or digits');
    }
    return { heading: title.charAt(0).toUpperCase() + title.slice(1), slug };
}

/** The next ADR number as four digits: one above the highest `NNNN-*.md`. */
function nextAdrNumber(fileNames) {
    const numbers = fileNames.flatMap((fileName) => {
        const match = ADR_FILE_NAME_PATTERN.exec(fileName);
        return match === null ? [] : [Number(match[1])];
    });
    return String(Math.max(0, ...numbers) + 1).padStart(4, '0');
}

/** Lower-case ASCII letters and digits, words joined by single hyphens. */
function makeSlug(title) {
    return title
        .normalize('NFD')
        .replace(/\p{Mark}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

/** The template with exactly three lines changed: status, date and heading. */
function fillTemplate(templateContent, { heading, today }) {
    const edits = [
        { pattern: /^status:/, newLine: `status: ${NEW_ADR_STATUS}`, missing: '"status:" line' },
        { pattern: /^date:/, newLine: `date: ${today}`, missing: '"date:" line' },
        { pattern: /^# /, newLine: `# ${heading}`, missing: '"#" heading' },
    ];
    return edits.reduce(replaceFirstTemplateLine, templateContent.split('\n')).join('\n');
}

/** A copy of the template's lines with the first line the edit matches replaced. */
function replaceFirstTemplateLine(lines, { pattern, newLine, missing }) {
    const lineIndex = lines.findIndex((line) => pattern.test(line));
    if (lineIndex === -1) {
        throw new Refusal(`${TEMPLATE_FILE_NAME} has no ${missing}`);
    }
    return lines.with(lineIndex, newLine);
}

/** The index with `newRow` added right below the last line of its table. */
function addIndexRow(indexContent, newRow) {
    const lines = indexContent.split('\n');
    const lastTableLine = lines.findLastIndex((line) => line.startsWith('|'));
    if (lastTableLine === -1) {
        throw new Refusal(`${INDEX_FILE_NAME} has no index table`);
    }
    return lines.toSpliced(lastTableLine + 1, 0, newRow).join('\n');
}

/** A date as YYYY-MM-DD, in local time. */
function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// The command line.

/**
 * Runs the command line and returns the exit code. A Refusal, a file-system
 * error (ENOENT, EACCES) and an argument error all carry a message the user
 * can act on, so they are shown as one line. Anything else is a bug and keeps
 * its stack trace.
 */
function runCli(commandLineArguments) {
    try {
        const { values, positionals } = parseArgs({
            args: commandLineArguments,
            options: { dir: { type: 'string', default: DEFAULT_ADR_FOLDER } },
            allowPositionals: true,
        });
        if (positionals.length === 0) {
            console.error(USAGE);
            return 1;
        }
        console.log(createAdr(values.dir, positionals.join(' '), new Date()));
        return 0;
    } catch (error) {
        const isActionable = error instanceof Refusal || typeof error.code === 'string';
        if (!isActionable) {
            throw error;
        }
        console.error(`error: ${error.message}`);
        return 1;
    }
}

// Only when run as a command, not when the tests import createAdr.
if (import.meta.main) {
    process.exitCode = runCli(process.argv.slice(2));
}
