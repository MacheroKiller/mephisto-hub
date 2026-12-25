import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@mephisto-hub/design-system-ui';
import { TEAMFLOW_ICONS } from '../../core/constants/icons.constant';
import { testPage } from '../../core/utils/testing-page.util';
import { PersonalToken } from './models/token.model';
import { TokensScreen } from './tokens.screen';

const LIST = '/api/v1/tokens?size=100';
const VALUE = 'tf_pat_3nJ0c5kq8Yv2LmR7tWb1ZdXs6HpQf4UgAe9iOoN_x9Qe';

function testToken(values: Partial<PersonalToken> = {}): PersonalToken {
  return {
    id: 7,
    kind: 'PROGRAM',
    name: 'Weekly report',
    hint: 'tf_pat_…x9Qe',
    scope: 'READ',
    createdAt: '2026-01-10T12:00:00Z',
    expiresAt: '2099-04-10T12:00:00Z',
    lastUsedAt: null,
    ...values,
  };
}

function setUp() {
  // jsdom has no modal dialogs.
  HTMLDialogElement.prototype.showModal = vi.fn();
  HTMLDialogElement.prototype.close = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideIcons(TEAMFLOW_ICONS),
    ],
  });
  const fixture = TestBed.createComponent(TokensScreen);
  document.body.append(fixture.nativeElement);
  const page = fixture.nativeElement as HTMLElement;

  const settle = async () => {
    for (let i = 0; i < 3; i++) await new Promise((done) => setTimeout(done));
  };
  return {
    page,
    settle,
    async answer(
      method: string,
      url: string,
      body: object | null,
      status = 200,
    ) {
      const request = await vi.waitFor(() =>
        TestBed.inject(HttpTestingController).expectOne({ method, url }),
      );
      request.flush(body, { status, statusText: 'x' });
      await settle();
      return request.request;
    },
    async create(name: string) {
      const input = page.querySelector<HTMLInputElement>('#token-name');
      if (!input) throw new Error('There is no field for the name');
      input.value = name;
      input.dispatchEvent(new Event('input'));
      page.querySelector('dialog form')?.dispatchEvent(new Event('submit'));
      await settle();
    },
    async revoke(isConfirmed: boolean) {
      page.querySelector<HTMLElement>('[aria-label^=Revoke]')?.click();
      await settle();
      const dialog = page.querySelector<HTMLDialogElement>('dialog.confirm');
      if (!dialog) throw new Error('It did not ask');
      dialog.returnValue = isConfirmed ? 'confirm' : 'cancel';
      dialog.dispatchEvent(new Event('close'));
      await settle();
    },
  };
}

describe('TokensScreen', () => {
  it('tells each token apart and marks the expired one', async () => {
    const { page, answer, settle } = setUp();
    await settle();
    expect(page.textContent).toContain('Loading your tokens');
    await answer(
      'GET',
      LIST,
      testPage([
        testToken({ scope: 'READ_WRITE', lastUsedAt: '2026-02-01T12:00:00Z' }),
        testToken({ id: 8, name: 'Old', expiresAt: '2026-01-11T12:00:00Z' }),
      ]),
    );

    const [first, second] = page.querySelectorAll('li');
    expect(first.textContent).toContain('tf_pat_…x9Qe');
    expect(first.textContent).toContain('Read and write');
    expect(first.textContent).toContain('Last used Feb 1, 2026');
    expect(first.textContent).toContain('Expires Apr 10, 2099');
    expect(second.textContent).toContain('Expired Jan 11, 2026');
    expect(second.textContent).toContain('Never used');
    expect(page.textContent).toContain('2 tokens');
  });

  it('shows the new token once, with an example that works', async () => {
    const { page, answer, create, settle } = setUp();
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    await answer('GET', LIST, testPage([]));
    expect(page.textContent).toContain('You have no tokens');

    await create('  Weekly report ');
    const request = await answer('POST', '/api/v1/tokens', {
      token: VALUE,
      details: testToken(),
    });
    expect(request.body).toEqual({
      name: 'Weekly report',
      kind: 'PROGRAM',
      scope: 'READ',
      expiresInDays: 90,
    });

    const [token, example] = page.querySelectorAll('pre');
    expect(token.textContent).toBe(VALUE);
    expect(example.textContent).toBe(
      `curl "${location.origin}/api/v1/stories?assignee=me" \\\n` +
        `  -H "Authorization: Bearer ${VALUE}"`,
    );
    page.querySelector<HTMLElement>('app-copy-box button')?.click();
    await settle();
    expect(writeText).toHaveBeenCalledWith(VALUE);
    expect(page.textContent).toContain('Your token copied');

    page.querySelector<HTMLElement>('.created-token__done')?.click();
    await settle();
    expect(page.textContent).not.toContain(VALUE);
    expect(page.querySelectorAll('app-token-row')).toHaveLength(1);
    vi.unstubAllGlobals();
  });

  it('asks for a name, and says why it could not create it', async () => {
    const { page, answer, create } = setUp();
    await answer('GET', LIST, testPage([]));

    await create('   ');
    TestBed.inject(HttpTestingController).expectNone('/api/v1/tokens');
    expect(page.textContent).toContain('Enter a name');

    await create('Another');
    await answer('POST', '/api/v1/tokens', null, 409);
    expect(page.textContent).toContain('You have too many tokens');
  });

  it('revokes only after asking', async () => {
    const { page, answer, revoke } = setUp();
    await answer('GET', LIST, testPage([testToken()]));

    await revoke(false);
    TestBed.inject(HttpTestingController).expectNone('/api/v1/tokens/7');

    await revoke(true);
    await answer('DELETE', '/api/v1/tokens/7', null, 204);
    expect(page.textContent).toContain('Weekly report was revoked');
    expect(page.textContent).toContain('You have no tokens');
  });

  it('keeps the token when it could not revoke it', async () => {
    const { page, answer, revoke } = setUp();
    await answer('GET', LIST, testPage([testToken()]));
    await revoke(true);
    await answer('DELETE', '/api/v1/tokens/7', null, 500);
    expect(page.textContent).toContain('It still works');
    expect(page.querySelectorAll('app-token-row')).toHaveLength(1);
  });

  it('a failure is not an empty list', async () => {
    const { page, answer, settle } = setUp();
    await answer('GET', LIST, null, 500);
    expect(page.textContent).toContain('Could not load your tokens');
    expect(page.textContent).not.toContain('You have no tokens');

    [...page.querySelectorAll('button')]
      .find((button) => button.textContent?.trim() === 'Retry')
      ?.click();
    await settle();
    await answer('GET', LIST, testPage([testToken()]));
    expect(page.querySelectorAll('app-token-row')).toHaveLength(1);
  });
});
