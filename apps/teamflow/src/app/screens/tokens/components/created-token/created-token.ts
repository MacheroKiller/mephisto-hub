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

  /** Something that works as it is, with the address of this same site. */
  protected readonly example = computed(
    () => `curl "${location.origin}/api/v1/stories?assignee=me" \\
  -H "Authorization: Bearer ${this.created().token}"`,
  );

  constructor() {
    afterNextRender(() => this.title().nativeElement.focus());
  }
}
