import { Component, ElementRef, input, viewChild } from '@angular/core';

// A page has several, and each one is read by its own title.
let count = 0;

/** Asks before something that is hard to take back. */
@Component({
  selector: 'app-confirm-modal',
  template: `<dialog
    #dialog
    class="confirm"
    [attr.aria-labelledby]="id + '-title'"
    [attr.aria-describedby]="id + '-text'"
    (close)="onClose()"
  >
    <form class="confirm__form" method="dialog">
      <h2 class="confirm__title" [id]="id + '-title'">
        {{ heading() }}
      </h2>
      <span class="confirm__text" [id]="id + '-text'"><ng-content /></span>
      <div class="confirm__actions">
        <button class="tf-button" value="cancel">Cancel</button>
        <button class="tf-button tf-button--primary" value="confirm">
          {{ confirmLabel() }}
        </button>
      </div>
    </form>
  </dialog>`,
  styleUrl: './confirm.modal.scss',
})
export class ConfirmModal {
  protected readonly id = `confirm-${count++}`;

  readonly heading = input.required<string>();
  readonly confirmLabel = input.required<string>();

  private readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  private answer = Promise.resolve(false);
  private resolve?: (isConfirmed: boolean) => void;

  /** True when the user confirms; false when they cancel or press Escape. */
  ask(): Promise<boolean> {
    const dialog = this.dialog().nativeElement;
    // Already asking: everyone waits for the same answer.
    if (dialog.open) return this.answer;
    // It has just closed, and its event is still on the way.
    this.settle();

    this.answer = new Promise((resolve) => (this.resolve = resolve));
    // It keeps the answer of the last time, and Escape does not write one.
    dialog.returnValue = '';
    dialog.showModal();
    return this.answer;
  }

  protected onClose(): void {
    // The event of the last time can arrive when it is asking again.
    if (!this.dialog().nativeElement.open) this.settle();
  }

  private settle(): void {
    this.resolve?.(this.dialog().nativeElement.returnValue === 'confirm');
    this.resolve = undefined;
  }
}
