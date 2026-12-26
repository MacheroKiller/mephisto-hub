import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Icon } from '@mephisto-hub/design-system-ui';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/services/auth/auth.service';
import { EntryOptionsService } from '../../core/services/entry-options/entry-options.service';
import { firstError } from '../../core/utils/first-error.util';
import { safeReturnUrl } from '../../core/utils/safe-return-url.util';
import { EntryPage } from '../../shared/components/entry-page/entry-page';

interface Credentials {
  username: string;
  password: string;
}

function describe(error: unknown): string {
  const status = error instanceof HttpErrorResponse && error.status;
  if (status === HttpStatusCode.Unauthorized) {
    return 'Incorrect username or password';
  }
  return status === HttpStatusCode.TooManyRequests
    ? 'Too many failed attempts. Wait a minute and try again.'
    : 'Could not log in. Try again.';
}

@Component({
  selector: 'app-login',
  imports: [EntryPage, FormField, Icon, RouterLink],
  templateUrl: './login.screen.html',
  styleUrl: './login.screen.scss',
})
export class LoginScreen {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly canRecover = inject(EntryOptionsService).canRecover;
  protected readonly sessionExpired = this.authService.sessionExpired;
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly credentials = signal<Credentials>({
    username: '',
    password: '',
  });

  protected readonly loginForm = form(this.credentials, (path) => {
    required(path.username, { message: 'Enter your username' });
    required(path.password, { message: 'Enter your password' });
  });

  protected readonly usernameError = computed(() =>
    firstError(this.loginForm.username()),
  );
  protected readonly passwordError = computed(() =>
    firstError(this.loginForm.password()),
  );

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.errorMessage.set(null);

    await submit(this.loginForm, {
      onInvalid: (field) =>
        field().errorSummary()[0]?.fieldTree().focusBoundControl(),
      action: async () => {
        try {
          const { username, password } = this.credentials();
          await firstValueFrom(this.authService.login(username, password));
          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
          await this.router.navigateByUrl(safeReturnUrl(returnUrl));
        } catch (error) {
          this.errorMessage.set(describe(error));
        }
        return undefined;
      },
    });
  }
}
