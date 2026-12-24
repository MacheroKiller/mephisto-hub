import { Page } from '../models/page.model';

/** The only page of a list, for the tests. */
export function testPage<T>(items: T[]): Page<T> {
  return { items, page: 1, totalItems: items.length, totalPages: 1 };
}
