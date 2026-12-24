# Design system

`ds` is the style base any app in the monorepo can share: spacing, breakpoints,
resets and layout. It has no colours, no fonts and no brand; those belong to
each app. It lives in `tokens/src/lib/`:

| File                 | Contains                                     | Who loads it        |
| -------------------- | -------------------------------------------- | ------------------- |
| `ds/`                | Mixins and the spacing steps. Outputs no CSS | Any component       |
| `_ds-tokens.scss`    | `--ds-space-*` variables                     | `styles.scss`, once |
| `_ds-utilities.scss` | `.ds-*` classes                              | `styles.scss`, once |

## Adopting it in an app

1. In the app's `project.json`, make the base importable by name:

   ```json
   "stylePreprocessorOptions": {
     "includePaths": ["libs/design-system/tokens/src/lib"]
   }
   ```

2. In its `styles.scss`, load the tokens and utilities before the app's own
   styles, so the app can override them:

   ```scss
   @use 'ds-tokens';
   @use 'ds-utilities';
   @use './styles/theme';
   ```

3. In a component, import only the mixins. Loading the other two there would
   duplicate their CSS:

   ```scss
   @use 'ds' as *;

   .user-card {
     padding: var(--ds-space-3) var(--ds-space-5);

     @include phone {
       padding: var(--ds-space-3);
     }
   }
   ```

4. Use the utilities in the HTML when a value is the same at every width and
   state, but not on a component's host: they tie with `:host` in specificity.

   ```html
   <ul class="user-card__tags ds-row ds-wrap ds-gap-2">
     …
   </ul>
   ```

## What there is

- **Spacing:** the number is the multiplier of a 4px base: `--ds-space-5` is
  20px, `--ds-space-1-5` is 6px. The steps are in `ds/_spacing.scss`.
- **Breakpoints:** `phone` (≤ 720px), `compact` (≤ 1023px), `desktop`
  (≥ 1024px), `wide` (≥ 1280px) and `reduced-motion`.
- **Mixins:** `list-reset`, `button-reset`, `visually-hidden` and
  `text($family, $size, $tracking)`.
- **Utilities:** `.ds-row`, `.ds-column`, `.ds-wrap`, `.ds-align-center`,
  `.ds-gap-*`, `.ds-p-*` and `.ds-visually-hidden`.

## Icons

`app-icon`, in `libs/design-system/ui`, draws inline SVGs that travel in the
bundle: no icon font, no request and no flicker. It has no icons of its own.

1. Each app lists the ones it uses, copied as they are from the official
   [Material Symbols](https://github.com/google/material-design-icons) SVGs,
   and declares their names so a typo does not compile:

   ```ts
   export const MY_ICONS = {
     'arrow-back': { path: 'm313-440 224 224…' },
     github: { path: 'M12 .297c…', viewBox: '0 0 24 24' },
   } as const satisfies Record<string, IconDefinition>;

   declare module '@mephisto-hub/design-system-ui' {
     interface IconRegistry {
       names: keyof typeof MY_ICONS;
     }
   }
   ```

2. It registers them once, in `app.config.ts`: `provideIcons(MY_ICONS)`.
3. In a template: `<app-icon name="arrow-back" [size]="18" />`. The icon is
   decorative: the accessible name goes on its button or link.

## Adapting it

- Override `--ds-*` in the app's `:root`; never copy the files.
- Change `--ds-space-base` only in `:root`. On an inner element it does
  nothing: every `--ds-space-*` was already computed in `:root`.
- The breakpoints are the same for every app, because `@media` cannot read
  custom properties.
- A spacing variable that TypeScript reads as a number must stay in `px`:
  `getPropertyValue()` returns a `calc()` as text.
- Add to the base only what an app with a completely different design would use
  unchanged. Everything else goes in `apps/<app>/src/styles/`.
