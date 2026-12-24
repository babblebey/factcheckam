const TIMEOUT_MS = 4000;
// Titles sit in the document head, so reading the first 128 KB is enough.
const MAX_BYTES = 128 * 1024;
const USER_AGENT = 'Mozilla/5.0 (compatible; Factcheckam/1.0)';

const NAMED_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

const clean = (text: string) => text.replace(/\s+/g, ' ').trim();

function decodeEntities(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body: string) => {
    if (body[0] === '#') {
      const code = body[1].toLowerCase() === 'x' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

function attribute(tag: string, name: string) {
  const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'));
  return match ? (match[1] ?? match[2]) : undefined;
}

// Reads the page's own headline: Open Graph, then Twitter card, then the <title> tag.
export function extractTitle(html: string): string | null {
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  const meta = (key: string) => {
    for (const tag of metaTags) {
      if (attribute(tag, 'property') === key || attribute(tag, 'name') === key) {
        const content = attribute(tag, 'content');
        if (content) return content;
      }
    }
    return undefined;
  };

  const candidates = [meta('og:title'), meta('twitter:title'), html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]];
  for (const candidate of candidates) {
    const title = candidate && clean(decodeEntities(candidate));
    if (title) return title;
  }
  return null;
}

// Blocks local and private addresses so a cited URL can't be used to reach the server's own network.
// This checks the hostname only, not the IP it resolves to.
function isPublicHttpUrl(url: URL) {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;

  const host = url.hostname;
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) return false;
  if (host.startsWith('[')) return false;
  if (/^(0|10|127|169\.254)\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host)) {
    return false;
  }
  return true;
}

async function readHead(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) return '';

  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
  }
  await reader.cancel();

  return Buffer.concat(chunks).subarray(0, MAX_BYTES).toString('utf8');
}

// Returns null when the page can't be read, so the caller can keep the search title instead.
export async function fetchPageTitle(url: string): Promise<string | null> {
  let target: URL;
  try {
    target = new URL(url);
  } catch {
    return null;
  }
  if (!isPublicHttpUrl(target)) return null;

  try {
    const response = await fetch(target, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xhtml+xml' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: 'no-store',
    });

    const type = response.headers.get('content-type') ?? '';
    if (!response.ok || !/text\/html|application\/xhtml\+xml/.test(type)) {
      await response.body?.cancel();
      return null;
    }

    return extractTitle(await readHead(response));
  } catch {
    return null;
  }
}

// The headline without a trailing " | Publisher" or " - Publisher", since the row already shows the publisher.
// A page titled only with the publisher's name is generic, so it gives no headline.
export function headlineFor(pageTitle: string | null, publisher: string): string | null {
  if (!pageTitle) return null;

  const escaped = publisher.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const headline = pageTitle.replace(new RegExp(`\\s[|\\-–—]\\s*${escaped}$`, 'i'), '').trim();
  if (!headline || headline.toLowerCase() === publisher.toLowerCase()) return null;

  return headline;
}
