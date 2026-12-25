import { TestBed } from '@angular/core/testing';
import { AuthService } from '../auth/auth.service';
import { LiveChange, LiveService } from './live.service';

const EVENTS = '/api/v1/projects/7/events';

/** An open connection that the test writes to. */
function connection(status = 200) {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({
    start: (c) => void (controller = c),
  });
  return {
    response: new Response(status === 200 ? body : null, { status }),
    write: (text: string) => controller.enqueue(new TextEncoder().encode(text)),
    drop: () => controller.error(new Error('lost')),
    end: () => controller.close(),
  };
}

describe('LiveService', () => {
  const fetchMock = vi.fn<typeof fetch>();
  const expireSession = vi.fn();
  const changes: LiveChange[] = [];

  function follow() {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: AuthService,
          useValue: { token: () => 'a-token', expireSession },
        },
      ],
    });
    return TestBed.inject(LiveService).follow(7, (c) => changes.push(c));
  }

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
    expireSession.mockReset();
    changes.length = 0;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('sends the token in a header, never in the address', () => {
    fetchMock.mockResolvedValue(connection().response);
    const stop = follow();
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(EVENTS);
    expect(options?.headers).toEqual({ Authorization: 'Bearer a-token' });
    stop();
    expect(options?.signal?.aborted).toBe(true);
  });

  it('tells each change, and connects again when it drops', async () => {
    const first = connection();
    const second = connection();
    fetchMock
      .mockResolvedValueOnce(first.response)
      .mockResolvedValueOnce(second.response);
    const stop = follow();
    first.write('id:3\ndata:{}\n\nid:4\ndata:{"storyId":12}\n\n');
    await vi.advanceTimersByTimeAsync(0);
    first.drop();
    await vi.advanceTimersByTimeAsync(1_000);
    second.write('id:9\ndata:{}\n\n');
    await vi.advanceTimersByTimeAsync(0);

    expect(changes).toEqual([
      { id: 3, storyId: null },
      { id: 4, storyId: 12 },
      { id: 9, storyId: null },
    ]);
    stop();
  });

  it('leaves a connection that stays silent for a minute', async () => {
    fetchMock.mockImplementation(
      (_, options) =>
        new Promise((_, reject) =>
          options?.signal?.addEventListener('abort', () =>
            reject(new Error('aborted')),
          ),
        ),
    );
    const stop = follow();
    await vi.advanceTimersByTimeAsync(59_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(3_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    stop();
  });

  it('waits longer each time the server does not answer', async () => {
    fetchMock.mockRejectedValue(new Error('no network'));
    const stop = follow();
    await vi.advanceTimersByTimeAsync(60_000);
    // 1 + 2 + 4 + 8 + 16 + 30 seconds at most, and half of that at least.
    expect(fetchMock.mock.calls.length).toBeGreaterThanOrEqual(6);
    expect(fetchMock.mock.calls.length).toBeLessThanOrEqual(8);
    stop();
  });

  it.each([
    [401, 1],
    [403, 0],
    [404, 0],
  ])('does not insist after a %i', async (status, expired) => {
    fetchMock.mockResolvedValue(connection(status).response);
    follow();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(expireSession).toHaveBeenCalledTimes(expired);
  });
});
