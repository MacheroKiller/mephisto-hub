import { HttpClient, httpResource } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API } from '../../constants/api.constant';
import { Page } from '../../models/page.model';
import { Project } from '../../models/project.model';
import { AuthService } from '../auth/auth.service';

const PROJECT_STORAGE_KEY = 'teamflow-project';
// The largest page: nobody here comes near a hundred projects.
const PROJECTS_URL = `${API}/projects?size=100`;

@Service()
export class ProjectService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  /** The projects of the user. It empties when the session ends. */
  readonly projects = httpResource<Project[]>(
    () => (this.authService.isOpen() ? PROJECTS_URL : undefined),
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

  /** Who changed a project and its sprints. The largest page, as elsewhere. */
  historyUrl(projectId: number): string {
    return `${API}/projects/${projectId}/history?size=100`;
  }

  /** The new project becomes the current one. */
  async create(workspaceId: number, name: string): Promise<void> {
    const project = await firstValueFrom(
      this.http.post<Project>(`${API}/projects`, { workspaceId, name }),
    );
    this.show([...this.shown().filter((p) => p.id !== project.id), project]);
    this.select(project.id);
  }

  async rename(projectId: number, name: string): Promise<void> {
    const renamed = await firstValueFrom(
      this.http.put<Project>(`${API}/projects/${projectId}`, { name }),
    );
    this.show(this.shown().map((p) => (p.id === projectId ? renamed : p)));
  }

  /**
   * Shows what others created or renamed. Without `reload`: if it fails, the
   * list on the screen is still good.
   */
  async refresh(): Promise<void> {
    try {
      const page = await firstValueFrom(
        this.http.get<Page<Project>>(PROJECTS_URL),
      );
      this.show(page.items);
    } catch {
      // The next change will bring it.
    }
  }

  private shown(): Project[] {
    return this.projects.hasValue() ? this.projects.value() : [];
  }

  private show(projects: Project[]): void {
    // The session may have ended in the meantime.
    if (this.projects.hasValue()) this.projects.set(projects);
  }

  private savedId(): number {
    try {
      return Number(localStorage.getItem(PROJECT_STORAGE_KEY));
    } catch {
      return 0;
    }
  }
}
