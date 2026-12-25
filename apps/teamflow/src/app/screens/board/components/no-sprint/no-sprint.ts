import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatDays } from '../../../../core/utils/format-date.util';
import { SprintActions } from '../../../../shared/components/sprint-actions/sprint-actions';
import { Toast } from '../../../../shared/components/toast/toast';
import { SprintFormModal } from '../../../../shared/modals/sprint-form/sprint-form.modal';
import { BoardService } from '../../services/board/board.service';

/** The board without an active sprint: it invites to start one. */
@Component({
  selector: 'app-no-sprint',
  imports: [RouterLink, SprintActions, SprintFormModal, Toast],
  templateUrl: './no-sprint.html',
  styleUrl: './no-sprint.scss',
})
export class NoSprint {
  protected readonly board = inject(BoardService);

  protected readonly creating = signal(false);

  /** The planned sprint that comes first. */
  protected readonly next = computed(() => this.board.plannedSprints()[0]);
  protected readonly days = computed(() => {
    const next = this.next();
    return next ? formatDays(next) : null;
  });
}
