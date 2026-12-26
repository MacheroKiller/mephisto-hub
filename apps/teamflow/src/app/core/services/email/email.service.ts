import { HttpClient, httpResource } from '@angular/common/http';
import { computed, inject, Service } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API } from '../../constants/api.constant';
import { AccountEmail } from '../../models/account-email.model';
import { AuthService } from '../auth/auth.service';

const URL = `${API}/me/email`;

/** The email of whoever is in. Nobody else can read it. */
@Service()
export class EmailService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  private readonly resource = httpResource<AccountEmail>(() =>
    this.authService.isOpen() ? URL : undefined,
  );

  /** Null while it is not known, and on a server that sends no emails. */
  readonly current = computed(() => {
    const email = this.resource.hasValue() ? this.resource.value() : null;
    return email?.available ? email : null;
  });

  /** The new one waits for its code; until then, the previous one works. */
  change(email: string, currentPassword: string): Observable<AccountEmail> {
    return this.keep(
      this.http.put<AccountEmail>(URL, { email, currentPassword }),
    );
  }

  sendAgain(): Observable<unknown> {
    return this.http.post(`${URL}/code`, null);
  }

  confirm(code: string): Observable<AccountEmail> {
    return this.keep(this.http.post<AccountEmail>(`${URL}/confirm`, { code }));
  }

  private keep(request: Observable<AccountEmail>): Observable<AccountEmail> {
    return request.pipe(tap((email) => this.resource.set(email)));
  }
}
