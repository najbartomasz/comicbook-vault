import { joinPathFragments, type Tree, updateJson } from '@nx/devkit';
import type { FeatureGeneratorSchema, Layer } from './schema';

// The sides a feature can be on, and the side of a library; common holds the contract of a feature on both
export type FeatureSide = 'web' | 'api';
export type SideType = FeatureSide | 'common';

// The part of tsconfig.base.json that the generator reads or writes: the aliases
export interface TsconfigBase {
    compilerOptions?: { paths?: Record<string, string[]> };
}

export function sidesOf(options: FeatureGeneratorSchema): FeatureSide[] {
    return options.side === 'both' ? ['web', 'api'] : [options.side];
}

// With side=both the layer set applies per side: presentation goes to web only
export function layersForSide(side: FeatureSide, options: FeatureGeneratorSchema): Layer[] {
    return side === 'api' && options.side === 'both' ? options.layers.filter((layer) => layer !== 'presentation') : options.layers;
}

export function addLayerFolder(tree: Tree, projectRoot: string, side: SideType, scope: string, feature: string, layer: Layer): void {
    const layerPath = joinPathFragments(projectRoot, 'src', layer);
    const indexPath = joinPathFragments(layerPath, 'index.ts');

    // Create the layer folder with an empty export barrel
    tree.write(indexPath, 'export {};\n');

    // Add the alias to tsconfig.base.json
    const alias = `@cbv/${side}/${scope}/${feature}/${layer}`;
    updateJson<TsconfigBase>(tree, 'tsconfig.base.json', (json) => {
        json.compilerOptions ??= {};
        json.compilerOptions.paths ??= {};
        json.compilerOptions.paths[alias] = [`./${indexPath}`];
        return json;
    });
}
