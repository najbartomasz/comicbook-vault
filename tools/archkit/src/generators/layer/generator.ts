import { formatFiles, getProjects, joinPathFragments, type ProjectConfiguration, type Tree } from '@nx/devkit';
import { addLayerFolder } from '../feature/layers';
import type { LayerGeneratorSchema } from './schema';

interface FeatureLibrary {
    root: string;
    scope: string;
    name: string;
}

// The library of the feature on that side: the project tagged with both the feature and the side. The scope and
// the name come from its own tags, so the feature option needs no splitting at a hyphen.
function findFeatureLibrary(tree: Tree, { feature, side }: LayerGeneratorSchema): FeatureLibrary {
    const tags = [`feature:${feature}`, `side:${side}`];
    let project: ProjectConfiguration | undefined;
    for (const candidate of getProjects(tree).values()) {
        if (tags.every((tag) => candidate.tags?.includes(tag))) {
            project = candidate;
            break;
        }
    }
    const scope = project?.tags?.find((tag) => tag.startsWith('scope:'))?.slice('scope:'.length);
    if (project === undefined || scope === undefined) {
        throw new Error(`There is no feature "${feature}" on the ${side} side. Generate it with the feature generator first.`);
    }
    return { root: project.root, scope, name: feature.slice(scope.length + 1) };
}

export async function layerGenerator(tree: Tree, options: LayerGeneratorSchema): Promise<void> {
    const { feature, side, layer } = options;

    if (side === 'api' && layer === 'presentation') {
        throw new Error('Presentation layer cannot be on the api side.');
    }

    const library = findFeatureLibrary(tree, options);
    if (tree.exists(joinPathFragments(library.root, 'src', layer))) {
        throw new Error(`The ${side} library of feature "${feature}" already has a ${layer} layer.`);
    }

    addLayerFolder(tree, library.root, side, library.scope, library.name, layer);

    await formatFiles(tree);
}

export default layerGenerator;
