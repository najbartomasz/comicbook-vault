import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { App } from './app';

describe('App', () => {
    it('renders a main element', async () => {
        // Given
        await TestBed.configureTestingModule({ imports: [App] }).compileComponents();

        // When
        const fixture = TestBed.createComponent(App);
        await fixture.whenStable();

        // Then
        const page = fixture.nativeElement as HTMLElement;
        expect(page.querySelector('main')).not.toBeNull();
    });

    it('shows the app name in a toolbar', async () => {
        // Given
        await TestBed.configureTestingModule({ imports: [App] }).compileComponents();

        // When
        const fixture = TestBed.createComponent(App);
        await fixture.whenStable();

        // Then
        const page = fixture.nativeElement as HTMLElement;
        expect(page.querySelector('mat-toolbar')?.textContent).toContain('comicbook-vault');
    });
});
