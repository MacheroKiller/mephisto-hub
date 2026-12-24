import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { HudLegendService } from '../../../core/services/hud-legend.service';
import { CurrentScreenService } from '../../../core/services/current-screen.service';
import { ThemeService } from '../../../core/services/theme.service';

const BOGOTA_TIME = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'America/Bogota',
});

/** Bottom bar: the current screen's key legend, theme and Colombia's local time. */
@Component({
  selector: 'app-hud',
  imports: [RouterLink, IconComponent],
  templateUrl: './hud.component.html',
  styleUrl: './hud.component.scss',
})
export class HudComponent {
  protected readonly theme = inject(ThemeService);
  protected readonly legend = inject(HudLegendService);
  private readonly screens = inject(CurrentScreenService);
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
