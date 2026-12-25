import { Component, signal } from '@angular/core';
import {
  ProjectAction,
  ProjectNameModal,
} from '../../modals/project-name/project-name.modal';
import { Problem } from '../problem/problem';

/** What a screen shows when the user has no projects at all. */
@Component({
  selector: 'app-no-projects',
  imports: [Problem, ProjectNameModal],
  template: `<app-problem heading="You have no projects yet"
      >A project has its own board, backlog and sprints.
      <button
        problemAction
        class="tf-button tf-button--primary"
        type="button"
        (click)="action.set('create')"
      >
        Create a project
      </button></app-problem
    >
    @defer (when action() !== null; prefetch on idle) {
      <app-project-name-modal [(action)]="action" />
    }`,
  styles: ':host { display: contents; }',
})
export class NoProjects {
  protected readonly action = signal<ProjectAction | null>(null);
}
