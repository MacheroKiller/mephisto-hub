import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { SCREENS } from '../../core/screens';
import { ScreenHeader } from '../../shared/screen-header/screen-header';
import { mapManifestToRegistryEntry } from '../../features/registry/mapper/project-manifest.mapper';
import { Registry } from '../../features/registry/registry';
import { ProjectRegistryService } from '../../features/registry/service/project-registry.service';

/** Registry screen (temporary content until its redesign). */
@Component({
  selector: 'app-registry-screen',
  imports: [ScreenHeader, Registry],
  templateUrl: './registry.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegistryScreen {
  protected readonly screen = SCREENS.registry;

  // If the API fails the list stays empty instead of leaving the signal in an
  // error state: an errored signal throws on every change detection and
  // freezes the whole app.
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
