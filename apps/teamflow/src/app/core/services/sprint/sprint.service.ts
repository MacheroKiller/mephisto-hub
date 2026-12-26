import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { API } from '../../constants/api.constant';
import { Sprint, SprintContent, SprintEnding } from '../../models/sprint.model';

const SPRINTS_ENDPOINT = `${API}/sprints`;

@Service()
export class SprintService {
  private readonly http = inject(HttpClient);

  /** The sprints of a project. The largest page: nobody comes near a hundred. */
  listUrl(projectId: number): string {
    return `${API}/projects/${projectId}/sprints?size=100`;
  }

  reportUrl(sprintId: number | string): string {
    return `${SPRINTS_ENDPOINT}/${sprintId}/report`;
  }

  storiesUrl(sprintId: number | string): string {
    return `${SPRINTS_ENDPOINT}/${sprintId}/stories`;
  }

  create(projectId: number, content: SprintContent) {
    return this.http.post<Sprint>(
      `${API}/projects/${projectId}/sprints`,
      content,
    );
  }

  /** Answers 409 when it is closed. */
  edit(sprintId: number, content: SprintContent) {
    return this.http.put<Sprint>(`${SPRINTS_ENDPOINT}/${sprintId}`, content);
  }

  /** Answers 409 when the project already has an active one. */
  start(sprintId: number) {
    return this.http.post<Sprint>(
      `${SPRINTS_ENDPOINT}/${sprintId}/start`,
      null,
    );
  }

  /** Answers 409 when there are proposals and `ending` does not decide them. */
  finish(sprintId: number, ending: SprintEnding) {
    return this.http.post<Sprint>(
      `${SPRINTS_ENDPOINT}/${sprintId}/finish`,
      ending,
    );
  }

  /** Only a planned one. Its stories go back to the backlog. */
  delete(sprintId: number) {
    return this.http.delete<void>(`${SPRINTS_ENDPOINT}/${sprintId}`);
  }
}
