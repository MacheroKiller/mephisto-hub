import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';

/** The status of a failed request, or 0 when there was no answer. */
export function statusOf(error: unknown): number {
  return error instanceof HttpErrorResponse ? error.status : 0;
}

/** The fields that the server rejects. */
export function rejectedFields(error: unknown): string[] {
  if (!(error instanceof HttpErrorResponse)) return [];
  const body = error.error as { fields?: { field: string }[] } | null;
  return body?.fields?.map(({ field }) => field) ?? [];
}

/**
 * What the server says when it cannot create something, such as that the
 * account is full. Null for any other failure: trying again can help then.
 */
export function conflictMessage(error: unknown): string | null {
  return messageOf(error, HttpStatusCode.Conflict);
}

/** How long the server asks to wait. Null for any other failure. */
export function waitMessage(error: unknown): string | null {
  return messageOf(error, HttpStatusCode.TooManyRequests);
}

function messageOf(error: unknown, status: HttpStatusCode): string | null {
  if (statusOf(error) !== status) return null;
  const body = (error as HttpErrorResponse).error as {
    message?: string;
  } | null;
  return body?.message ?? null;
}
