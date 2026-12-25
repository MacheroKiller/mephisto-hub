/** One page of a list, as every list of the API arrives. The first is 1. */
export interface Page<T> {
  items: T[];
  page: number;
  totalItems: number;
  totalPages: number;
}
