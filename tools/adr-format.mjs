// Checks that an architecture decision record has the shape of MADR, as
// docs/adr/template.md lays it out. It judges the shape only, not the wording
// or the decision.

// The template's headings, in the order in which a record may have them.
const TEMPLATE_HEADINGS = [
    '## Context and Problem Statement',
    '## Decision Drivers',
    '## Considered Options',
    '## Decision Outcome',
    '### Consequences',
    '### Confirmation',
    '## Pros and Cons of the Options',
    '## More Information',
];
const REQUIRED_HEADINGS = ['## Context and Problem Statement', '## Considered Options', '## Decision Outcome'];
// Under this heading a record names its own subsections, one per option.
const FREE_SUBSECTIONS_HEADING = '## Pros and Cons of the Options';
const FRONT_MATTER_PATTERN = /^---\n([\s\S]*?)\n---\n/;
const STATUS_PATTERN = /^status: (proposed|rejected|accepted|deprecated|superseded by ADR-\d{4})$/m;
const DATE_PATTERN = /^date: \d{4}-\d{2}-\d{2}$/m;
const DECISION_MAKERS_PATTERN = /^decision-makers: \S/m;
const CHOSEN_OPTION_PATTERN = /^Chosen option: "([^"]+)"/;
const HEADING_PATTERN = /^(#{1,3}) /;
const FENCE_PATTERN = /^(```|~~~)/;

/**
The ways in which a record departs from the format, as one sentence each.
*/
export function findFormatProblems(recordContent) {
    const frontMatter = FRONT_MATTER_PATTERN.exec(recordContent);
    const body = recordContent.replace(FRONT_MATTER_PATTERN, '');
    const lines = maskCodeBlocks(body.split('\n'));
    const sections = listSections(lines);
    return [
        ...findFrontMatterProblems(frontMatter),
        ...findTitleProblems(lines),
        ...findHeadingProblems(sections),
        ...findEmptySectionProblems(sections),
        ...findChosenOptionProblems(sections),
    ];
}

function findFrontMatterProblems(frontMatter) {
    if (frontMatter === null) {
        return ['the record has no front matter'];
    }
    const fields = frontMatter[1];
    return [
        ...(STATUS_PATTERN.test(fields) ? [] : ['the status is missing or unknown']),
        ...(DATE_PATTERN.test(fields) ? [] : ['the date is not YYYY-MM-DD']),
        ...(DECISION_MAKERS_PATTERN.test(fields) ? [] : ['the decision-makers are missing']),
    ];
}

function findTitleProblems(lines) {
    const titleCount = lines.filter((line) => line.startsWith('# ')).length;
    const startsWithTitle = lines.join('\n').trimStart().startsWith('# ');
    return titleCount === 1 && startsWithTitle ? [] : ['the record must start with one title'];
}

/**
Reports missing, unknown and misplaced headings.
*/
function findHeadingProblems(sections) {
    const headings = sections.map((section) => section.heading);
    const missing = REQUIRED_HEADINGS.filter((heading) => !headings.includes(heading));
    const unknown = sections.filter((section) => !TEMPLATE_HEADINGS.includes(section.heading) && !isFreeSubsection(section));
    const positions = headings.map((heading) => TEMPLATE_HEADINGS.indexOf(heading)).filter((position) => position !== -1);
    const isOrdered = positions.every((position, index) => index === 0 || position > positions[index - 1]);
    return [
        ...missing.map((heading) => `"${heading}" is missing`),
        ...unknown.map((section) => `"${section.heading}" is not a heading of the template`),
        ...(isOrdered ? [] : ['the headings are not in the order of the template']),
    ];
}

function findEmptySectionProblems(sections) {
    return sections.filter((section) => section.body.every((line) => line.trim() === '')).map((section) => `"${section.heading}" is empty`);
}

/**
The outcome has to open with the chosen option, and that option has to be one
of the considered ones, alone or followed by a colon and a remark.
*/
function findChosenOptionProblems(sections) {
    const options = sections.find((section) => section.heading === '## Considered Options');
    const outcome = sections.find((section) => section.heading === '## Decision Outcome');
    if (options === undefined || outcome === undefined) {
        return [];
    }
    const chosen = CHOSEN_OPTION_PATTERN.exec(collapseSpace(outcome.body.join(' ')));
    if (chosen === null) {
        return ['the decision outcome does not start with Chosen option: "…"'];
    }
    const isConsidered = listItems(options.body).some((item) => item === chosen[1] || item.startsWith(`${chosen[1]}:`));
    return isConsidered ? [] : [`the chosen option "${chosen[1]}" is not a considered option`];
}

/**
Every second and third level heading with the lines that belong to it, up to
the next heading of the same or a higher level, and the second level heading
it sits under.
*/
function listSections(lines) {
    return lines.map((line, lineIndex) => readSection(lines, lineIndex)).filter((section) => section.level >= 2);
}

function readSection(lines, lineIndex) {
    const level = headingLevel(lines[lineIndex]);
    const rest = lines.slice(lineIndex + 1);
    const end = rest.findIndex((nextLine) => headingLevel(nextLine) > 0 && headingLevel(nextLine) <= level);
    const parent = lines.slice(0, lineIndex).findLast((previousLine) => headingLevel(previousLine) === 2);
    return { heading: lines[lineIndex].trimEnd(), level, parent, body: end === -1 ? rest : rest.slice(0, end) };
}

/**
1 to 3 for a heading, 0 for any other line.
*/
function headingLevel(line) {
    return HEADING_PATTERN.exec(line)?.[1].length ?? 0;
}

function isFreeSubsection(section) {
    return section.level === 3 && section.parent === FREE_SUBSECTIONS_HEADING;
}

/**
The lines with those of code blocks replaced, so that nothing in them is read
as a heading.
*/
function maskCodeBlocks(lines) {
    return lines.map((line, lineIndex) => (FENCE_PATTERN.test(line) || isInsideCodeBlock(lines, lineIndex) ? 'code' : line));
}

/**
An odd number of fences above a line means that a code block is still open.
*/
function isInsideCodeBlock(lines, lineIndex) {
    return lines.slice(0, lineIndex).filter((line) => FENCE_PATTERN.test(line)).length % 2 === 1;
}

/**
The items of a bullet list, each on one line.
*/
function listItems(lines) {
    return lines
        .join('\n')
        .split(/^\* /m)
        .slice(1)
        .map((item) => collapseSpace(item));
}

function collapseSpace(text) {
    return text.replaceAll(/\s+/g, ' ').trim();
}
