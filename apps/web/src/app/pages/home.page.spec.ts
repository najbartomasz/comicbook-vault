import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import HomePage from './home.page';

describe('HomePage', () => {
    it('welcomes the visitor', async () => {
        // Given
        await TestBed.configureTestingModule({ imports: [HomePage] }).compileComponents();

        // When
        const fixture = TestBed.createComponent(HomePage);
        await fixture.whenStable();

        // Then
        const page = fixture.nativeElement as HTMLElement;
        expect(page.querySelector('h1')?.textContent).toBe('Welcome to comicbook-vault');
    });
});
