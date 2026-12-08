import { joinPathFragments, type Tree, updateJson } from '@nx/devkit';
import type { Layer } from './schema';

export type SideType = 'web' | 'api' | 'common';

export function addLayerFolder(tree: Tree, projectRoot: string, side: SideType, scope: string, feature: string, layer: Layer): void {
    const layerPath = joinPathFragments(projectRoot, 'src', layer);
    const indexPath = joinPathFragments(layerPath, 'index.ts');

    // Create the layer folder with an empty export barrel
    tree.write(indexPath, 'export {};\n');

    // Add the alias to tsconfig.base.json
    interface TsconfigBase {
        compilerOptions?: { paths?: Record<string, string[]> };
    }
    const alias = `@cbv/${side}/${scope}/${feature}/${layer}`;
    updateJson<TsconfigBase>(tree, 'tsconfig.base.json', (json) => {
        json.compilerOptions ??= {};
        json.compilerOptions.paths ??= {};
        json.compilerOptions.paths[alias] = [`./${indexPath}`];
        return json;
    });
}
