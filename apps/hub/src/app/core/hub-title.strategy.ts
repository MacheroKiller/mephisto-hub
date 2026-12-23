import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

export const HOME_TITLE = 'Mephisto Hub — Amin Esteban Barbosa Vargas';

/** Each route defines its `title`; this appends the site name. */
@Injectable({ providedIn: 'root' })
export class HubTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const pageTitle = this.buildTitle(snapshot);
    this.title.setTitle(pageTitle ? `${pageTitle} · Mephisto Hub` : HOME_TITLE);
  }
}
