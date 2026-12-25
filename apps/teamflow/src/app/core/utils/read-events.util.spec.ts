import { readEvents } from './read-events.util';

function stream(...chunks: string[]): ReadableStream<Uint8Array<ArrayBuffer>> {
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(new TextEncoder().encode(chunk));
      }
      controller.close();
    },
  });
}

async function read(...chunks: string[]) {
  const onBytes = vi.fn();
  const events = [];
  for await (const event of readEvents(stream(...chunks), onBytes)) {
    events.push(event);
  }
  return { events, onBytes };
}

describe('readEvents', () => {
  it('reads the events, also when they arrive in pieces', async () => {
    const { events } = await read(
      'id:4\ndata:{"a"',
      ':1}\n',
      '\nid: 5\ndata: {}\n\nid:6\n',
      'data:cut',
    );
    expect(events).toEqual([
      { id: '4', data: '{"a":1}' },
      { id: '5', data: '{}' },
    ]);
  });

  it('hears the comments that keep it alive, without an event', async () => {
    const { events, onBytes } = await read(':\n\n', ':\n\n');
    expect(events).toEqual([]);
    expect(onBytes).toHaveBeenCalledTimes(2);
  });
});
