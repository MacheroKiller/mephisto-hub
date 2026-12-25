import { HttpStatusCode } from '@angular/common/http';
import {
  afterNextRender,
  Component,
  computed,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { Icon } from '@mephisto-hub/design-system-ui';
import { firstValueFrom } from 'rxjs';
import { Notice } from '../../core/models/notice.model';
import { ProjectService } from '../../core/services/project/project.service';
import { statusOf } from '../../core/utils/api-error.util';
import { focusFirst } from '../../core/utils/focus-first.util';
import { NoProjects } from '../../shared/components/no-projects/no-projects';
import { Problem } from '../../shared/components/problem/problem';
import { ProjectMenu } from '../../shared/components/project-menu/project-menu';
import { Toast } from '../../shared/components/toast/toast';
import { ConfirmModal } from '../../shared/modals/confirm/confirm.modal';
import { MemberRow } from './components/member-row/member-row';
import { AddMemberModal } from './modals/add-member/add-member.modal';
import { Member } from './models/member.model';
import { MemberService } from './services/member/member.service';

@Component({
  selector: 'app-members',
  imports: [
    AddMemberModal,
    ConfirmModal,
    Icon,
    MemberRow,
    NoProjects,
    Problem,
    ProjectMenu,
    Toast,
  ],
  providers: [MemberService],
  templateUrl: './members.screen.html',
  styleUrl: './members.screen.scss',
})
export class MembersScreen {
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);
  private readonly projectService = inject(ProjectService);
  protected readonly memberService = inject(MemberService);

  private readonly removeConfirm =
    viewChild.required<ConfirmModal>('removeConfirm');
  private readonly leaveConfirm =
    viewChild.required<ConfirmModal>('leaveConfirm');

  protected readonly adding = signal(false);
  protected readonly removing = signal<Member | null>(null);
  protected readonly notice = signal<Notice | null>(null);
  protected readonly skeletonRows = Array(3);

  protected readonly note = computed(() => {
    const count = this.memberService.members()?.length;
    const workspace = this.memberService.workspace();
    if (count === undefined || !workspace) return null;
    return `${workspace.name} · ${count === 1 ? '1 member' : `${count} members`}`;
  });

  /** Owners take anybody out; everybody can leave, but not the last owner. */
  protected readonly rows = computed(() => {
    const { me, isOwner, isLastOwner } = this.memberService;
    return this.memberService.members()?.map((member) => {
      const isMe = member.id === me()?.id;
      return { ...member, isMe, canGo: isMe ? !isLastOwner() : isOwner() };
    });
  });

  protected onAdded(member: Member): void {
    this.notice.set({
      text: `${member.displayName} is now a member`,
      isError: false,
    });
  }

  protected async onRemove(member: Member): Promise<void> {
    const isMe = member.id === this.memberService.me()?.id;
    this.notice.set(null);
    this.removing.set(member);
    const confirm = isMe ? this.leaveConfirm() : this.removeConfirm();
    if (!(await confirm.ask())) return;

    try {
      await firstValueFrom(this.memberService.remove(member.id));
    } catch (error) {
      this.notice.set({ text: describe(error, member, isMe), isError: true });
      return;
    }
    if (isMe) {
      await this.projectService.refresh();
      await this.router.navigateByUrl('/');
      return;
    }
    this.notice.set({
      text: `${member.displayName} is no longer a member`,
      isError: false,
    });
    // The row disappears, and its button with it.
    afterNextRender(() => focusFirst('screen-title'), {
      injector: this.injector,
    });
  }
}

function describe(error: unknown, member: Member, isMe: boolean): string {
  if (statusOf(error) === HttpStatusCode.Conflict) {
    return 'A workspace cannot be left without an owner.';
  }
  return isMe
    ? 'Could not leave the workspace. Try again.'
    : `Could not remove ${member.displayName}. Try again.`;
}
