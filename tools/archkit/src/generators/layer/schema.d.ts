import type { FeatureSide } from '../feature/layers';
import type { Layer } from '../feature/schema';

export interface LayerGeneratorSchema {
    feature: string;
    side: FeatureSide;
    layer: Layer;
}
