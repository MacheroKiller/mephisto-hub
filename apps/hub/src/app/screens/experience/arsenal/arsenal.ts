import {
  Component,
  ElementRef,
  computed,
  inject,
  viewChild,
  viewChildren,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProjectsService } from '../../../core/services/projects.service';
import { Icon } from '../../../shared/icon/icon';
import { SelectionNav } from '../../../shared/selection-nav/selection-nav';
import { Tag } from '../../../shared/tag/tag';
import { ARSENAL, ARSENAL_TIERS } from './arsenal.data';

const isDesktop = () => matchMedia('(min-width: 1024px)').matches;

/** Rows in display order (grouped by tier). */
const ROWS = ARSENAL_TIERS.flatMap(({ tier }) =>
  ARSENAL.filter((item) => item.tier === tier),
);

/**
 * ARSENAL tab. ↑ ↓ move the selected row (SelectionNav); the detail shows
 * what the technology is used for and where. Only projects the API returns link to Registry.
 */
@Component({
  selector: 'app-arsenal',
  imports: [NgTemplateOutlet, RouterLink, Icon, Tag],
  templateUrl: './arsenal.html',
  styleUrl: './arsenal.scss',
  host: { '(document:keydown)': 'nav.onKeydown($event)' },
})
export class Arsenal {
  private readonly projects = inject(ProjectsService);

  protected readonly groups = ARSENAL_TIERS.map(({ tier, label }) => ({
    tier,
    label,
    rows: ROWS.map((item, index) => ({ item, index })).filter(
      ({ item }) => item.tier === tier,
    ),
  }));

  private readonly list = viewChild.required<ElementRef<HTMLElement>>('arsenalList');
  private readonly rowButtons = viewChildren<ElementRef<HTMLElement>>('rowButton');

  protected readonly nav = new SelectionNav({
    items: this.rowButtons,
    enabled: () => this.isListOnScreen(),
    // Desktop: the list scrolls on its own and nothing else may move.
    // Phones: the page scrolls to the row as usual.
    preventScroll: () => isDesktop(),
    reveal: (row, index) => {
      if (isDesktop()) this.revealRow(index, row);
    },
  });
  protected readonly selected = this.nav.active;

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
