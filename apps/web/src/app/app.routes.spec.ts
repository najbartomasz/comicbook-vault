import { describe, expect, it } from 'vitest';
import { appRoutes } from './app.routes';
import HomePage from './pages/home.page';

describe('appRoutes', () => {
    it('loads the home page on the empty path', async () => {
        // Given
        const homeRoute = appRoutes.find((route) => route.path === '');

        // When
        const loaded: unknown = await homeRoute?.loadComponent?.();

        // Then
        expect(loaded).toHaveProperty('default', HomePage);
    });
});
