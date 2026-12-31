import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { describe, expect, it } from 'vitest';
import { addLayerFolder } from './layers';

describe('addLayerFolder', () => {
    it('refuses an api library whose Vitest config has no thresholds object', () => {
        // Given a library without a Vitest config
        const tree = createTreeWithEmptyWorkspace();

        // When, Then
        expect(() => {
            addLayerFolder(tree, 'libs/api/collection/a', 'api', 'collection', 'a', 'domain');
        }).toThrow('libs/api/collection/a/vitest.config.mts has no thresholds object to add the domain layer to');
    });
});
