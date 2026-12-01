import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatToolbar } from '@angular/material/toolbar';
import { RouterOutlet } from '@angular/router';

@Component({
    selector: 'cbv-root',
    imports: [MatToolbar, RouterOutlet],
    template: `
        <mat-toolbar>comicbook-vault</mat-toolbar>
        <main><router-outlet /></main>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
