import { emailProblem } from './email-problem.util';

describe('emailProblem', () => {
  it.each(['maya@example.com', ' maya+work@mail.example.co '])(
    'accepts %o',
    (email) => expect(emailProblem(email)).toBeNull(),
  );

  it.each(['', 'maya', 'maya@example', 'ma ya@example.com'])(
    'rejects %o',
    (email) => expect(emailProblem(email)).toContain('Write an email'),
  );
});
