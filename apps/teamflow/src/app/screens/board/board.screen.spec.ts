import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { BoardScreen } from './board.screen';
import { Story } from '../../core/models/story.model';

const STORY: Story = {
  id: 1,
  projectId: 1,
  assigneeId: null,
  title: 'Auth flow',
  description: null,
  status: 'TODO',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

function openBoard() {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  const fixture = TestBed.createComponent(BoardScreen);
  const page = fixture.nativeElement as HTMLElement;
  const backend = TestBed.inject(HttpTestingController);

  return {
    page,
    async answer(status: number, body: Story[] | null) {
      fixture.detectChanges();
      backend
        .expectOne('/api/stories?projectId=1')
        .flush(body, { status, statusText: 'x' });
      await fixture.whenStable();
    },
  };
}

describe('BoardScreen', () => {
  it('shows the stories', async () => {
    const { page, answer } = openBoard();
    await answer(200, [STORY]);
    expect(page.textContent).toContain('Auth flow');
  });

  it('shows an empty board only when the project has no stories', async () => {
    const { page, answer } = openBoard();
    await answer(200, []);
    expect(page.querySelectorAll('.board__empty')).toHaveLength(3);
    expect(page.querySelector('[role=alert]')).toBeNull();
  });

  it('shows an error instead of an empty board, and retries', async () => {
    const { page, answer } = openBoard();
    await answer(500, null);
    expect(page.querySelector('[role=alert]')?.textContent).toContain(
      'Could not load the board.',
    );
    expect(page.querySelector('.board')).toBeNull();

    page.querySelector('button')?.click();
    await answer(200, [STORY]);
    expect(page.textContent).toContain('Auth flow');
  });
});
