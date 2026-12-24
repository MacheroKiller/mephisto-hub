import { FocusKeyManager, FocusableOption } from '@angular/cdk/a11y';
import {
  DestroyRef,
  ElementRef,
  Injector,
  Signal,
  computed,
  inject,
  signal,
} from '@angular/core';
import { shouldIgnoreShortcut, hasOwnEnterAction } from '../../core/utils/keyboard-shortcuts.util';

export interface SelectionNavOptions {
  /** The options, in order: links or buttons. */
  items: Signal<readonly ElementRef<HTMLElement>[]>;
  /** Option selected at the start. */
  initial?: number;
  /** Whether the keys belong to this list right now (e.g. it is on screen). */
  enabled: () => boolean;
  /** Home and End jump to the first and last option. */
  homeAndEnd?: boolean;
  /**
   * Whether keyboard focus skips the browser's scroll-into-view (default
   * true: the list is laid out to stay on screen).
   */
  preventScroll?: () => boolean;
  /** Runs after an option takes focus from the keyboard, e.g. to scroll a list. */
  reveal?: (element: HTMLElement, index: number) => void;
}

const KEYS = new Set(['ArrowUp', 'ArrowDown']);
const HOME_AND_END = new Set(['Home', 'End']);

/**
 * Game-style selection list (Home's menu, Arsenal, Contact). ↑ ↓ move the
 * selection wherever focus is (except in text fields or with modifiers),
 * wrapping around, and Enter opens the selected option unless focus is on
 * another control. Built on the CDK's FocusKeyManager.
 *
 * Create it in an injection context and send it the document's keydown.
 */
export class SelectionNav {
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  private readonly selected = signal(0);
  /** Index of the selected option. */
  readonly active = this.selected.asReadonly();

  private readonly keys: FocusKeyManager<FocusableOption>;

  constructor(private readonly options: SelectionNavOptions) {
    this.selected.set(options.initial ?? 0);

    const focusables = computed(() =>
      options.items().map(
        (ref, index): FocusableOption => ({
          focus: () => {
            const preventScroll = options.preventScroll?.() ?? true;
            ref.nativeElement.focus({ preventScroll });
            options.reveal?.(ref.nativeElement, index);
          },
        }),
      ),
    );
    this.keys = new FocusKeyManager<FocusableOption>(
      focusables,
      this.injector,
    )
      .withWrap()
      .withHomeAndEnd(!!options.homeAndEnd);
    const changes = this.keys.change.subscribe((index) =>
      this.selected.set(index),
    );

    this.destroyRef.onDestroy(() => {
      changes.unsubscribe();
      this.keys.destroy();
    });
  }

  /** Selection by pointer or Tab: no focus or scrolling of its own. */
  select(index: number): void {
    this.selected.set(index);
  }

  onKeydown(event: KeyboardEvent): void {
    if (shouldIgnoreShortcut(event) || !this.options.enabled()) return;
    const items = this.options.items();
    if (!items.length) return;

    if (event.key === 'Enter') {
      // Enter on another button or link (or on the option itself) keeps its
      // native behaviour.
      if (hasOwnEnterAction(event.target)) return;
      event.preventDefault();
      items[this.selected()]?.nativeElement.click();
      return;
    }

    const handled =
      KEYS.has(event.key) ||
      (this.options.homeAndEnd && HOME_AND_END.has(event.key));
    if (!handled) return;
    this.keys.updateActiveItem(this.selected());
    this.keys.onKeydown(event);
  }
}
