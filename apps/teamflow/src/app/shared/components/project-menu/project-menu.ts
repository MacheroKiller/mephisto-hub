import {
  CdkMenu,
  CdkMenuItem,
  CdkMenuItemRadio,
  CdkMenuTrigger,
} from '@angular/cdk/menu';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Icon } from '@mephisto-hub/design-system-ui';
import { ProjectService } from '../../../core/services/project/project.service';
import {
  ProjectAction,
  ProjectNameModal,
} from '../../modals/project-name/project-name.modal';
import { Toast } from '../toast/toast';

/** The name of the current project, which opens the rest and what to do. */
@Component({
  selector: 'app-project-menu',
  imports: [
    CdkMenu,
    CdkMenuItem,
    CdkMenuItemRadio,
    CdkMenuTrigger,
    Icon,
    ProjectNameModal,
    Toast,
  ],
  templateUrl: './project-menu.html',
  styleUrl: './project-menu.scss',
})
export class ProjectMenu {
  private readonly router = inject(Router);
  protected readonly projectService = inject(ProjectService);

  protected readonly project = this.projectService.current;
  protected readonly projects = computed(() =>
    this.projectService.projects.hasValue()
      ? this.projectService.projects.value()
      : [],
  );

  protected readonly action = signal<ProjectAction | null>(null);

  protected openMembers(): void {
    this.router.navigateByUrl('/members');
  }
}
