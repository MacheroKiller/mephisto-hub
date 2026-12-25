import { httpResource } from '@angular/common/http';
import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  form,
  FormField,
  maxLength,
  submit,
  validate,
} from '@angular/forms/signals';
import { Router } from '@angular/router';
import { Icon } from '@mephisto-hub/design-system-ui';
import { API } from '../../../core/constants/api.constant';
import { Page } from '../../../core/models/page.model';
import { ProjectService } from '../../../core/services/project/project.service';
import { conflictMessage } from '../../../core/utils/api-error.util';
import { firstError } from '../../../core/utils/first-error.util';

export type ProjectAction = 'create' | 'rename';

interface Workspace {
  id: number;
  name: string;
}

/** Creates a project, or renames the current one. */
@Component({
  selector: 'app-project-name-modal',
  imports: [FormField, Icon],
  templateUrl: './project-name.modal.html',
})
export class ProjectNameModal {
  private readonly router = inject(Router);
  private readonly projectService = inject(ProjectService);

  /** Open while it is not null. */
  readonly action = model.required<ProjectAction | null>();

  private readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly isNew = signal(true);
  protected readonly failure = signal<string | null>(null);

  private readonly workspaceList = httpResource<Page<Workspace>>(() =>
    this.action() === 'create' ? `${API}/workspaces?size=100` : undefined,
  );
  protected readonly workspaces = computed(() =>
    this.workspaceList.hasValue() ? this.workspaceList.value().items : [],
  );
  protected readonly hasNoWorkspace = computed(
    () => this.workspaceList.hasValue() && this.workspaces().length === 0,
  );

  protected readonly draft = signal({ name: '', workspaceId: '' });
  protected readonly projectForm = form(this.draft, (path) => {
    validate(path.name, ({ value }) =>
      value().trim() ? null : { kind: 'required', message: 'Write a name' },
    );
    maxLength(path.name, 120);
  });
  protected readonly nameError = computed(() =>
    firstError(this.projectForm.name()),
  );

  constructor() {
    effect(() => {
      const action = this.action();
      const dialog = this.dialog().nativeElement;
      if (!action) {
        dialog.close();
        return;
      }
      untracked(() => this.start(action));
      dialog.showModal();
      // The browser would start at the first control, the close button.
      this.projectForm.name().focusBoundControl();
    });
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.failure.set(null);

    await submit(this.projectForm, {
      onInvalid: () => this.projectForm.name().focusBoundControl(),
      action: async () => {
        const { name, workspaceId } = this.draft();
        const current = this.projectService.current();
        try {
          if (!this.isNew() && current) {
            await this.projectService.rename(current.id, name.trim());
          } else {
            await this.projectService.create(
              Number(workspaceId) || this.suggestedWorkspace(),
              name.trim(),
            );
            // Its board invites to create the first sprint.
            await this.router.navigateByUrl('/');
          }
          this.action.set(null);
        } catch (error) {
          this.failure.set(
            conflictMessage(error) ??
              (this.isNew()
                ? 'Could not create the project. Try again.'
                : 'Could not rename the project. Try again.'),
          );
        }
        return undefined;
      },
    });
  }

  private start(action: ProjectAction): void {
    const current = this.projectService.current();
    this.isNew.set(action === 'create');
    this.failure.set(null);
    this.projectForm().reset({
      name: action === 'rename' ? (current?.name ?? '') : '',
      workspaceId: String(current?.workspaceId ?? ''),
    });
  }

  /** The one of the current project, or the first. */
  private suggestedWorkspace(): number {
    const workspaceId =
      this.projectService.current()?.workspaceId ?? this.workspaces()[0]?.id;
    if (!workspaceId) throw new Error('The workspaces are not here yet');
    return workspaceId;
  }
}
