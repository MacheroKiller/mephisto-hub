import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppHeader } from './components/app-header/app-header';

@Component({
  selector: 'app-authenticated-layout',
  imports: [AppHeader, RouterOutlet],
  template: `<app-header class="layout__header" />
    <main class="layout__main"><router-outlet /></main>`,
  styleUrl: './authenticated-layout.scss',
  host: { class: 'layout' },
})
export class AuthenticatedLayout {}
