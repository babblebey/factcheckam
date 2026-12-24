import { afterEach, describe, expect, it, vi } from 'vitest';
import { extractTitle, fetchPageTitle, headlineFor } from '@/lib/sources/page-title';

describe('headlineFor', () => {
  it('removes a trailing site name that matches the publisher', () => {
    expect(headlineFor('Great Wall - NASA', 'NASA')).toBe('Great Wall');
    expect(headlineFor('Can you really see it? | BBC Sky at Night Magazine', 'BBC Sky at Night Magazine')).toBe(
      'Can you really see it?',
    );
  });

  it('keeps a title whose trailing part is not the publisher', () => {
    expect(headlineFor('Plain page title | Site', 'NASA')).toBe('Plain page title | Site');
  });

  it('treats a title that is only the publisher name as no headline', () => {
    expect(headlineFor('Reddit', 'Reddit')).toBeNull();
    expect(headlineFor(null, 'Reddit')).toBeNull();
  });

  it('escapes publisher names with regex characters', () => {
    expect(headlineFor('Headline | A.B', 'A.B')).toBe('Headline');
    expect(headlineFor('Headline | AxB', 'A.B')).toBe('Headline | AxB');
  });
});

describe('extractTitle', () => {
  it('reads the full Open Graph title', () => {
    const html = `<head><meta property="og:title" content="Berkshire Hathaway denies any Bitcoin purchase"></head>`;

    expect(extractTitle(html)).toBe('Berkshire Hathaway denies any Bitcoin purchase');
  });

  it('accepts content before property and single quotes', () => {
    const html = `<meta content='Reddit post headline' property='og:title'>`;

    expect(extractTitle(html)).toBe('Reddit post headline');
  });

  it('handles apostrophes inside double-quoted content', () => {
    const html = `<meta property="og:title" content="Here's the headline">`;

    expect(extractTitle(html)).toBe("Here's the headline");
  });

  it('decodes entities and collapses whitespace', () => {
    const html = `<meta property="og:title" content="Fish &amp; Chips &#8211; &#x27;quoted&#39;  headline">`;

    expect(extractTitle(html)).toBe("Fish & Chips – 'quoted' headline");
  });

  it('falls back to the Twitter title, then the document title', () => {
    expect(extractTitle(`<meta name="twitter:title" content="Tweet headline">`)).toBe('Tweet headline');
    expect(extractTitle(`<title>Plain page title | Site</title>`)).toBe('Plain page title | Site');
  });

  it('returns null when the page has no title', () => {
    expect(extractTitle('<html><body>nothing here</body></html>')).toBeNull();
  });
});

describe('fetchPageTitle', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads the title from an HTML page', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('<meta property="og:title" content="Full headline">', {
          headers: { 'content-type': 'text/html; charset=utf-8' },
        }),
      ),
    );

    expect(await fetchPageTitle('https://news.example/story')).toBe('Full headline');
  });

  it('ignores non-HTML responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('{"title":"x"}', { headers: { 'content-type': 'application/json' } })),
    );

    expect(await fetchPageTitle('https://api.example/item')).toBeNull();
  });

  it('returns null when the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));

    expect(await fetchPageTitle('https://news.example/story')).toBeNull();
  });

  it('does not fetch local or private addresses', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    for (const url of ['http://localhost:3000/admin', 'http://127.0.0.1/', 'http://192.168.1.10/', 'http://[::1]/']) {
      expect(await fetchPageTitle(url)).toBeNull();
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
