import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NavLink } from '@mephisto-hub/design-system-ui';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Footer {
  readonly links = input<NavLink[]>([]);
  readonly owner = input<string>('Amin Esteban Barbosa Vargas');

  protected readonly year = new Date().getFullYear();
}
