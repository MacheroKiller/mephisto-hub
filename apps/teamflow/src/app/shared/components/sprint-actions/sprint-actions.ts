import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import {
  Component,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Icon } from '@mephisto-hub/design-system-ui';
import { firstValueFrom, Observable } from 'rxjs';
import { Sprint } from '../../../core/models/sprint.model';
import { SprintService } from '../../../core/services/sprint/sprint.service';
import { ConfirmModal } from '../../modals/confirm/confirm.modal';
import { FinishSprintModal } from '../../modals/finish-sprint/finish-sprint.modal';
import { SprintFormModal } from '../../modals/sprint-form/sprint-form.modal';
import { Toast } from '../toast/toast';

/** What can be done with an active or a planned sprint. */
@Component({
  selector: 'app-sprint-actions',
  imports: [
    CdkMenu,
    CdkMenuItem,
    CdkMenuTrigger,
    ConfirmModal,
    FinishSprintModal,
    Icon,
    SprintFormModal,
    Toast,
  ],
  templateUrl: './sprint-actions.html',
  styleUrl: './sprint-actions.scss',
})
export class SprintActions {
  private readonly sprintService = inject(SprintService);

  readonly projectId = input.required<number>();
  readonly sprint = input.required<Sprint>();
  /** While the project has an active sprint, no other one can start. */
  readonly hasActive = input.required<boolean>();

  /** Something of the sprint is not as the screen shows it. */
  readonly changed = output();
  readonly deleted = output();

  private readonly startConfirm =
    viewChild.required<ConfirmModal>('startConfirm');
  private readonly deleteConfirm =
    viewChild.required<ConfirmModal>('deleteConfirm');

  protected readonly canStart = computed(
    () => this.sprint().status === 'PLANNED' && !this.hasActive(),
  );
  protected readonly editing = signal(false);
  protected readonly finishing = signal(false);
  protected readonly isWorking = signal(false);
  protected readonly failure = signal<string | null>(null);

  protected async start(): Promise<void> {
    const { id, name } = this.sprint();
    if (!(await this.startConfirm().ask())) return;
    if (await this.run(this.sprintService.start(id), `start ${name}`)) {
      this.changed.emit();
    }
  }

  protected async delete(): Promise<void> {
    const { id, name } = this.sprint();
    if (!(await this.deleteConfirm().ask())) return;
    if (await this.run(this.sprintService.delete(id), `delete ${name}`)) {
      this.deleted.emit();
    }
  }

  private async run(
    request: Observable<unknown>,
    action: string,
  ): Promise<boolean> {
    this.failure.set(null);
    this.isWorking.set(true);
    try {
      await firstValueFrom(request, { defaultValue: null });
      return true;
    } catch (error) {
      const hasChanged =
        error instanceof HttpErrorResponse &&
        (error.status === HttpStatusCode.Conflict ||
          error.status === HttpStatusCode.NotFound);
      this.failure.set(
        hasChanged
          ? `Could not ${action}: somebody has just changed the sprints.`
          : `Could not ${action}. Try again.`,
      );
      if (hasChanged) this.changed.emit();
      return false;
    } finally {
      this.isWorking.set(false);
    }
  }
}
