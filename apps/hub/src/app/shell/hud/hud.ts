import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../shared/icon/icon';
import { HudLegend } from '../../core/hud-legend.service';
import { ScreenService } from '../../core/screen.service';
import { ThemeService } from '../../core/theme.service';

const BOGOTA_TIME = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'America/Bogota',
});

/** Bottom bar: the current screen's key legend, theme and Colombia's local time. */
@Component({
  selector: 'app-hud',
  imports: [RouterLink, Icon],
  templateUrl: './hud.html',
  styleUrl: './hud.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Hud {
  protected readonly theme = inject(ThemeService);
  protected readonly legend = inject(HudLegend);
  private readonly screens = inject(ScreenService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isHome = computed(() => this.screens.current() === 'home');
  protected readonly time = signal(BOGOTA_TIME.format(new Date()));

  constructor() {
    // Updates when the minute changes, not every second.
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      this.time.set(BOGOTA_TIME.format(new Date()));
      timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    };
    timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    this.destroyRef.onDestroy(() => clearTimeout(timer));
  }
}
