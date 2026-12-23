import { Injectable, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { ProjectManifest } from '../features/registry/model/project-manifest.model';
import { ProjectRegistryService } from '../features/registry/service/project-registry.service';

/** Lowercase letters and digits only: "Mephisto Hub" and "mephisto-hub" match. */
export function projectKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Projects from /api/projects, fetched once and shared by every screen.
 * `null` while loading; an empty list if the API fails, so nothing links to
 * a project that may not exist.
 */
@Injectable({ providedIn: 'root' })
export class ProjectsService {
  readonly projects = toSignal<ProjectManifest[] | null>(
    inject(ProjectRegistryService)
      .listAll()
      .pipe(
        catchError((error: unknown) => {
          console.error('Project registry unavailable', error);
          return of([]);
        }),
      ),
    { initialValue: null },
  );

  /** Registry id for a project name, when the API returned that project. */
  private readonly ids = computed(() => {
    const ids = new Map<string, string>();
    for (const project of this.projects() ?? []) {
      ids.set(projectKey(project.id), project.id);
      ids.set(projectKey(project.name), project.id);
    }
    return ids;
  });

  registryId(name: string): string | null {
    return this.ids().get(projectKey(name)) ?? null;
  }
}
