import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Toast } from '../../shared/components/toast/toast';
import { EmailService } from '../services/email/email.service';
import { waitMessage } from '../utils/api-error.util';
import { AppHeader } from './components/app-header/app-header';
import { EmailNotice } from './components/email-notice/email-notice';
import { EmailModal } from './modals/email/email.modal';

@Component({
  selector: 'app-authenticated-layout',
  imports: [AppHeader, EmailModal, EmailNotice, RouterOutlet, Toast],
  templateUrl: './authenticated-layout.html',
  styleUrl: './authenticated-layout.scss',
  host: { class: 'layout' },
})
export class AuthenticatedLayout {
  private readonly emailService = inject(EmailService);

  protected readonly email = this.emailService.current;
  protected readonly isEditingEmail = signal(false);
  protected readonly isSending = signal(false);
  protected readonly message = signal<{
    text: string;
    isError: boolean;
  } | null>(null);

  protected openEmail(): void {
    this.message.set(null);
    this.isEditingEmail.set(true);
  }

  protected async sendAgain(): Promise<void> {
    this.message.set(null);
    this.isSending.set(true);
    try {
      await firstValueFrom(this.emailService.sendAgain());
      this.tell('We sent another code. The one from before stops working.');
    } catch (error) {
      this.tell(
        waitMessage(error) ?? 'Could not send the code. Try again.',
        true,
      );
    } finally {
      this.isSending.set(false);
    }
  }

  protected tell(text: string, isError = false): void {
    this.message.set({ text, isError });
  }
}
