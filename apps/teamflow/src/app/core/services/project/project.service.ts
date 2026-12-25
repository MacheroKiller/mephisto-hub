import { httpResource } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { API } from '../../constants/api.constant';
import { Page } from '../../models/page.model';
import { Project } from '../../models/project.model';
import { AuthService } from '../auth/auth.service';

const PROJECT_STORAGE_KEY = 'teamflow-project';

@Service()
export class ProjectService {
  private readonly authService = inject(AuthService);

  /** The projects of the user. It empties when the session ends. */
  readonly projects = httpResource<Project[]>(
    // The largest page: nobody here comes near a hundred projects.
    () => (this.authService.token() ? `${API}/projects?size=100` : undefined),
    { parse: (page) => (page as Page<Project>).items },
  );

  private readonly selectedId = signal(this.savedId());

  /** The last one the user opened, or the first; undefined without projects. */
  readonly current = computed<Project | undefined>(() => {
    if (!this.projects.hasValue()) return undefined;
    const projects = this.projects.value();
    return projects.find((p) => p.id === this.selectedId()) ?? projects[0];
  });

  select(projectId: number): void {
    this.selectedId.set(projectId);
    try {
      localStorage.setItem(PROJECT_STORAGE_KEY, String(projectId));
    } catch {
      // Storage blocked or full: the choice lasts for this visit only.
    }
  }

  private savedId(): number {
    try {
      return Number(localStorage.getItem(PROJECT_STORAGE_KEY));
    } catch {
      return 0;
    }
  }
}
