/**
 * @exponentialcms/api: the typed client of the Exponential feature sets, generated from the kernel's reference OpenAPI
 * document (reference/exponential-operations.openapi.json, written by `./console exp:api:operations:export`).
 *
 * ```ts
 * import { createContentApi } from '@exponentialcms/api';
 * const api = createContentApi({ baseUrl: 'https://www.example.com' });
 * const ready = await api.healthReady();
 * const found = await api.searchQuery({ q: 'soup', limit: 5 });
 * ```
 *
 * Nothing in src/generated is written by hand; `npm run generate` writes it again.
 */
export * from './generated/index.js';
