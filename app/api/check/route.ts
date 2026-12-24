import { NextResponse } from 'next/server';
import { checkText } from '@/lib/claims/check';
import type { CheckEvent } from '@/lib/events';
import { checkRequestSchema } from '@/lib/schemas';
import { serpApiSearch } from '@/lib/search/serpapi';

// Several LLM and search calls run per request, so allow more time than the default.
export const maxDuration = 60;

export async function POST(request: Request) {
  const body = await request.json().catch(() => undefined);
  if (body === undefined) {
    return NextResponse.json({ error: 'Request body must be JSON.' }, { status: 400 });
  }

  const parsed = checkRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request.' }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: CheckEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));

      try {
        const report = await checkText(parsed.data.text, serpApiSearch, send);
        send({ event: 'report', report });
      } catch (error) {
        console.error('Fact check failed', error);
        send({ event: 'error', error: 'Fact check failed. Please try again.' });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' },
  });
}
