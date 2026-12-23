import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { SCREENS } from '../../core/screens';
import { ScreenHeader } from '../../shared/screen-header/screen-header';
import { mapManifestToRegistryEntry } from '../../features/registry/mapper/project-manifest.mapper';
import { Registry } from '../../features/registry/registry';
import { ProjectRegistryService } from '../../features/registry/service/project-registry.service';

/** Pantalla Registry (contenido provisional hasta su rediseño). */
@Component({
  selector: 'app-registry-screen',
  imports: [ScreenHeader, Registry],
  templateUrl: './registry.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegistryScreen {
  protected readonly screen = SCREENS.registry;

  // Si la API falla, la lista queda vacía en lugar de dejar el signal en
  // error: un signal en error lanza en cada detección de cambios y congela
  // toda la app.
  protected readonly entries = toSignal(
    inject(ProjectRegistryService)
      .listAll()
      .pipe(
        map((list) => list.map(mapManifestToRegistryEntry)),
        catchError((error: unknown) => {
          console.error('Project registry unavailable', error);
          return of([]);
        }),
      ),
    { initialValue: [] },
  );
}
