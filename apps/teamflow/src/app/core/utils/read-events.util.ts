export interface ServerEvent {
  id: string;
  data: string;
}

/**
 * The events of a `text/event-stream`. The browser has `EventSource` for this,
 * but it cannot send the token in a header, and in the address it would end in
 * the logs. `onBytes` also hears the comments that keep the stream alive.
 */
export async function* readEvents(
  body: ReadableStream<Uint8Array<ArrayBuffer>>,
  onBytes: () => void,
): AsyncGenerator<ServerEvent> {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    onBytes();
    const blocks = (text + value).split(/\r?\n\r?\n/);
    // The last one may still be incomplete.
    text = blocks.pop() ?? '';
    for (const block of blocks) {
      const event = parse(block);
      if (event) yield event;
    }
  }
}

/** Null for a comment. */
function parse(block: string): ServerEvent | null {
  const event: ServerEvent = { id: '', data: '' };
  for (const line of block.split(/\r?\n/)) {
    const [, name, value] = line.match(/^(id|data): ?(.*)$/) ?? [];
    if (name) event[name as keyof ServerEvent] = value;
  }
  return event.data ? event : null;
}
