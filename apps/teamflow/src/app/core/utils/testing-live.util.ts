import { LiveChange, LiveService } from '../services/live/live.service';

/** What the server tells to an open list, decided by the test. */
export class TestLive implements Pick<LiveService, 'follow'> {
  private tell?: (change: LiveChange) => void;
  /** The project that the list follows. */
  projectId: number | null = null;

  follow(projectId: number, onChange: (change: LiveChange) => void) {
    this.projectId = projectId;
    this.tell = onChange;
    return () => {
      this.projectId = null;
      this.tell = undefined;
    };
  }

  change(id: number, storyId: number | null = null): void {
    this.tell?.({ id, storyId });
  }
}
