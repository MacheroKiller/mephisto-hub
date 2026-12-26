import { httpResource } from '@angular/common/http';
import { computed, Service } from '@angular/core';
import { API } from '../../constants/api.constant';

/** What the server offers to whoever is not in yet. */
@Service()
export class EntryOptionsService {
  private readonly options = httpResource<{ recovery: boolean }>(
    () => `${API}/auth/options`,
  );

  /** Whether it sends emails. Undefined until it answers. */
  readonly canRecover = computed(() =>
    this.options.hasValue() ? this.options.value().recovery : undefined,
  );
}
