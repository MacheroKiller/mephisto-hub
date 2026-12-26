import { HttpErrorResponse } from '@angular/common/http';
import { conflictMessage, rejectedFields, statusOf } from './api-error.util';

const failure = (status: number, error: unknown = null) =>
  new HttpErrorResponse({ status, error });

describe('the errors of the API', () => {
  it('tells the reason of a conflict, and of nothing else', () => {
    const full = { message: 'An account can have 20 projects at most.' };
    expect(conflictMessage(failure(409, full))).toBe(full.message);
    expect(conflictMessage(failure(409))).toBeNull();
    expect(conflictMessage(failure(500, full))).toBeNull();
    expect(conflictMessage(new Error('offline'))).toBeNull();
  });

  it('tells which fields are wrong', () => {
    const body = { fields: [{ field: 'password', message: 'is short' }] };
    expect(rejectedFields(failure(400, body))).toEqual(['password']);
    expect(rejectedFields(failure(502, 'Bad gateway'))).toEqual([]);
    expect(rejectedFields(new Error('offline'))).toEqual([]);
  });

  it('has no status without an answer', () => {
    expect(statusOf(failure(404))).toBe(404);
    expect(statusOf(new Error('offline'))).toBe(0);
  });
});
