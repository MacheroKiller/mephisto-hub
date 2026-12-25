import { HttpClient, httpResource } from '@angular/common/http';
import { computed, inject, Service } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API } from '../../../../core/constants/api.constant';
import { Page } from '../../../../core/models/page.model';
import {
  CreatedToken,
  NewToken,
  PersonalToken,
} from '../../models/token.model';

const TOKENS_ENDPOINT = `${API}/tokens`;

/** The tokens with which other programs use TeamFlow as this user. */
@Service({ autoProvided: false })
export class TokenService {
  private readonly http = inject(HttpClient);

  private readonly list = httpResource<PersonalToken[]>(
    // The backend allows twenty for each person: they fit in one page.
    () => `${TOKENS_ENDPOINT}?size=100`,
    { parse: (page) => (page as Page<PersonalToken>).items },
  );

  /** Undefined while there is nothing to show. */
  readonly tokens = computed(() =>
    this.list.hasValue() ? this.list.value() : undefined,
  );
  readonly hasFailed = computed(() => this.list.error() !== undefined);

  retry(): void {
    this.list.reload();
  }

  create(token: NewToken): Observable<CreatedToken> {
    return this.http
      .post<CreatedToken>(TOKENS_ENDPOINT, token)
      .pipe(
        tap(({ details }) => this.update((tokens) => [details, ...tokens])),
      );
  }

  revoke(tokenId: number): Observable<void> {
    return this.http
      .delete<void>(`${TOKENS_ENDPOINT}/${tokenId}`)
      .pipe(
        tap(() =>
          this.update((tokens) => tokens.filter((t) => t.id !== tokenId)),
        ),
      );
  }

  private update(change: (tokens: PersonalToken[]) => PersonalToken[]): void {
    const tokens = this.tokens();
    if (tokens) this.list.set(change(tokens));
  }
}
