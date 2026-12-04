export type Side = 'both' | 'web' | 'api';
export type Layer = 'domain' | 'application' | 'infrastructure' | 'presentation';

export interface FeatureGeneratorSchema {
    scope: string;
    name: string;
    side: Side;
    layers: Layer[];
}
