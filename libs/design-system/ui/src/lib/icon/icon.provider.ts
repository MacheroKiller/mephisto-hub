import { InjectionToken, Provider } from '@angular/core';
import { IconDefinition } from './icon.model';

export const ICONS = new InjectionToken<Record<string, IconDefinition>>(
  'ICONS',
);

/** Registers the icons of an app. Goes once, in its app.config.ts. */
export function provideIcons(icons: Record<string, IconDefinition>): Provider {
  return { provide: ICONS, useValue: icons };
}
