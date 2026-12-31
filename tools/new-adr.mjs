// Creates a numbered ADR from docs/adr/template.md in the next free number of
// docs/adr and adds the new record's row to the table in docs/adr/README.md.
// With --stdin it reads the ADR's text as JSON, one Markdown string per
// section, and puts each into its section of the template; without it, it
// copies the template with only the title, date and status filled in. The
// rules it follows are in
// docs/adr/0001-decision-records.md.
//
// Usage: node tools/new-adr.mjs <title> [--stdin] [--dir <folder>]
// The folder of --dir has to be inside the folder the script is run from.
// Tests: node --test tools/new-adr.spec.mjs
//
// The decisions are made by pure functions that only turn values into new
// values. Reading and writing files, the clock and the command line stay in a
// thin layer around them: createAdr and runCli.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { findFormatProblems } from './adr-format.mjs';

const DEFAULT_ADR_FOLDER = fileURLToPath(new URL('../docs/adr/', import.meta.url));
const TEMPLATE_FILE_NAME = 'template.md';
const INDEX_FILE_NAME = 'README.md';
const ADR_FILE_NAME_PATTERN = /^(\d{4})-.+\.md$/;
const NEW_ADR_STATUS = 'proposed';
// The template heading that each section of the ADR text goes under.
const SECTION_HEADINGS = {
    context: '## Context and Problem Statement',
    decisionDrivers: '## Decision Drivers',
    consideredOptions: '## Considered Options',
    decisionOutcome: '## Decision Outcome',
    consequences: '### Consequences',
    confirmation: '### Confirmation',
    prosAndCons: '## Pros and Cons of the Options',
    moreInformation: '## More Information',
};
const COMMENT_LINE_PATTERN = /^<!--.*-->$/;
const USAGE = 'usage: node tools/new-adr.mjs <title> [--stdin] [--dir <folder>]';
const DECISION_MAKERS_KEY = 'decisionMakers';
// What every ADR text must have; the other sections are optional.
const REQUIRED_TEXT_KEYS = [DECISION_MAKERS_KEY, 'context', 'consideredOptions', 'decisionOutcome'];

/**
Something the script refuses to do, such as a bad title or a template it
can't use. The command line shows only its message. Any other error is a bug
and keeps its stack trace.
*/
class Refusal extends Error {}

// The thin layer around the disk and the clock.

