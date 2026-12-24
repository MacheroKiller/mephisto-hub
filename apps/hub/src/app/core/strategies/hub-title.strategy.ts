import { Service, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

export const HOME_TITLE = 'Mephisto Hub — Amin Esteban Barbosa Vargas';

/**
 * Each route defines its `title`; this appends the site name. Not provided
 * on its own: app.config registers it as the router's TitleStrategy.
 */
@Service({ autoProvided: false })
export class HubTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const pageTitle = this.buildTitle(snapshot);
    this.title.setTitle(pageTitle ? `${pageTitle} · Mephisto Hub` : HOME_TITLE);
  }
}
