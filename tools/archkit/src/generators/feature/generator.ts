import { formatFiles, getProjects, type Tree } from '@nx/devkit';
import type { FeatureGeneratorSchema, Layer, Side } from './schema';

const KEBAB_CASE_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

function validateKebabCaseName(value: string): void {
    if (!KEBAB_CASE_PATTERN.test(value)) {
        throw new Error(`"${value}" must be in kebab-case (lowercase letters, numbers, and hyphens only, starting with a letter).`);
    }
}

function validateNoDuplicate(tree: Tree, scope: string, name: string): void {
    const featureTag = `feature:${scope}-${name}`;
    const projects = getProjects(tree);

    for (const [projectName, projectConfig] of projects) {
        if (projectConfig.tags?.includes(featureTag)) {
            throw new Error(
                `A feature with tag "${featureTag}" already exists in project "${projectName}". Choose a different name or scope.`,
            );
        }
    }
}

function validateWebLayers(allLayers: Layer[]): void {
    if (!allLayers.includes('application') || !allLayers.includes('presentation')) {
        throw new Error(
            'A web feature must include both "application" and "presentation" layers. ' +
                'Pages and smart components live in presentation; use cases live in application.',
        );
    }
}

function validateApiLayers(layersForApi: Layer[]): void {
    if (!layersForApi.includes('application') || !layersForApi.includes('infrastructure')) {
        throw new Error(
            'An api feature must include both "application" and "infrastructure" layers. ' +
                'Use cases live in application; controllers and repositories live in infrastructure.',
        );
    }
}

function validatePresentationNotOnApi(options: FeatureGeneratorSchema): void {
    if (options.side === 'api' && options.layers.includes('presentation')) {
        throw new Error('Presentation layer cannot be on the api side. With side=both, presentation automatically goes to web only.');
    }
}

export function validateOptions(tree: Tree, options: FeatureGeneratorSchema): void {
    validateKebabCaseName(options.scope);
    validateKebabCaseName(options.name);
    validateNoDuplicate(tree, options.scope, options.name);
    validatePresentationNotOnApi(options);

    const sides: Side[] = options.side === 'both' ? ['web', 'api'] : [options.side];
    const apiLayers: Layer[] =
        options.side === 'both' ? options.layers.filter((layer): layer is Layer => layer !== 'presentation') : options.layers;

    for (const side of sides) {
        const layersForSide = side === 'api' ? apiLayers : options.layers;

        if (side === 'web') {
            validateWebLayers(layersForSide);
        } else if (side === 'api') {
            validateApiLayers(layersForSide);
        }
    }
}

export async function featureGenerator(tree: Tree, options: FeatureGeneratorSchema) {
    validateOptions(tree, options);
    await formatFiles(tree);
}

export default featureGenerator;
