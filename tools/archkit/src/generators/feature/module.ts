import { applyChangesToString, ChangeType, joinPathFragments, type StringChange, type Tree } from '@nx/devkit';
import * as ts from 'typescript';

export const APP_MODULE_FILE = 'apps/api/src/app/app.module.ts';
const APP_MODULE_CLASS = 'AppModule';

// Expected failures of the module step, as opposed to bugs: the app is not in the shape the generator relies on.
export class AppModuleNotFoundError extends Error {}

const capitalize = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

// test-feature gives TestFeatureModule
export function moduleClassName(feature: string): string {
    return `${feature
        .split('-')
        .map((word) => capitalize(word))
        .join('')}Module`;
}

export function moduleSource(feature: string): string {
    return ["import { Module } from '@nestjs/common';", '', '@Module({})', `export class ${moduleClassName(feature)} {}`, ''].join('\n');
}

// The spec compiles a testing module that imports the class. Without it the module is an untested file.
export function moduleSpecSource(feature: string): string {
    const className = moduleClassName(feature);
    return [
        "import { Test } from '@nestjs/testing';",
        "import { describe, expect, it } from 'vitest';",
        `import { ${className} } from './${feature}.module';`,
        '',
        `describe('${className}', () => {`,
        "    it('compiles', async () => {",
        '        // Given',
        `        const testingModuleBuilder = Test.createTestingModule({ imports: [${className}] });`,
        '',
        '        // When',
        '        const testingModule = await testingModuleBuilder.compile();',
        '',
        '        // Then',
        `        expect(testingModule.get(${className})).toBeInstanceOf(${className});`,
        '    });',
        '});',
        '',
    ].join('\n');
}

// The imports array of the @Module decorator of the AppModule class, or undefined when there is none.
function findImportsArray(sourceFile: ts.SourceFile): ts.ArrayLiteralExpression | undefined {
    const appModule = sourceFile.statements.find(
        (statement): statement is ts.ClassDeclaration => ts.isClassDeclaration(statement) && statement.name?.text === APP_MODULE_CLASS,
    );
    const decorators = appModule === undefined ? [] : (ts.getDecorators(appModule) ?? []);
    const options = decorators
        .map((decorator) => decorator.expression)
        .filter((expression): expression is ts.CallExpression => ts.isCallExpression(expression))
        .flatMap((call) => call.arguments)
        .find((argument): argument is ts.ObjectLiteralExpression => ts.isObjectLiteralExpression(argument));
    const property = options?.properties.find(
        (candidate): candidate is ts.PropertyAssignment =>
            ts.isPropertyAssignment(candidate) && ts.isIdentifier(candidate.name) && candidate.name.text === 'imports',
    );
    return property !== undefined && ts.isArrayLiteralExpression(property.initializer) ? property.initializer : undefined;
}

// The AppModule source with the import statement after the last import, and the class as the last element of imports.
export function withModule(appModuleSource: string, className: string, alias: string): string {
    const sourceFile = ts.createSourceFile(APP_MODULE_FILE, appModuleSource, ts.ScriptTarget.Latest, true);
    const importsArray = findImportsArray(sourceFile);
    if (importsArray === undefined) {
        throw new AppModuleNotFoundError(`${APP_MODULE_FILE} has no ${APP_MODULE_CLASS} class with an "imports" array literal in @Module.`);
    }

    const lastImport = sourceFile.statements.findLast((statement) => ts.isImportDeclaration(statement));
    const importStatement: StringChange = {
        type: ChangeType.Insert,
        index: lastImport === undefined ? 0 : lastImport.getEnd(),
        text: lastImport === undefined ? `import { ${className} } from '${alias}';\n` : `\nimport { ${className} } from '${alias}';`,
    };
    const lastElement = importsArray.elements.at(-1);
    const element: StringChange =
        lastElement === undefined
            ? { type: ChangeType.Insert, index: importsArray.getStart() + 1, text: className }
            : { type: ChangeType.Insert, index: lastElement.getEnd(), text: `, ${className}` };
    return applyChangesToString(appModuleSource, [importStatement, element]);
}

// Creates the module of the feature, exports it from the infrastructure barrel and registers it in AppModule.
export function addApiModule(tree: Tree, scope: string, feature: string): void {
    const appModuleSource = tree.read(APP_MODULE_FILE, 'utf8');
    if (appModuleSource === null) {
        throw new AppModuleNotFoundError(`${APP_MODULE_FILE} does not exist; the generator registers the api module of a feature in it.`);
    }

    const folder = joinPathFragments('libs', 'api', scope, feature, 'src', 'infrastructure');
    tree.write(joinPathFragments(folder, `${feature}.module.ts`), moduleSource(feature));
    tree.write(joinPathFragments(folder, `${feature}.module.spec.ts`), moduleSpecSource(feature));
    tree.write(joinPathFragments(folder, 'index.ts'), `export * from './${feature}.module';\n`);
    tree.write(APP_MODULE_FILE, withModule(appModuleSource, moduleClassName(feature), `@cbv/api/${scope}/${feature}/infrastructure`));
}
