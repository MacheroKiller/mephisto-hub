import { Injectable, computed } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { ProjectManifest } from '../features/registry/model/project-manifest.model';

/** Lowercase letters and digits only: "Mephisto Hub" and "mephisto-hub" match. */
export function projectKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export type ProjectsStatus = 'loading' | 'ready' | 'error';

/**
 * Projects from /api/projects, fetched once and shared by every screen.
 * `projects` is null until they arrive; on error it stays null and nothing
 * links to a project that may not exist. `reload()` retries.
 */
@Injectable({ providedIn: 'root' })
export class ProjectsService {
  private readonly resource = httpResource<ProjectManifest[]>(
    () => `${environment.apiUrl}/projects`,
  );

  readonly status = computed<ProjectsStatus>(() => {
    if (this.resource.status() === 'error') return 'error';
    return this.resource.hasValue() ? 'ready' : 'loading';
  });

  /** In the API's `order`; null while loading or after an error. */
  readonly projects = computed<ProjectManifest[] | null>(() => {
    if (!this.resource.hasValue()) return null;
    const list = this.resource.value();
    return Array.isArray(list) ? [...list].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) : [];
  });

  /** Registry id for a project name, when the API returned that project. */
  private readonly ids = computed(() => {
    const ids = new Map<string, string>();
    for (const project of this.projects() ?? []) {
      if (project.id) ids.set(projectKey(project.id), project.id);
      if (project.name && project.id) ids.set(projectKey(project.name), project.id);
    }
    return ids;
  });

  registryId(name: string): string | null {
    return this.ids().get(projectKey(name)) ?? null;
  }

  reload(): void {
    this.resource.reload();
  }
}
