import {
    formatFiles,
    readProjectConfiguration,
    type Tree,
    updateJson,
    type ProjectConfiguration,
    type TargetConfiguration,
    updateProjectConfiguration,
    joinPathFragments,
} from '@nx/devkit';
import { libraryGenerator as angularLibraryGenerator } from '@nx/angular/generators';
import { libraryGenerator as jsLibraryGenerator } from '@nx/js';
import type { FeatureGeneratorSchema, Layer } from './schema';
import { addLayerFolder, layersForSide, sidesOf, type SideType, type TsconfigBase } from './layers';
import { addFeatureConstraint } from './constraints';
import { validateOptions } from './validation';
import { addPageAndRoute } from './page';
import { addApiModule } from './module';

// The compiler options of the hand-made web library, libs/web/core/ui. Nx writes its own, which
// are looser and override the web overlay.
const WEB_COMPILER_OPTIONS = { importHelpers: true };
const WEB_ANGULAR_COMPILER_OPTIONS = {
    strictInjectionParameters: true,
    strictInputAccessModifiers: true,
    strictStandalone: true,
    strictTemplates: true,
    extendedDiagnostics: { defaultCategory: 'error' },
};

// The parts of a project tsconfig that the generator reads or writes. Nx types the JSON as any.
interface ProjectTsconfig {
    extends?: string;
    compilerOptions?: { module?: string; [option: string]: unknown };
    angularCompilerOptions?: Record<string, unknown>;
    references?: { path: string }[];
}

function getTsconfigOverlay(side: SideType): string {
    const depth = 4; // libs/<side>/<scope>/<feature> is 4 levels deep
    const prefix = '../'.repeat(depth);
    return `${prefix}tsconfig.${side}.json`;
}

function deleteGeneratedScaffold(tree: Tree, projectRoot: string): void {
    // Delete the default src/index.ts and src/lib/ that Nx generates
    const indexPath = joinPathFragments(projectRoot, 'src', 'index.ts');
    const libraryPath = joinPathFragments(projectRoot, 'src', 'lib');

    // Nx also adds an alias for src/index.ts; it would point at the deleted file
    updateJson<TsconfigBase>(tree, 'tsconfig.base.json', (json) => {
        const aliases = Object.entries(json.compilerOptions?.paths ?? {});
        const keptAliases = aliases.filter(([, targets]) => !targets.includes(`./${indexPath}`));
        json.compilerOptions = { ...json.compilerOptions, paths: Object.fromEntries(keptAliases) };
        return json;
    });

    if (tree.exists(indexPath)) {
        tree.delete(indexPath);
    }

    if (tree.exists(libraryPath)) {
        tree.delete(libraryPath);
    }
}

// Coverage counts every file of the source, so a file that no test imports counts as uncovered. Barrels have no
// logic, and specs and test helpers are not the code under test. Every layer folder must be covered in full.
const COVERAGE_THRESHOLD = 100;
const COVERAGE_INCLUDE = 'src/**/*.ts';
const COVERAGE_EXCLUDE = ['src/testing/**', 'src/*/index.ts', 'src/**/*.spec.ts'];

// The api and common libraries run their tests in Node.js, with explicit imports and spec files only. Coverage
// is switched on by the test target, so a plain vitest run during TDD is not held to the thresholds. Each layer
// folder gets its threshold from addLayerFolder. A library without code has no tests, and that is fine.
function alignNodeVitestConfig(tree: Tree, projectRoot: string): void {
    const vitestConfigPath = joinPathFragments(projectRoot, 'vitest.config.mts');
    const content = tree.read(vitestConfigPath, 'utf8') ?? '';
    const metrics = ['lines', 'branches', 'functions', 'statements'].map((metric) => `${metric}: ${String(COVERAGE_THRESHOLD)}`);
    const coverageSettings = [
        "provider: 'v8' as const,",
        `include: ['${COVERAGE_INCLUDE}'],`,
        "exclude: ['src/testing/**', 'src/*/index.ts', '**/*.spec.ts'],",
        'thresholds: {},',
    ];
    const aligned = content
        .replace("environment: 'jsdom'", "environment: 'node'")
        .replace('globals: true', 'globals: false')
        .replace(/include: \[[^\]]*\]/, "include: ['src/**/*.spec.ts'],\n        passWithNoTests: true")
        .replace("provider: 'v8' as const,", () => coverageSettings.join('\n            '))
        .replace('export default defineConfig(', () => `const layerThreshold = { ${metrics.join(', ')} };\n\nexport default defineConfig(`);
    tree.write(vitestConfigPath, aligned);
}

