import { passwordProblem } from './password-problem.util';

describe('passwordProblem', () => {
  it('asks only for ten characters', () => {
    expect(passwordProblem('123456789')).toContain('10 characters or more');
    expect(passwordProblem('aaaaaaaaaa')).toBeNull();
    expect(passwordProblem('with spaces and ñ')).toBeNull();
  });

  it('counts characters for the shortest, and bytes for the longest', () => {
    expect(passwordProblem('🐢'.repeat(9))).toContain('10 characters or more');
    expect(passwordProblem('🐢'.repeat(18))).toBeNull();
    expect(passwordProblem('🐢'.repeat(19))).toContain('72 characters at most');
  });
});
