import {
  Component,
  computed,
  ElementRef,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { Icon } from '@mephisto-hub/design-system-ui';

type CopyState = 'idle' | 'copied' | 'failed';

/** A text to take somewhere else, with its button. */
@Component({
  selector: 'app-copy-box',
  imports: [Icon],
  template: `<div class="copy-box__top">
      <span class="copy-box__label">{{ label() }}</span>
      <button
        class="tf-button tf-button--quiet"
        type="button"
        [attr.aria-label]="'Copy: ' + label()"
        (click)="copy()"
      >
        <app-icon name="content-copy" [size]="18" />
        {{ state() === 'copied' ? 'Copied' : 'Copy' }}
      </button>
    </div>
    <pre class="copy-box__text" #content>{{ text() }}</pre>
    <span
      class="copy-box__status"
      role="status"
      [class.ds-visually-hidden]="state() !== 'failed'"
      >{{ message() }}</span
    >`,
  styleUrl: './copy-box.scss',
})
export class CopyBox {
  readonly label = input.required<string>();
  readonly text = input.required<string>();

  private readonly content =
    viewChild.required<ElementRef<HTMLElement>>('content');

  protected readonly state = linkedSignal<string, CopyState>({
    source: this.text,
    computation: () => 'idle',
  });
  protected readonly message = computed(() => {
    if (this.state() === 'copied') return `${this.label()} copied`;
    return this.state() === 'failed'
      ? 'The browser did not let us copy it. It is selected: copy it yourself.'
      : '';
  });

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.text());
      this.state.set('copied');
    } catch {
      getSelection()?.selectAllChildren(this.content().nativeElement);
      this.state.set('failed');
    }
  }
}
