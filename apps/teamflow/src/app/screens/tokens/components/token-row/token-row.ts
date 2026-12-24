import { Component, computed, input, output } from '@angular/core';
import { formatDate } from '../../../../core/utils/format-date.util';
import { PersonalToken } from '../../models/token.model';

@Component({
  selector: 'app-token-row',
  templateUrl: './token-row.html',
  styleUrl: './token-row.scss',
})
export class TokenRow {
  readonly token = input.required<PersonalToken>();
  readonly revoke = output();

  protected readonly permission = computed(() =>
    this.token().scope === 'READ' ? 'Read only' : 'Read and write',
  );
  protected readonly isExpired = computed(
    () => Date.parse(this.token().expiresAt) <= Date.now(),
  );
  protected readonly expiry = computed(() => {
    const date = formatDate(this.token().expiresAt);
    return this.isExpired() ? `Expired ${date}` : `Expires ${date}`;
  });
  protected readonly lastUse = computed(() => {
    const { lastUsedAt } = this.token();
    return lastUsedAt ? `Last used ${formatDate(lastUsedAt)}` : 'Never used';
  });
  protected readonly created = computed(
    () => `Created ${formatDate(this.token().createdAt)}`,
  );
}