// Angular's unit-test builder needs a build target, and a library has none. The library gets a
// test-only one of its own. Pointing the builder at the app's build would work, but it would leak
// the app's styles and assets into the tests and tie every library to the app. `test-build` is not
// a real build and is not meant to be run alone.
//
// The builder reads the coverage globs from the workspace root, not from the project. Its thresholds cannot be
// set per folder, but every layer has the same one, so a single threshold over the whole source says the same.
function webTestTargets(projectName: string, projectRoot: string): Record<string, TargetConfiguration> {
    const fromWorkspaceRoot = (glob: string): string => joinPathFragments(projectRoot, glob);
    return {
        'test-build': {
            executor: '@angular/build:application',
            options: { tsConfig: joinPathFragments(projectRoot, 'tsconfig.spec.json') },
        },
        test: {
            executor: '@angular/build:unit-test',
            options: {
                watch: false,
                browsers: ['chromiumHeadless'],
                buildTarget: `${projectName}:test-build`,
                coverage: true,
                coverageInclude: [fromWorkspaceRoot(COVERAGE_INCLUDE)],
                coverageExclude: COVERAGE_EXCLUDE.map((glob) => fromWorkspaceRoot(glob)),
                coverageThresholds: {
                    statements: COVERAGE_THRESHOLD,
                    branches: COVERAGE_THRESHOLD,
                    functions: COVERAGE_THRESHOLD,
                    lines: COVERAGE_THRESHOLD,
                },
            },
        },
    };
}

// The api and common test targets come from the Vitest plugin; only coverage is switched on, as in apps/api.
const NODE_TEST_TARGET: TargetConfiguration = { options: { args: '--coverage' } };

function postProcessProject(tree: Tree, projectName: string, side: SideType): void {
    const project = readProjectConfiguration(tree, projectName);

    // Update tsconfig to extend the correct overlay
    const tsconfigPath = joinPathFragments(project.root, 'tsconfig.json');
    if (tree.exists(tsconfigPath)) {
        updateJson<ProjectTsconfig>(tree, tsconfigPath, (json) => {
            json.extends = getTsconfigOverlay(side);

            if (side === 'web') {
                json.compilerOptions = WEB_COMPILER_OPTIONS;
                json.angularCompilerOptions = WEB_ANGULAR_COMPILER_OPTIONS;
                // Nx lists only the lib config because it was told to set up no test runner. The lint
                // needs the spec config too, or it cannot find the specs (the app does the same).
                json.references = [{ path: './tsconfig.lib.json' }, { path: './tsconfig.spec.json' }];
            } else {
                // Nx writes module: commonjs; the api overlay inherits the base setting instead
                delete json.compilerOptions?.module;
                if (Object.keys(json.compilerOptions ?? {}).length === 0) {
                    delete json.compilerOptions;
                }
            }

            return json;
        });
    }

    // The tsconfig.lib.json of the hand-made libraries. Nx's own adds declaration and source options
    // that the typecheck rejects (inlineSources without sourceMap). Test helpers stay out of the build.
    tree.write(
        joinPathFragments(project.root, 'tsconfig.lib.json'),
        JSON.stringify({
            extends: './tsconfig.json',
            include: ['src/**/*.ts'],
            exclude: ['src/**/*.spec.ts', 'src/testing/**'],
        }),
    );

    if (side === 'web') {
        tree.write(
            joinPathFragments(project.root, 'tsconfig.spec.json'),
            JSON.stringify({ extends: './tsconfig.json', include: ['src/**/*.ts'] }),
        );
    }

    // Add typecheck target, and the browser test targets for web
    const updatedProject: ProjectConfiguration = {
        ...project,
        targets: {
            ...project.targets,
            typecheck: {},
            ...(side === 'web' ? webTestTargets(projectName, project.root) : { test: NODE_TEST_TARGET }),
        },
    };
    updateProjectConfiguration(tree, projectName, updatedProject);
}

