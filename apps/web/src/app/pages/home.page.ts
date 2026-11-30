import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
    template: '<h1>Welcome to comicbook-vault</h1>',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class HomePage {}
