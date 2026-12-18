import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';
import { RouterModule } from '@angular/router';
import { About } from './features/about/about';
import { Contact } from './features/contact/contact';
import { Experience } from './features/experience/experience';
import { Footer } from './features/footer/footer';
import { Hero } from './features/hero/hero';
import { Registry } from './features/registry/registry';
import { Navbar, NavLink } from '@mephisto-hub/design-system-ui';
import { ProjectRegistryService } from './features/registry/service/project-registry.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { mapManifestToRegistryEntry } from './features/registry/mapper/project-manifest.mapper';

const HUB_LINKS: NavLink[] = [
  { label: 'REGISTRY', href: '#registry', type: 'anchor' },
  { label: 'ABOUT', href: '#about', type: 'anchor' },
  { label: 'EXPERIENCE', href: '#experience', type: 'anchor' },
  { label: 'CONTACT', href: '#contact', type: 'anchor' },
];

@Component({
  imports: [
    RouterModule,
    Navbar,
    Hero,
    Registry,
    About,
    Experience,
    Contact,
    Footer,
  ],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly projectRegistry = inject(ProjectRegistryService);

  protected title = 'hub';
  protected readonly hubLinks = HUB_LINKS;

  // Si la API falla, el Registry queda vacío. Sin este catchError el signal
  // queda en error y cada detección de cambios lanza una excepción: la app
  // entera deja de actualizarse (menú, tema...).
  projectRegistryList = toSignal(
    this.projectRegistry.listAll().pipe(
      catchError((error: unknown) => {
        console.error('Project registry unavailable', error);
        return of([]);
      }),
    ),
    {
      initialValue: [],
    },
  );
  projectRegistryComputed = computed(() =>
    this.projectRegistryList().map(mapManifestToRegistryEntry),
  );
}
