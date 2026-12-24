/** One icon, as its official SVG file defines it. */
export interface IconDefinition {
  /** The `d` of its only `<path>`. */
  path: string;
  /** The one of Material Symbols by default. */
  viewBox?: string;
}

/**
 * Each app declares the names it registers, so a name that does not exist does
 * not compile:
 *
 *   declare module '@mephisto-hub/design-system-ui' {
 *     interface IconRegistry {
 *       names: keyof typeof MY_ICONS;
 *     }
 *   }
 */
// eslint-disable-next-line @typescript-eslint/no-empty-interface, @typescript-eslint/no-empty-object-type -- the apps fill it in
export interface IconRegistry {}

export type IconName = IconRegistry extends { names: infer Name extends string }
  ? Name
  : string;
