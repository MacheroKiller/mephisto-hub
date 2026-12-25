import {
  afterNextRender,
  Component,
  computed,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { Icon } from '@mephisto-hub/design-system-ui';
import { firstValueFrom } from 'rxjs';
import { Notice } from '../../core/models/notice.model';
import { focusFirst } from '../../core/utils/focus-first.util';
import { Problem } from '../../shared/components/problem/problem';
import { Toast } from '../../shared/components/toast/toast';
import { ConfirmModal } from '../../shared/modals/confirm/confirm.modal';
import { CreatedToken } from './components/created-token/created-token';
import { TokenRow } from './components/token-row/token-row';
import { CreateTokenModal } from './modals/create-token/create-token.modal';
import { CreatedToken as Created, PersonalToken } from './models/token.model';
import { TokenService } from './services/token/token.service';

@Component({
  selector: 'app-tokens',
  imports: [
    ConfirmModal,
    CreatedToken,
    CreateTokenModal,
    Icon,
    Problem,
    Toast,
    TokenRow,
  ],
  providers: [TokenService],
  templateUrl: './tokens.screen.html',
  styleUrl: './tokens.screen.scss',
})
export class TokensScreen {
  private readonly injector = inject(Injector);
  protected readonly tokenService = inject(TokenService);

  private readonly revokeConfirm = viewChild.required(ConfirmModal);

  protected readonly creating = signal(false);
  /** Only in memory: it is gone when the user leaves the screen. */
  protected readonly created = signal<Created | null>(null);
  protected readonly revoking = signal<PersonalToken | null>(null);
  protected readonly notice = signal<Notice | null>(null);
  protected readonly skeletonRows = Array(2);

  protected readonly count = computed(() => {
    const count = this.tokenService.tokens()?.length;
    if (count === undefined) return null;
    return count === 1 ? '1 token' : `${count} tokens`;
  });

  protected onDone(): void {
    this.created.set(null);
    this.focusLater('screen-title');
  }

  protected async onRevoke(token: PersonalToken): Promise<void> {
    this.notice.set(null);
    this.revoking.set(token);
    if (!(await this.revokeConfirm().ask())) return;

    const tokens = this.tokenService.tokens() ?? [];
    const index = tokens.findIndex((t) => t.id === token.id);
    const next = tokens[index + 1] ?? tokens[index - 1];
    try {
      await firstValueFrom(this.tokenService.revoke(token.id));
      if (this.created()?.details.id === token.id) this.created.set(null);
      this.notice.set({ text: `${token.name} was revoked`, isError: false });
      // The row disappears, so the focus goes to the next one.
      this.focusLater(`revoke-${next?.id}`, 'screen-title');
    } catch {
      this.notice.set({
        text: `Could not revoke ${token.name}. It still works.`,
        isError: true,
      });
    }
  }

  private focusLater(...ids: string[]): void {
    afterNextRender(() => focusFirst(...ids), { injector: this.injector });
  }
}
