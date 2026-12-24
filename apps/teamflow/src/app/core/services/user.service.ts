import { httpResource } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { User } from '../models/user.model';
import { AuthService } from './auth.service';

@Service()
export class UserService {
  private readonly authService = inject(AuthService);

  /** The user of the session. It empties when the session ends. */
  readonly me = httpResource<User>(() =>
    this.authService.token() ? '/api/me' : undefined,
  );
}
