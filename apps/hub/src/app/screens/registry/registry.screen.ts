import {
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  linkedSignal,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { HINT } from '../../core/constants/key-hints.constant';
import { HudLegendService } from '../../core/services/hud-legend/hud-legend.service';
import { shouldIgnoreShortcut } from '../../core/utils/keyboard-shortcuts.util';
import { onScrollEnd } from '../../core/utils/on-scroll-end.util';
import { prefersReducedMotion } from '../../core/utils/prefers-reduced-motion.util';
import { ProjectsService } from '../../core/services/projects/projects.service';
import { SCREENS } from '../../core/config/screens.config';
import { Icon } from '@mephisto-hub/design-system-ui';
import { ScreenHeader } from '../../shared/components/screen-header/screen-header';
import { ScrollHint } from '../../shared/components/scroll-hint/scroll-hint';
import { ProjectCard } from './components/project-card/project-card';
import { ProjectCardData } from './project-card.model';
import { SKELETON_CARD } from './skeleton-card.constant';
import { toProjectCard } from './to-project-card.util';

/** scrollLeft that puts `slide` in the middle of `track`. */
function centredLeft(track: HTMLElement, slide: HTMLElement): number {
  const trackBox = track.getBoundingClientRect();
  const slideBox = slide.getBoundingClientRect();
  return (
    track.scrollLeft +
    slideBox.left -
    trackBox.left -
    track.clientLeft -
    (track.clientWidth - slideBox.width) / 2
  );
}

/**
 * Registry: the projects from /api/projects as a horizontal carousel.
 *
 * - ← → (keys or buttons) change the active card; swiping or scrolling the
 *   track does too. When every card fits, arrows and counter are hidden and
 *   no card is dimmed.
 * - `?project=<id>` opens that card (the first one if the id is unknown).
 *   Changing cards replaces the URL, so "back" leaves Registry.
 */
@Component({
  selector: 'app-registry-screen',
  imports: [ScreenHeader, ProjectCard, Icon, ScrollHint],
  templateUrl: './registry.screen.html',
  styleUrl: './registry.screen.scss',
  host: { '(document:keydown)': 'onDocumentKeydown($event)' },
})
export class RegistryScreen {
  private readonly projects = inject(ProjectsService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly legend = inject(HudLegendService);

  protected readonly screen = SCREENS.registry;
  protected readonly status = this.projects.status;
  protected readonly skeletonCard = SKELETON_CARD;

  protected readonly cards = computed(() =>
    (this.projects.projects() ?? [])
      .map(toProjectCard)
      .filter((card): card is ProjectCardData => !!card),
  );

  private readonly requested = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('project'))),
    { initialValue: this.route.snapshot.queryParamMap.get('project') },
  );

  /** Follows ?project= (and resets when the list changes); set on user input. */
  protected readonly active = linkedSignal(() => {
    const index = this.cards().findIndex((card) => card.id === this.requested());
    return Math.max(0, index);
  });

  /** Every card is visible at once: no arrows, counter or dimming. */
  protected readonly fits = signal(true);

  protected readonly announcement = computed(() => {
    switch (this.status()) {
      case 'loading':
        return 'Loading projects…';
      case 'error':
        return 'The registry could not be loaded.';
    }
    const cards = this.cards();
    if (!cards.length) return 'No projects in the registry yet.';
    return `Project ${this.active() + 1} of ${cards.length}: ${cards[this.active()].name}`;
  });

  private readonly track = viewChild<ElementRef<HTMLElement>>('track');
  private readonly slides = viewChildren<ProjectCard, ElementRef<HTMLElement>>(
    ProjectCard,
    { read: ElementRef },
  );
  private readonly stateBox = viewChild<ElementRef<HTMLElement>>('stateBox');
  private readonly layoutTick = signal(0);
  private placed = false;
  /** Where the carousel itself is scrolling to; null once the user scrolls. */
  private targetLeft: number | null = null;

  constructor() {
    this.legend.show(() => (this.cards().length >= 2 ? [HINT.selectSide] : []));

    let observed: HTMLElement | null = null;
    let stopSettled: (() => void) | null = null;
    const sizes = new ResizeObserver(() => this.layoutTick.update((tick) => tick + 1));
    this.destroyRef.onDestroy(() => {
      sizes.disconnect();
      stopSettled?.();
    });

    afterRenderEffect({
      // Do all cards fit? Measured without the side padding the scrolling
      // mode adds, from the first card's left edge to the last one's right.
      earlyRead: () => {
        this.layoutTick();
        const track = this.track()?.nativeElement;
        const slides = this.slides().map((slide) => slide.nativeElement);
        if (!track || !slides.length) return null;
        if (observed !== track) {
          if (observed) sizes.unobserve(observed);
          sizes.observe(track);
          stopSettled?.();
          stopSettled = onScrollEnd(track, () => this.onTrackSettled());
          // The user takes over: their scroll decides the active card.
          for (const type of ['wheel', 'touchstart', 'pointerdown']) {
            track.addEventListener(type, () => (this.targetLeft = null), { passive: true });
          }
          observed = track;
        }
        const first = slides[0];
        const last = slides[slides.length - 1];
        const used = last.offsetLeft + last.offsetWidth - first.offsetLeft;
        // The track runs edge to edge; cards "fit" inside the side margins.
        const gutter = parseFloat(getComputedStyle(track).getPropertyValue('--hub-gutter')) || 0;
        return used <= track.clientWidth - gutter * 2;
      },
      write: (fits) => {
        const value = fits();
        if (value !== null) this.fits.set(value);
      },
    });

    // Keeps the active card centred in the track.
    afterRenderEffect({
      mixedReadWrite: () => {
        const index = this.active();
        this.fits();
        this.layoutTick();
        const track = this.track()?.nativeElement;
        const slide = this.slides()[index]?.nativeElement;
        if (!track || !slide) return;
        const left = centredLeft(track, slide);
        if (Math.abs(track.scrollLeft - left) > 1) this.scrollTrack(track, left);
        this.placed = true;
      },
    });
  }

  protected select(index: number): void {
    const cards = this.cards();
    if (index < 0 || index >= cards.length || index === this.active()) return;
    this.active.set(index);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { project: cards[index].id },
      replaceUrl: true,
    });
  }

  protected step(direction: 1 | -1): void {
    this.select(this.active() + direction);
  }

  protected retry(): void {
    this.projects.reload();
    // The button goes away while loading: keep focus on the state area.
    this.stateBox()?.nativeElement.focus({ preventScroll: true });
  }

  protected onDocumentKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (shouldIgnoreShortcut(event) || this.cards().length < 2) return;
    event.preventDefault();

    const before = this.active();
    this.step(event.key === 'ArrowRight' ? 1 : -1);
    // Focus inside the old card (a link) moves to the new card.
    const focused = document.activeElement;
    if (this.active() !== before && this.track()?.nativeElement.contains(focused)) {
      this.slides()[this.active()].nativeElement.focus({ preventScroll: true });
    }
  }

  private scrollTrack(track: HTMLElement, left: number): void {
    const smooth = this.placed && !prefersReducedMotion();
    this.targetLeft = left;
    track.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' });
  }

  // Swipe or wheel on the track: the card closest to the centre becomes
  // active once scrolling stops.
  private onTrackSettled(): void {
    const track = this.track()?.nativeElement;
    if (!track || this.fits()) return;
    // Our own scroll: not a choice. Firefox may cut it short when keys are
    // pressed quickly and leave another card in the middle: finish it.
    if (this.targetLeft !== null) {
      if (Math.abs(track.scrollLeft - this.targetLeft) > 2) {
        this.scrollTrack(track, this.targetLeft);
      } else {
        this.targetLeft = null;
      }
      return;
    }
    let nearest = this.active();
    let best = Infinity;
    this.slides().forEach((slide, index) => {
      const distance = Math.abs(centredLeft(track, slide.nativeElement) - track.scrollLeft);
      if (distance < best) {
        best = distance;
        nearest = index;
      }
    });
    this.select(nearest);
  }
}
