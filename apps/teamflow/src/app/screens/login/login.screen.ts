import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { form, FormField, required, submit } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { firstValueFrom } from 'rxjs';
import { safeReturnUrl } from '../../core/utils/safe-return-url.util';
import { AuthService } from '../../core/services/auth.service';

interface Credentials {
  username: string;
  password: string;
}

@Component({
  selector: 'app-login',
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, FormField],
  templateUrl: './login.screen.html',
  styleUrl: './login.screen.scss',
})
export class LoginScreen {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly sessionExpired = this.authService.sessionExpired;
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly credentials = signal<Credentials>({
    username: '',
    password: '',
  });

  protected readonly loginForm = form(this.credentials, (path) => {
    required(path.username, { message: 'The field is required' });
    required(path.password, { message: 'The field is required' });
  });

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.errorMessage.set(null);

    await submit(this.loginForm, async () => {
      try {
        const { username, password } = this.credentials();
        await firstValueFrom(this.authService.login(username, password));
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        await this.router.navigateByUrl(safeReturnUrl(returnUrl));
        return undefined;
      } catch (error) {
        this.errorMessage.set(
          error instanceof HttpErrorResponse &&
            error.status === HttpStatusCode.Unauthorized
            ? 'Incorrect username or password'
            : 'Could not log in. Try again.',
        );
        return undefined;
      }
    });
  }
}
