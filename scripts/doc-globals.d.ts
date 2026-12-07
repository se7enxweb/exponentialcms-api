// Ambient names the documentation's code blocks may use without setting them up first (scripts/check-doc-blocks.mjs
// type-checks every block with this file). Each stands for something your own application has.
import type { createContentApi } from '@exponentialcms/api';

declare global {
  /** A client of your site, as `createContentApi({ baseUrl, apiKey })` makes it. */
  const api: ReturnType<typeof createContentApi>;
}

export {};
