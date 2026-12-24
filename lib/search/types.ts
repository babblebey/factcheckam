export type SearchResult = {
  title: string;
  url: string;
  snippet: string;
};

export type SearchOptions = {
  news?: boolean;
  countryCode?: string;
};

// Any SERP provider can be used by implementing this function.
export type SearchFn = (query: string, options?: SearchOptions) => Promise<SearchResult[]>;
