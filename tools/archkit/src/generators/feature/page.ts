import { applyChangesToString, ChangeType, joinPathFragments, type StringChange, type Tree } from '@nx/devkit';
import * as ts from 'typescript';

export const ROUTES_FILE = 'apps/web/src/app/app.routes.ts';
const PAGES_FOLDER = 'apps/web/src/app/pages';
const ROUTES_VARIABLE = 'appRoutes';

// Expected failures of the page step, as opposed to bugs: the app is not in the shape the generator relies on.
export class RoutesNotFoundError extends Error {}

const capitalize = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

// collection + test-feature gives CollectionTestFeaturePage
export function pageClassName(scope: string, feature: string): string {
    const words = [...scope.split('-'), ...feature.split('-')];
    return `${words.map((word) => capitalize(word)).join('')}Page`;
}

export function pageFileName(scope: string, feature: string): string {
    return `${scope}-${feature}.page`;
}

// An empty composition page. The template is empty on purpose: what a page binds comes with the feature's own work.
export function pageSource(scope: string, feature: string): string {
    return [
        `// A page holds no logic: under the "pages bind only" rule it only binds the components of the ${scope}-${feature} feature.`,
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
export function routeSource(scope: string, feature: string): string {
    return `{ path: '${feature}', loadComponent: () => import('./pages/${pageFileName(scope, feature)}') }`;
}

// The array literal that the appRoutes constant of the routes file is set to, or undefined when there is none.
function findRoutesArray(sourceFile: ts.SourceFile): ts.ArrayLiteralExpression | undefined {
    const declarations = sourceFile.statements
        .filter((statement) => ts.isVariableStatement(statement))
        .flatMap((statement) => statement.declarationList.declarations);
    const routesDeclaration = declarations.find(
        (declaration) => ts.isIdentifier(declaration.name) && declaration.name.text === ROUTES_VARIABLE,
    );
    const initializer = routesDeclaration?.initializer;
    return initializer !== undefined && ts.isArrayLiteralExpression(initializer) ? initializer : undefined;
}

// The routes file with the route as the last element of the appRoutes array. Everything else stays as it was.
export function withRoute(routesSource: string, route: string): string {
    const sourceFile = ts.createSourceFile(ROUTES_FILE, routesSource, ts.ScriptTarget.Latest, true);
    const routesArray = findRoutesArray(sourceFile);
    if (routesArray === undefined) {
        throw new RoutesNotFoundError(`${ROUTES_FILE} has no "${ROUTES_VARIABLE}" constant set to an array literal.`);
    }

    const lastRoute = routesArray.elements.at(-1);
    const change: StringChange =
        lastRoute === undefined
            ? { type: ChangeType.Insert, index: routesArray.getStart() + 1, text: route }
            : { type: ChangeType.Insert, index: lastRoute.getEnd(), text: `, ${route}` };
    return applyChangesToString(routesSource, [change]);
}

// Creates the page of the feature and adds its lazy route to the app.
export function addPageAndRoute(tree: Tree, scope: string, feature: string): void {
    const routesSource = tree.read(ROUTES_FILE, 'utf8');
    if (routesSource === null) {
        throw new RoutesNotFoundError(`${ROUTES_FILE} does not exist; the generator adds the route of a web page to it.`);
    }

    tree.write(joinPathFragments(PAGES_FOLDER, `${pageFileName(scope, feature)}.ts`), pageSource(scope, feature));
    tree.write(ROUTES_FILE, withRoute(routesSource, routeSource(scope, feature)));
}
