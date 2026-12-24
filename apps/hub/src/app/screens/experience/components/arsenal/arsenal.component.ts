import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProjectsService } from '../../../../core/services/projects.service';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { SelectionNav } from '../../../../shared/utils/selection-nav.util';
import { TagComponent } from '../../../../shared/components/tag/tag.component';
import { ARSENAL, ARSENAL_TIERS } from '../../../../shared/data/arsenal.data';

const isDesktop = () => matchMedia('(min-width: 1024px)').matches;

/** Height of the fade at a scrolled edge; must match $edge-fade in arsenal.component.scss. */
const EDGE_FADE_PX = 32;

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
  imports: [NgTemplateOutlet, RouterLink, IconComponent, TagComponent],
  templateUrl: './arsenal.component.html',
  styleUrl: './arsenal.component.scss',
  host: { '(document:keydown)': 'nav.onKeydown($event)' },
})
export class ArsenalComponent {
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

  /** The list has rows hidden above / below (desktop, where it scrolls). */
  protected readonly moreAbove = signal(false);
  protected readonly moreBelow = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const observer = new ResizeObserver(() => this.updateEdges());
      observer.observe(this.list().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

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

  protected updateEdges(): void {
    const list = this.list().nativeElement;
    const bottom = list.scrollHeight - list.clientHeight - list.scrollTop;
    this.moreAbove.set(list.scrollTop > 1);
    this.moreBelow.set(bottom > 1);
  }

  /**
   * Scrolls the list just enough to show the row (and its tier heading)
   * clear of the edge fade.
   */
  private revealRow(index: number, row: HTMLElement): void {
    const list = this.list().nativeElement;
    const firstOfTier = index === 0 || ROWS[index - 1].tier !== ROWS[index].tier;
    const target = firstOfTier ? (row.closest('.arsenal__group') as HTMLElement) : row;
    const view = list.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    const top = view.top + EDGE_FADE_PX;
    const bottom = view.bottom - EDGE_FADE_PX;
    if (box.top < top) list.scrollTop -= top - box.top;
    else if (box.bottom > bottom) list.scrollTop += box.bottom - bottom;
  }

  // On mobile the list can be scrolled out of view: arrows then scroll the
  // page as usual instead of changing a row nobody can see.
  private isListOnScreen(): boolean {
    const box = this.list().nativeElement.getBoundingClientRect();
    return box.bottom > 0 && box.top < window.innerHeight;
  }
}
