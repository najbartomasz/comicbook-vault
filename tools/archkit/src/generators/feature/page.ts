import { applyChangesToString, ChangeType, joinPathFragments, type StringChange, type Tree } from '@nx/devkit';
import * as ts from 'typescript';

const ROUTES_FILE = 'apps/web/src/app/app.routes.ts';
const PAGES_FOLDER = 'apps/web/src/app/pages';
const ROUTES_VARIABLE = 'appRoutes';
const ACCESSIBILITY_SPEC_FILE = 'apps/web-e2e/src/accessibility.spec.ts';
const PAGE_PATHS_VARIABLE = 'pagePaths';

// Expected failures of the page step, as opposed to bugs: the app is not in the shape the generator relies on.
class RoutesNotFoundError extends Error {}
class PagePathsNotFoundError extends Error {}

const capitalize = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

// collection + test-feature gives CollectionTestFeaturePage
function pageClassName(scope: string, feature: string): string {
    const words = [...scope.split('-'), ...feature.split('-')];
    return `${words.map((word) => capitalize(word)).join('')}Page`;
}

function pageFileName(scope: string, feature: string): string {
    return `${scope}-${feature}.page`;
}

// An empty composition page. The template is empty on purpose: what a page binds comes with the feature's own work.
function pageSource(scope: string, feature: string): string {
    return [
        `// A page holds no logic: it puts the components of the ${scope}-${feature} feature together and navigates (ADR-0011).`,
        "import { ChangeDetectionStrategy, Component } from '@angular/core';",
        '',
        '@Component({',
        "    template: '',",
        '    changeDetection: ChangeDetectionStrategy.OnPush,',
        '})',
        `export default class ${pageClassName(scope, feature)} {}`,
        '',
    ].join('\n');
}

// The lazy route to the page. The path is a placeholder: URLs belong to the app, so it is edited by hand.
function routeSource(scope: string, feature: string): string {
    return `{ path: '${feature}', loadComponent: () => import('./pages/${pageFileName(scope, feature)}') }`;
}

// The array literal that a constant of a file is set to, or undefined when there is none.
function findArray(source: string, fileName: string, variableName: string): ts.ArrayLiteralExpression | undefined {
    const sourceFile = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true);
    const declarations = sourceFile.statements
        .filter((statement) => ts.isVariableStatement(statement))
        .flatMap((statement) => statement.declarationList.declarations);
    const declaration = declarations.find((candidate) => ts.isIdentifier(candidate.name) && candidate.name.text === variableName);
    const initializer = declaration?.initializer;
    return initializer !== undefined && ts.isArrayLiteralExpression(initializer) ? initializer : undefined;
}

// The source with the element added as the last one of the array. Everything else stays as it was.
function withElement(source: string, array: ts.ArrayLiteralExpression, element: string): string {
    const lastElement = array.elements.at(-1);
    const change: StringChange =
        lastElement === undefined
            ? { type: ChangeType.Insert, index: array.getStart() + 1, text: element }
            : { type: ChangeType.Insert, index: lastElement.getEnd(), text: `, ${element}` };
    return applyChangesToString(source, [change]);
}

// The routes file with the route as the last element of the appRoutes array.
export function withRoute(routesSource: string, route: string): string {
    const routesArray = findArray(routesSource, ROUTES_FILE, ROUTES_VARIABLE);
    if (routesArray === undefined) {
        throw new RoutesNotFoundError(`${ROUTES_FILE} has no "${ROUTES_VARIABLE}" constant set to an array literal.`);
    }
    return withElement(routesSource, routesArray, route);
}

// The accessibility spec with the path of the new page among the pages that it scans.
function withPagePath(specSource: string, feature: string): string {
    const pagePaths = findArray(specSource, ACCESSIBILITY_SPEC_FILE, PAGE_PATHS_VARIABLE);
    if (pagePaths === undefined) {
        throw new PagePathsNotFoundError(`${ACCESSIBILITY_SPEC_FILE} has no "${PAGE_PATHS_VARIABLE}" constant set to an array literal.`);
    }
    return withElement(specSource, pagePaths, `'/${feature}'`);
}

// Creates the page of the feature, adds its lazy route to the app and its path to the accessibility test.
export function addPageAndRoute(tree: Tree, scope: string, feature: string): void {
    const routesSource = tree.read(ROUTES_FILE, 'utf8');
    if (routesSource === null) {
        throw new RoutesNotFoundError(`${ROUTES_FILE} does not exist; the generator adds the route of a web page to it.`);
    }

    const specSource = withPagePath(tree.read(ACCESSIBILITY_SPEC_FILE, 'utf8') ?? '', feature);

    tree.write(joinPathFragments(PAGES_FOLDER, `${pageFileName(scope, feature)}.ts`), pageSource(scope, feature));
    tree.write(ROUTES_FILE, withRoute(routesSource, routeSource(scope, feature)));
    tree.write(ACCESSIBILITY_SPEC_FILE, specSource);
}
