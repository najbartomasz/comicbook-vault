import { describe, expect, it } from 'vitest';
import { withRoute } from './page';

describe('withRoute', () => {
    it('adds the first route to an empty array', () => {
        // Given
        const source = 'export const appRoutes: Routes = [];\n';

        // When
        const changed = withRoute(source, "{ path: 'a' }");

        // Then
        expect(changed).toBe("export const appRoutes: Routes = [{ path: 'a' }];\n");
    });
});