// Root files that Nx's library generators edit or create as a side effect. A feature only
// adds files under its own libs/ folders and aliases in tsconfig.base.json; the root files are
// curated by hand, so they are put back as they were.
const ROOT_FILES = ['package.json', 'nx.json', '.gitignore', '.prettierignore', 'eslint.config.mjs', 'vitest.config.mts'];

async function keepingRootFiles(tree: Tree, runNxGenerator: () => Promise<unknown>): Promise<void> {
    const rootFilesBefore = new Map(ROOT_FILES.map((name) => [name, tree.read(name, 'utf8')]));

    await runNxGenerator();

    for (const [name, content] of rootFilesBefore) {
        if (content === null) {
            tree.delete(name);
        } else {
            tree.write(name, content);
        }
    }
}

export async function createFeatureLibrary(tree: Tree, scope: string, feature: string, side: SideType, layers: Layer[]): Promise<void> {
    const projectName = `${side}-${scope}-${feature}`;
    const directory = `libs/${side}/${scope}/${feature}`;
    const tags = [`side:${side}`, `scope:${scope}`, `feature:${scope}-${feature}`];
    const tagsString = tags.join(',');

    // Choose the right generator based on side
    if (side === 'web') {
        await keepingRootFiles(tree, () =>
            angularLibraryGenerator(tree, {
                name: projectName,
                directory,
                tags: tagsString,
                linter: 'none',
                // The tests run through Angular's unit-test builder; the targets are added in postProcessProject.
                // Nx does not export its UnitTestRunner enum, so the value is cast.
                unitTestRunner: 'none' as never,
                prefix: 'cbv',
                standalone: true,
                skipModule: true,
                skipFormat: true,
            }),
        );
    } else {
        // api or common
        await keepingRootFiles(tree, () =>
            jsLibraryGenerator(tree, {
                name: projectName,
                directory,
                tags: tagsString,
                linter: 'none',
                unitTestRunner: 'vitest',
                bundler: 'none',
                skipFormat: true,
            }),
        );

        alignNodeVitestConfig(tree, directory);
    }

    // Post-process the generated project
    postProcessProject(tree, projectName, side);

    // Delete the default scaffold
    deleteGeneratedScaffold(tree, directory);

    // Create layer folders and aliases
    for (const layer of layers) {
        addLayerFolder(tree, directory, side, scope, feature, layer);
    }
}

// The stub has no statements, so a fresh library meets the coverage threshold. It does not import zod
// yet, because an unused import fails noUnusedLocals.
function addContractStub(tree: Tree, scope: string, feature: string): void {
    tree.write(
        joinPathFragments('libs', 'common', scope, feature, 'src', 'infrastructure', `${feature}.contract.ts`),
        `// The Zod contract of the ${feature} feature, shared by its web and api libraries.\nexport {};\n`,
    );
}

export async function featureGenerator(tree: Tree, options: FeatureGeneratorSchema) {
    validateOptions(tree, options);

    // A web feature has presentation (the validation requires it), so it gets a page. This fails first when the app
    // has no routes to add to, before the slow library generators run.
    if (sidesOf(options).includes('web')) {
        addPageAndRoute(tree, options.scope, options.name);
    }

    for (const side of sidesOf(options)) {
        await createFeatureLibrary(tree, options.scope, options.name, side, layersForSide(side, options));
    }

    // An api feature has infrastructure (the validation requires it), so it gets a Nest module registered in AppModule
    if (sidesOf(options).includes('api')) {
        addApiModule(tree, options.scope, options.name);
    }

    // A feature on both sides shares its contract through a common library
    if (options.side === 'both') {
        await createFeatureLibrary(tree, options.scope, options.name, 'common', ['infrastructure']);
        addContractStub(tree, options.scope, options.name);
    }

    addFeatureConstraint(tree, options.scope, options.name);

    await formatFiles(tree);
}

export default featureGenerator;
