import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { describe, expect, it } from 'vitest';
import { addApiModule, withModule } from './module';

const alias = '@cbv/api/collection/a/infrastructure';

describe('withModule', () => {
    it.each([
        ['there is no AppModule class', 'export class OtherModule {}'],
        ['AppModule has no decorator', 'export class AppModule {}'],
        ['imports is not an array literal', '@Module({ imports: sharedModules })\nexport class AppModule {}'],
    ])('refuses when %s', (_description, source) => {
        // When, Then
        expect(() => withModule(source, 'CollectionAModule', alias)).toThrow('has no AppModule class with an "imports" array literal');
    });

    it('adds the first import and the first element of imports', () => {
        // Given an AppModule that imports nothing
        const source = '@Module({ imports: [] })\nexport class AppModule {}\n';

        // When
        const changed = withModule(source, 'CollectionAModule', alias);

        // Then
        expect(changed).toBe(
            `import { CollectionAModule } from '${alias}';\n@Module({ imports: [CollectionAModule] })\nexport class AppModule {}\n`,
        );
    });
});

describe('addApiModule', () => {
    it('refuses a workspace without an AppModule file', () => {
        // Given
        const tree = createTreeWithEmptyWorkspace();

        // When, Then
        expect(() => {
            addApiModule(tree, 'collection', 'a');
        }).toThrow('does not exist; the generator registers the api module');
    });
});
