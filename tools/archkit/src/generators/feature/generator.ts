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

// The api and common libraries run their tests in Node.js, with explicit imports and spec files only
function alignNodeVitestConfig(tree: Tree, projectRoot: string): void {
    const vitestConfigPath = joinPathFragments(projectRoot, 'vitest.config.mts');
    const content = tree.read(vitestConfigPath, 'utf8') ?? '';
    const aligned = content
        .replace("environment: 'jsdom'", "environment: 'node'")
        .replace('globals: true', 'globals: false')
        .replace(/include: \[[^\]]*\]/, "include: ['src/**/*.spec.ts']");
    tree.write(vitestConfigPath, aligned);
}

// Angular's unit-test builder needs a build target, and a library has none. The library gets a
// test-only one of its own. Pointing the builder at the app's build would work, but it would leak
// the app's styles and assets into the tests and tie every library to the app. `test-build` is not
// a real build and is not meant to be run alone.
function webTestTargets(projectName: string, projectRoot: string): Record<string, TargetConfiguration> {
    return {
        'test-build': {
            executor: '@angular/build:application',
            options: { tsConfig: joinPathFragments(projectRoot, 'tsconfig.spec.json') },
        },
        test: {
            executor: '@angular/build:unit-test',
            options: { watch: false, browsers: ['chromiumHeadless'], buildTarget: `${projectName}:test-build` },
        },
    };
}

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
    // that the typecheck rejects (inlineSources without sourceMap).
    tree.write(
        joinPathFragments(project.root, 'tsconfig.lib.json'),
        JSON.stringify({ extends: './tsconfig.json', include: ['src/**/*.ts'], exclude: ['src/**/*.spec.ts'] }),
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
            ...(side === 'web' && webTestTargets(projectName, project.root)),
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

    for (const side of sidesOf(options)) {
        await createFeatureLibrary(tree, options.scope, options.name, side, layersForSide(side, options));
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
