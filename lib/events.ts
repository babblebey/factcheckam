import type { Report } from '@/lib/schemas';

// The check route streams these as newline-delimited JSON.
export type CheckEvent =
  | { event: 'claims'; count: number }
  | { event: 'verified'; completed: number; total: number }
  | { event: 'report'; report: Report }
  | { event: 'error'; error: string };

export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<CheckEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      if (line.trim()) yield JSON.parse(line) as CheckEvent;
    }
  }

  if (buffer.trim()) yield JSON.parse(buffer) as CheckEvent;
}
