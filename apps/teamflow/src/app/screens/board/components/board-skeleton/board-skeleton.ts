import { Component } from '@angular/core';

/** The shape of the board while it loads. */
@Component({
  selector: 'app-board-skeleton',
  template: `<span class="ds-visually-hidden" role="status"
      >Loading the board…</span
    >
    <div class="board-skeleton__header" aria-hidden="true"></div>
    <div class="board-skeleton" aria-hidden="true">
      @for (cards of columns; track $index) {
        <div class="board-skeleton__column">
          <span class="board-skeleton__label"></span>
          @for (card of cards; track $index) {
            <div class="board-skeleton__card">
              <span
                class="board-skeleton__line board-skeleton__line--short"
              ></span>
              <span class="board-skeleton__line"></span>
              <span class="board-skeleton__line"></span>
            </div>
          }
        </div>
      }
    </div>`,
  styleUrl: './board-skeleton.scss',
})
export class BoardSkeleton {
  protected readonly columns = [Array(3), Array(1), Array(2)];
}