/**
Creates the next numbered ADR in `adrFolder` and adds its row to the index.
It reads the folder, asks planNewAdr what to write, and only then writes, so
a refusal leaves the folder as it was. Returns the path of the new file.
*/
export function createAdr(adrFolder, rawTitle, date, sections = {}) {
    const indexPath = path.join(adrFolder, INDEX_FILE_NAME);
    const plan = planNewAdr({
        rawTitle,
        sections,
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
Works out what a new ADR looks like, from the title, today's date and what
the folder holds now. Returns the new file's name and content, and the index
with its new row. Throws a Refusal when it can't.
*/
function planNewAdr({ rawTitle, sections, today, existingFileNames, templateContent, indexContent }) {
    const { heading, slug } = describeTitle(rawTitle);
    checkText(sections);
    const number = nextAdrNumber(existingFileNames);
    const fileName = `${number}-${slug}.md`;
    const newRow = `| [${number}](${fileName}) | ${heading} | ${NEW_ADR_STATUS} | ${today} |`;
    const fileContent = fillTemplate(templateContent, { heading, today, sections });
    checkShape(sections, fileContent);
    return {
        fileName,
        fileContent,
        indexContent: addIndexRow(indexContent, newRow),
    };
}

/**
Checks the text given for the ADR. No text at all is fine: the template is
then copied as it is. Otherwise every key must be a known one holding text
that is not empty, and the required keys must be there.
*/
function checkText(sections) {
    const keys = Object.keys(sections);
    if (keys.length === 0) {
        return;
    }
    const knownKeys = new Set([DECISION_MAKERS_KEY, ...Object.keys(SECTION_HEADINGS)]);
    const unknownKey = keys.find((key) => !knownKeys.has(key));
    if (unknownKey !== undefined) {
        throw new Refusal(`the text has an unknown section "${unknownKey}"`);
    }
    const badKey = keys.find((key) => typeof sections[key] !== 'string' || sections[key].trim() === '');
    if (badKey !== undefined) {
        throw new Refusal(`the text of "${badKey}" must be text that is not empty`);
    }
    const missingKey = REQUIRED_TEXT_KEYS.find((key) => !Object.hasOwn(sections, key));
    if (missingKey !== undefined) {
        throw new Refusal(`the text has no "${missingKey}", which every ADR needs`);
    }
}

/**
Checks that the record made from the text has the shape of MADR. A template
copied without text still has its placeholders, so it is not checked.
*/
function checkShape(sections, fileContent) {
    if (Object.keys(sections).length === 0) {
        return;
    }
    const problems = findFormatProblems(fileContent);
    if (problems.length > 0) {
        throw new Refusal(`the record would not have the shape of MADR: ${problems.join('; ')}`);
    }
}

/**
Checks a title and returns its heading text and its file-name slug.
*/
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

/**
The next ADR number as four digits: one above the highest `NNNN-*.md`.
*/
function nextAdrNumber(fileNames) {
    const numbers = fileNames.flatMap((fileName) => {
        const match = ADR_FILE_NAME_PATTERN.exec(fileName);
        return match === null ? [] : [Number(match[1])];
    });
    return String(Math.max(0, ...numbers) + 1).padStart(4, '0');
}

/**
Lower-case ASCII letters and digits, words joined by single hyphens.
*/
function makeSlug(title) {
    return title
        .normalize('NFD')
        .replaceAll(/\p{Mark}/gu, '')
        .toLowerCase()
        .replaceAll(/[^a-z0-9]+/g, '-')
        .replaceAll(/^-|-$/g, '');
}

/**
The template with its status, date and heading lines changed, and the body
of each given section replaced by its text.
*/
function fillTemplate(templateContent, { heading, today, sections }) {
    const edits = [
        { pattern: /^status:/, newLine: `status: ${NEW_ADR_STATUS}`, missing: '"status:" line' },
        { pattern: /^date:/, newLine: `date: ${today}`, missing: '"date:" line' },
        { pattern: /^# /, newLine: `# ${heading}`, missing: '"#" heading' },
    ];
    const decisionMakersEdits = Object.hasOwn(sections, DECISION_MAKERS_KEY)
        ? [
              {
                  pattern: /^decision-makers:/,
                  newLine: `decision-makers: ${sections[DECISION_MAKERS_KEY]}`,
                  missing: '"decision-makers:" line',
              },
          ]
        : [];
    const editedLines = applyEach(templateContent.split('\n'), [...edits, ...decisionMakersEdits], replaceFirstTemplateLine);
    const sectionEntries = Object.entries(sections).filter(([key]) => key !== DECISION_MAKERS_KEY);
    const filledLines = applyEach(editedLines, sectionEntries, replaceSectionBody);
    const hasText = Object.keys(sections).length > 0;
    return (hasText ? removeUnusedParts(filledLines, sections) : filledLines).join('\n');
}

/**
The lines without the sections that were not given and without the
template's comment lines, which only guide whoever fills the template in.
*/
function removeUnusedParts(lines, sections) {
    const omittedSectionKeys = Object.keys(SECTION_HEADINGS).filter((sectionKey) => !Object.hasOwn(sections, sectionKey));
    return applyEach(lines, omittedSectionKeys, removeSection).filter((line) => !COMMENT_LINE_PATTERN.test(line));
}

/**
The lines after `change` was applied for each item in turn, first to last.
*/
function applyEach(lines, items, change) {
    return items.length === 0 ? lines : applyEach(change(lines, items[0]), items.slice(1), change);
}

/**
A copy of the template's lines with one section removed: its heading and its
body. The comment line above the heading goes with the other comments.
*/
function removeSection(lines, sectionKey) {
    const { headingIndex, bodyEnd } = locateSection(lines, sectionKey);
    return lines.toSpliced(headingIndex, bodyEnd - headingIndex);
}

/**
A copy of the template's lines with the body under one section's heading
replaced by `text`.
*/
function replaceSectionBody(lines, [sectionKey, text]) {
    const { headingIndex, bodyEnd } = locateSection(lines, sectionKey);
    const bodyLength = bodyEnd - headingIndex - 1;
    return lines.toSpliced(headingIndex + 1, bodyLength, '', ...text.split('\n'), '');
}

/**
Where a section sits in the template: the index of its heading and the
index where its body ends. The body ends at the next section heading, so
the placeholder headings of a section's own options belong to it, and a
comment line right above that next heading does not.
*/
function locateSection(lines, sectionKey) {
    const sectionHeading = SECTION_HEADINGS[sectionKey];
    const headingIndex = lines.indexOf(sectionHeading);
    if (headingIndex === -1) {
        throw new Refusal(`${TEMPLATE_FILE_NAME} has no "${sectionHeading}" heading`);
    }
    const sectionHeadings = Object.values(SECTION_HEADINGS);
    const nextHeadingIndex = lines.findIndex((line, lineIndex) => lineIndex > headingIndex && sectionHeadings.includes(line));
    return { headingIndex, bodyEnd: findBodyEnd(lines, nextHeadingIndex) };
}

/**
A copy of the template's lines with the first line the edit matches replaced.
*/
function replaceFirstTemplateLine(lines, { pattern, newLine, missing }) {
    const lineIndex = lines.findIndex((line) => pattern.test(line));
    if (lineIndex === -1) {
        throw new Refusal(`${TEMPLATE_FILE_NAME} has no ${missing}`);
    }
    return lines.with(lineIndex, newLine);
}

/**
Where a section's body ends, given the index of the next section heading
(-1 for none): at that heading, or at the comment line right above it.
*/
function findBodyEnd(lines, nextHeadingIndex) {
    if (nextHeadingIndex === -1) {
        return lines.length;
    }
    const hasCommentAbove = COMMENT_LINE_PATTERN.test(lines[nextHeadingIndex - 1]);
    return hasCommentAbove ? nextHeadingIndex - 1 : nextHeadingIndex;
}

/**
The index with `newRow` added right below the last line of its table.
*/
function addIndexRow(indexContent, newRow) {
    const lines = indexContent.split('\n');
    const lastTableLine = lines.findLastIndex((line) => line.startsWith('|'));
    if (lastTableLine === -1) {
        throw new Refusal(`${INDEX_FILE_NAME} has no index table`);
    }
    return lines.toSpliced(lastTableLine + 1, 0, newRow).join('\n');
}

/**
A date as YYYY-MM-DD, in local time.
*/
function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// The command line.

/**
The ADR text from the JSON that was given, or a Refusal when it isn't a JSON object.
*/
function parseText(jsonText) {
    const parsedText = parseJson(jsonText);
    if (parsedText === null || typeof parsedText !== 'object' || Array.isArray(parsedText)) {
        throw new Refusal('the text on standard input must be a JSON object');
    }
    return parsedText;
}

/**
The value in jsonText, or a Refusal that says it is not valid JSON.
*/
function parseJson(jsonText) {
    try {
        return JSON.parse(jsonText);
    } catch (error) {
        throw new Refusal(`the text on standard input is not valid JSON: ${error.message}`);
    }
}

/**
The real path of `folder`, or a Refusal when it is outside `baseFolder`. An
agent may run the script without asking, so it must not write anywhere else.
*/
function resolveFolderInside(baseFolder, folder) {
    const realBaseFolder = fs.realpathSync(baseFolder);
    const realFolder = fs.realpathSync(folder);
    if (realFolder !== realBaseFolder && !realFolder.startsWith(realBaseFolder + path.sep)) {
        throw new Refusal('--dir must be inside the current folder');
    }
    return realFolder;
}

/**
Runs the command line and returns the exit code. A Refusal, a file-system
error (ENOENT, EACCES) and an argument error all carry a message the user
can act on, so they are shown as one line. Anything else is a bug and keeps
its stack trace.
*/
function runCli(commandLineArguments) {
    try {
        const { values, positionals } = parseArgs({
            args: commandLineArguments,
            options: {
                dir: { type: 'string' },
                stdin: { type: 'boolean', default: false },
            },
            allowPositionals: true,
        });
        if (positionals.length === 0) {
            console.error(USAGE);
            return 1;
        }
        const sections = values.stdin ? parseText(fs.readFileSync(0, 'utf8')) : {};
        const adrFolder = values.dir === undefined ? DEFAULT_ADR_FOLDER : resolveFolderInside(process.cwd(), values.dir);
        console.log(createAdr(adrFolder, positionals.join(' '), new Date(), sections));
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
