import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { CreatedToken as Created } from '../../models/token.model';
import { CopyBox } from '../copy-box/copy-box';

/** The new token, the only time that it can be seen, and how to use it. */
@Component({
  selector: 'app-created-token',
  imports: [CopyBox],
  templateUrl: './created-token.html',
  styleUrl: './created-token.scss',
})
export class CreatedToken {
  readonly created = input.required<Created>();
  readonly done = output();

  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');

  protected readonly isAssistant = computed(
    () => this.created().details.kind === 'ASSISTANT',
  );

  // Everything works as it is, with the address of this same site.
  protected readonly mcpUrl = `${location.origin}/api/mcp`;
  protected readonly header = computed(
    () => `Authorization: Bearer ${this.created().token}`,
  );
  /** For every folder: without the scope, it would only work in the current one. */
  protected readonly command = computed(
    () => `claude mcp add --transport http --scope user teamflow \\
  ${this.mcpUrl} \\
  --header "${this.header()}"`,
  );
  protected readonly example = computed(
    () => `curl "${location.origin}/api/v1/stories?assignee=me" \\
  -H "${this.header()}"`,
  );

  constructor() {
    afterNextRender(() => this.title().nativeElement.focus());
  }
}
