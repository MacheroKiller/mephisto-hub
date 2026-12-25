import { HttpStatusCode } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { API } from '../../constants/api.constant';
import { readEvents } from '../../utils/read-events.util';
import { AuthService } from '../auth/auth.service';

export interface LiveChange {
  /** They only grow inside a project. */
  id: number;
  /** Null right after connecting, when any story may have changed. */
  storyId: number | null;
}

// The server writes something every 25 seconds.
const SILENCE_MS = 60_000;
const FIRST_WAIT_MS = 1_000;
const LONGEST_WAIT_MS = 30_000;

/** Tells what other people and programs change while a project is open. */
@Service()
export class LiveService {
  private readonly authService = inject(AuthService);

  /** Connects, and connects again when it drops, until the returned call. */
  follow(
    projectId: number,
    onChange: (change: LiveChange) => void,
  ): () => void {
    const stop = new AbortController();
    void this.run(projectId, onChange, stop.signal);
    return () => stop.abort();
  }

  private async run(
    projectId: number,
    onChange: (change: LiveChange) => void,
    stop: AbortSignal,
  ): Promise<void> {
    let failures = 0;
    while (!stop.aborted) {
      const token = this.authService.token();
      if (!token) return;
      let status: number | null = null;
      try {
        status = await this.connect(projectId, token, stop, (change) => {
          failures = 0;
          onChange(change);
        });
      } catch {
        // Without network, or the connection dropped.
      }
      if (stop.aborted) return;
      if (status === HttpStatusCode.Unauthorized) {
        this.authService.expireSession(token);
        return;
      }
      // Not a member any more, or a server without this address.
      if (
        status === HttpStatusCode.Forbidden ||
        status === HttpStatusCode.NotFound
      ) {
        return;
      }

      // At random, so not every board comes back at once after a restart.
      const wait = Math.min(FIRST_WAIT_MS * 2 ** failures, LONGEST_WAIT_MS);
      await new Promise((done) =>
        setTimeout(done, wait * (0.5 + Math.random() / 2)),
      );
      failures++;
    }
  }

  /** Lasts as long as the connection, and answers its status. */
  private async connect(
    projectId: number,
    token: string,
    stop: AbortSignal,
    onChange: (change: LiveChange) => void,
  ): Promise<number> {
    // A computer that wakes up can keep a connection that is already dead.
    const silence = new AbortController();
    const listen = () => setTimeout(() => silence.abort(), SILENCE_MS);
    let timer = listen();
    try {
      const response = await fetch(`${API}/projects/${projectId}/events`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.any([stop, silence.signal]),
      });
      if (!response.ok || !response.body) return response.status;

      const onBytes = () => {
        clearTimeout(timer);
        timer = listen();
      };
      for await (const { id, data } of readEvents(response.body, onBytes)) {
        const { storyId = null } = JSON.parse(data) as Partial<LiveChange>;
        onChange({ id: Number(id), storyId });
      }
      return response.status;
    } finally {
      clearTimeout(timer);
    }
  }
}
