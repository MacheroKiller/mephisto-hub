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
import { ScreenService } from '../../core/screen.service';
import { ThemeService } from '../../core/theme.service';

const BOGOTA_TIME = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'America/Bogota',
});

/** Barra inferior: leyenda de teclas, tema y hora de Colombia. */
@Component({
  selector: 'app-hud',
  imports: [RouterLink, Icon],
  templateUrl: './hud.html',
  styleUrl: './hud.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Hud {
  protected readonly theme = inject(ThemeService);
  private readonly screens = inject(ScreenService);

  protected readonly isHome = computed(() => this.screens.current() === 'home');
  protected readonly time = signal(BOGOTA_TIME.format(new Date()));

  constructor() {
    // Se actualiza al cambiar el minuto, no cada segundo.
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      this.time.set(BOGOTA_TIME.format(new Date()));
      timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    };
    timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    inject(DestroyRef).onDestroy(() => clearTimeout(timer));
  }
}
