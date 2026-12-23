import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

export const HOME_TITLE = 'Mephisto Hub — Amin Esteban Barbosa Vargas';

/** Cada ruta define su `title`; aquí se le añade el nombre del sitio. */
@Injectable({ providedIn: 'root' })
export class HubTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const pageTitle = this.buildTitle(snapshot);
    this.title.setTitle(pageTitle ? `${pageTitle} · Mephisto Hub` : HOME_TITLE);
  }
}
