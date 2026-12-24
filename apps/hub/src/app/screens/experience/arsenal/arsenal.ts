import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { isForeignShortcut } from '../../../core/keyboard';
import { ProjectsService } from '../../../core/projects.service';
import { Icon } from '../../../shared/icon/icon';
import { ARSENAL, ARSENAL_TIERS } from './arsenal.data';

/** Rows in display order (grouped by tier). */
const ROWS = ARSENAL_TIERS.flatMap(({ tier }) =>
  ARSENAL.filter((item) => item.tier === tier),
);

/**
 * ARSENAL tab. ↑ ↓ move the selected row wherever focus is (except in text
 * fields or with modifier keys); the detail shows what the technology is
 * used for and where. Only projects the API returns link to Registry.
 */
@Component({
  selector: 'app-arsenal',
  imports: [NgTemplateOutlet, RouterLink, Icon],
  templateUrl: './arsenal.html',
  styleUrl: './arsenal.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onDocumentKeydown($event)' },
})
export class Arsenal {
  private readonly projects = inject(ProjectsService);

  protected readonly selected = signal(0);

  protected readonly groups = ARSENAL_TIERS.map(({ tier, label }) => ({
    tier,
    label,
    rows: ROWS.map((item, index) => ({ item, index })).filter(
      ({ item }) => item.tier === tier,
    ),
  }));

  protected readonly detail = computed(() => {
    const item = ROWS[this.selected()];
    return {
      ...item,
      places: item.usedIn.map((name) => ({
        name,
        registryId: this.projects.registryId(name),
      })),
    };
  });

  private readonly list = viewChild.required<ElementRef<HTMLElement>>('arsenalList');
  private readonly rowButtons = viewChildren<ElementRef<HTMLElement>>('rowButton');

  protected selectRow(index: number): void {
    this.selected.set(index);
  }

  protected onDocumentKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    if (isForeignShortcut(event) || !this.isListOnScreen()) return;

    event.preventDefault();
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const next = (this.selected() + step + ROWS.length) % ROWS.length;
    this.selected.set(next);

    const row = this.rowButtons()[next]?.nativeElement;
    if (!row) return;
    // Desktop: the list scrolls on its own; nothing else may move. Phones:
    // the page scrolls to the row as usual.
    const desktop = matchMedia('(min-width: 1024px)').matches;
    row.focus({ preventScroll: desktop });
    if (desktop) this.revealRow(next, row);
  }

  /** Scrolls the list just enough to show the row (and its tier heading). */
  private revealRow(index: number, row: HTMLElement): void {
    const list = this.list().nativeElement;
    const firstOfTier = index === 0 || ROWS[index - 1].tier !== ROWS[index].tier;
    const target = firstOfTier ? (row.closest('.arsenal__group') as HTMLElement) : row;
    const view = list.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    if (box.top < view.top) list.scrollTop -= view.top - box.top;
    else if (box.bottom > view.bottom) list.scrollTop += box.bottom - view.bottom;
  }

  // On mobile the list can be scrolled out of view: arrows then scroll the
  // page as usual instead of changing a row nobody can see.
  private isListOnScreen(): boolean {
    const box = this.list().nativeElement.getBoundingClientRect();
    return box.bottom > 0 && box.top < window.innerHeight;
  }
}
