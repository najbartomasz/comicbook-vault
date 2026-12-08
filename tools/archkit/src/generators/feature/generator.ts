/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-argument, @typescript-eslint/restrict-template-expressions */
// The above rules are disabled because Nx's Tree API uses `any` types extensively
import {
    formatFiles,
    getProjects,
    type Tree,
    updateJson,
    type ProjectConfiguration,
    updateProjectConfiguration,
    joinPathFragments,
} from '@nx/devkit';
import { libraryGenerator as angularLibraryGenerator } from '@nx/angular/generators';
import { libraryGenerator as jsLibraryGenerator } from '@nx/js';
import type { FeatureGeneratorSchema, Layer } from './schema';
import { addLayerFolder, type SideType } from './layers';
import { validateOptions } from './validation';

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
    updateJson(tree, 'tsconfig.base.json', (json) => {
        const aliases = Object.entries<string[]>(json.compilerOptions?.paths ?? {});
        const keptAliases = aliases.filter(([, targets]) => !targets.includes(`./${indexPath}`));
        json.compilerOptions = { ...json.compilerOptions, paths: Object.fromEntries(keptAliases) };
        return json;
    });

    if (tree.exists(indexPath)) {
        tree.delete(indexPath);
    }

    if (!tree.exists(libraryPath)) {
        return;
    }

    for (const child of tree.children(libraryPath)) {
        tree.delete(joinPathFragments(libraryPath, child));
    }
    tree.delete(libraryPath);
}

function alignApiVitestConfig(tree: Tree, projectRoot: string): void {
    const vitestConfigPath = joinPathFragments(projectRoot, 'vitest.config.mts');
    const content = tree.read(vitestConfigPath, 'utf8') ?? '';
    const aligned = content
        .replace("environment: 'jsdom'", "environment: 'node'")
        .replace('globals: true', 'globals: false')
        .replace(/include: \[[^\]]*\]/, "include: ['src/**/*.spec.ts']");
    tree.write(vitestConfigPath, aligned);
}

function postProcessProject(tree: Tree, projectName: string, side: SideType): void {
    const project = getProjects(tree).get(projectName);
    if (!project) {
        return;
    }

    // Update tsconfig to extend the correct overlay
    const tsconfigPath = joinPathFragments(project.root, 'tsconfig.json');
    if (tree.exists(tsconfigPath)) {
        updateJson(tree, tsconfigPath, (json) => {
            json.extends = getTsconfigOverlay(side);

            // Nx writes skipLibCheck into web tsconfigs; web libs must not set it
            if (side === 'web' && json.compilerOptions?.skipLibCheck !== undefined) {
                delete json.compilerOptions.skipLibCheck;
            }

            return json;
        });
    }

    // Add typecheck target
    const updatedProject: ProjectConfiguration = {
        ...project,
        targets: {
            ...project.targets,
            typecheck: {},
        },
    };
    updateProjectConfiguration(tree, projectName, updatedProject);

    // Delete eslint.config.mjs if it exists (we use --linter=none, but check anyway)
    const eslintConfigPath = joinPathFragments(project.root, 'eslint.config.mjs');
    if (tree.exists(eslintConfigPath)) {
        tree.delete(eslintConfigPath);
    }
}

export async function createFeatureLibrary(tree: Tree, scope: string, feature: string, side: SideType, layers: Layer[]): Promise<void> {
    const projectName = `${side}-${scope}-${feature}`;
    const directory = `libs/${side}/${scope}/${feature}`;
    const tags = [`side:${side}`, `scope:${scope}`, `feature:${scope}-${feature}`];
    const tagsString = tags.join(',');

    // Choose the right generator based on side
    if (side === 'web') {
        await angularLibraryGenerator(tree, {
            name: projectName,
            directory,
            tags: tagsString,
            linter: 'none',
            unitTestRunner: 'vitest-analog' as never,
            standalone: true,
            skipModule: true,
        });
    } else {
        // api or common
        await jsLibraryGenerator(tree, {
            name: projectName,
            directory,
            tags: tagsString,
            linter: 'none',
            unitTestRunner: 'vitest',
            bundler: 'none',
        });

        if (side === 'api') {
            alignApiVitestConfig(tree, directory);
        }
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

// Root files that Nx's library generators edit or create as a side effect. A feature only
// adds files under its own libs/ folders and aliases in tsconfig.base.json; the root files are
// curated by hand, so they are put back as they were.
const ROOT_FILES = ['package.json', 'nx.json', '.gitignore', '.prettierignore', 'eslint.config.mjs', 'vitest.config.mts'];

function readRootFiles(tree: Tree): Map<string, string | null> {
    return new Map(ROOT_FILES.map((name) => [name, tree.read(name, 'utf8')]));
}

function restoreRootFiles(tree: Tree, rootFiles: Map<string, string | null>): void {
    for (const [name, content] of rootFiles) {
        if (content === null) {
            tree.delete(name);
        } else {
            tree.write(name, content);
        }
    }
}

export async function featureGenerator(tree: Tree, options: FeatureGeneratorSchema) {
    validateOptions(tree, options);
    const rootFilesBefore = readRootFiles(tree);

    // Determine which sides to create
    const sides: ('web' | 'api')[] = options.side === 'both' ? ['web', 'api'] : [options.side];

    // Create a library for each side
    for (const side of sides) {
        // For side=both, api gets layers minus presentation
        const layersForSide =
            side === 'api' && options.side === 'both'
                ? options.layers.filter((layer): layer is Layer => layer !== 'presentation')
                : options.layers;

        await createFeatureLibrary(tree, options.scope, options.name, side, layersForSide);
    }

    restoreRootFiles(tree, rootFilesBefore);
    await formatFiles(tree);
}

export default featureGenerator;
