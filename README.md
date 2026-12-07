# @exponentialcms/api

[![CI](https://github.com/se7enxweb/exponentialcms-api/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-api/actions/workflows/ci.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md)

The typed TypeScript client of the **feature sets** of the Exponential API contract that a default installation
exposes, for applications and servers that call an Exponential site over REST: health, search, media, languages, SEO,
URL aliases, webhooks, accounts, users, roles, multi-site, analytics, audit, bulk content jobs, the event feed, forms,
commerce, access (what may I do), navigation, relations and the trash, links, cache purge, e-mail preferences,
bookmarks, comments and reviews, JSON feeds, migrations, content as PDF, versions and editorial work, workflows,
collaboration, notifications, content classes, page meta data, the tron tool catalogue and the operation list. It is
**generated**: `src/generated/` is written by `@exponentialcms/codegen` from the reference OpenAPI document of
Exponential main, and nothing in it is written by hand. One `fetch`, no runtime dependency. The sets of extensions a
default installation does not switch on (the services bridge, taxonomy, jobs, tickets, the App Store, ratings, the
newsletter, Exponential Intelligence, translation, the request shield) are not in it: generate a client of your own
site's document for those (see below).

<!-- reference:start -->
The types are generated from Exponential main at kernel commit [`1d3b3accb9`](https://github.com/se7enxweb/exponential/commit/1d3b3accb9b1fc71d54b07dc253dadefd5b84798), exported in the image `ghcr.io/se7enxweb/exponential@sha256:5b5aecea9869b6c8d21c46a66e87e1084a42d6bd9d50348eafa8e7e8d61960c7`: 191 operations, schema `2418302f1656` ([reference/source.json](reference/source.json)). They cover what a default installation exposes, 36 feature sets: `access`, `account`, `analytics`, `audit`, `bookmarks`, `bulk`, `cache`, `collaboration`, `commerce`, `community`, `contentclasses`, `editorial`, `events`, `export`, `feeds`, `forms`, `health`, `i18n`, `links`, `mailpreferences`, `media`, `meta`, `migration`, `navigation`, `notifications`, `objects`, `operations`, `roles`, `search`, `seo`, `sites`, `tron`, `urlaliases`, `users`, `webhooks`, `workflows`.
<!-- reference:end -->

> New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md) runs Exponential 6 in a container and puts a typed query on a page.

## Install

> Not on npm yet: until the first release, install it from GitHub: `npm i github:se7enxweb/exponentialcms-api`.

```bash
npm i @exponentialcms/api
```

No peer dependencies. Node.js 20 or later, or any runtime with a standard `fetch` (see
[Runtime compatibility](#runtime-compatibility)). The site needs Exponential 6.0.15 or later (main) with the content
API and the feature sets you call switched on: `rest.ini [ApiOperationSettings] EnabledSetList[]` (for example
`EnabledSetList[]=health`, `EnabledSetList[]=search`, `EnabledSetList[]=forms`).

## Quick start

```ts
import { createContentApi, ExponentialApiError } from '@exponentialcms/api';

const api = createContentApi({ baseUrl: 'https://www.example.com', apiKey: process.env['EXPONENTIAL_API_KEY'] ?? '' });

const ready = await api.healthReady();                                  // the readiness checks
const operations = await api.operationsList({ set: 'health' });         // what the site serves of a set
try {
  await api.searchQuery({ q: 'fitness', limit: 5 }, { signal: AbortSignal.timeout(5_000) });
} catch (error) {
  if (error instanceof ExponentialApiError && error.status === 404) console.log('the search set is switched off');
}
console.log(ready, operations);
```

Every feature set has its own entry point with a client of only its operations, so a bundle holds only what it uses:

```ts
import { createHealthApi } from '@exponentialcms/api/health';
import { createTronApi } from '@exponentialcms/api/tron';

const health = createHealthApi({ baseUrl: 'https://www.example.com' });
await health.healthReady();

const tron = createTronApi({ baseUrl: 'https://www.example.com', apiKey: process.env['EXPONENTIAL_API_KEY'] ?? '' });
const { tools } = await tron.tronTools({ write: false });   // tron's tools the key may run, with JSON Schemas
console.log(tools.length);
```

A site answers only the sets it switched on and only the operations the request may call; anything else answers
404 or 403 (`ExponentialApiError`). To get a client of exactly what one site serves, generate it from that site:

```bash
npx exponential-codegen --openapi https://www.example.com/api/openapi.json --out src/exponential.ts
```

## API reference

[docs/api-reference.md](docs/api-reference.md) lists every operation by feature set, with its HTTP method and path,
its parameters and its answer type. It is generated from `src/generated/` by `npm run docs:api`, and CI checks it is
current (`npm run docs:check`). The main exports:

| Export | Entry point | What |
|---|---|---|
| `createContentApi(options)` | `@exponentialcms/api` | a client with every operation of every set |
| `create<Set>Api(options)`, `<SET>_OPERATIONS` | `@exponentialcms/api/<set>` | a client of one feature set, and its operation names |
| `ExponentialApiError` | both | the error of an answer that is not 2xx |
| `SCHEMA_HASH`, `API_VERSION` | `@exponentialcms/api` | the schema the client was generated from |
| the answer types (`HealthReady`, `SearchResult` ...) | `@exponentialcms/api` | interfaces of every answer |
| `reference.openapi.json` | `@exponentialcms/api/reference.openapi.json` | the reference document itself |

## Configuration

`createContentApi(options)` and every `create<Set>Api(options)` take `ContentApiOptions`:

| Option | Type | Default | Description |
|---|---|---|---|
| `baseUrl` | `string` | `''` | the site (`https://www.example.com`) or the API itself (`https://www.example.com/api/content/v1`) |
| `apiKey` | `string` | none | a personal API key or an OAuth token, sent as `Authorization: Bearer` |
| `siteaccess` | `string` | the site's default | sent as `X-Siteaccess` |
| `imageAliases` | `string[]` | none | the image aliases of every request (`imageAliases`) |
| `fetch` | `(input: string, init: RequestInit) => Promise<Response>` | `globalThis.fetch` | the fetch to call (a mock, a fetch with a proxy) |
| `headers` | `Record<string, string>` | none | sent with every request |
| `onSchemaDrift` | `(serverHash: string, generatedHash: string) => void` | none | called once when the site answers with another schema hash (`X-Exponential-Schema`) than `SCHEMA_HASH`: generate again |

Each method takes its parameters as one object, and `CallOptions` as its second argument:

| Option | Type | Default | Description |
|---|---|---|---|
| `signal` | `AbortSignal` | none | stops the request (`AbortSignal.timeout(ms)` for a timeout) |
| `headers` | `Record<string, string>` | none | sent with this request |

## Errors

| Error | When |
|---|---|
| `ExponentialApiError` | the site answered a status that is not 2xx: `status`, `url`, and `problem` (the `application/problem+json` body, RFC 9457, or `null`). 404: the set is switched off or the operation is unknown; 403: the request may not call it; 401: the key is missing or wrong |
| `TypeError` | a required path parameter is missing or empty (before anything is sent) |
| the `fetch` errors | the network failed, or the `signal` aborted (`AbortError`, `TimeoutError`), passed on unchanged |
| `SyntaxError` | a 2xx answer that is not JSON |

The client never retries: an operation may change something. Retry reads yourself where it makes sense.

## Runtime compatibility

| Runtime | Supported | Tested in CI |
|---|---|---|
| Node.js | 20, 22, 24 | yes (unit tests; runtime cases on 22) |
| Bun | 1.x | yes (runtime cases, Bun 1.4) |
| Deno | 2.x | yes (runtime cases, Deno 2.9) |
| Cloudflare Workers (workerd) | current | yes (runtime cases in workerd through Miniflare) |
| Vercel / Netlify edge, Deno Deploy | current | not tested in CI (the same standard `fetch` and `AbortSignal` as workerd and Deno) |
| Browsers | current Chrome, Firefox, Safari, Edge | not tested in CI (standard `fetch` only; the site needs CORS for your origin) |
| Module formats | ESM and CommonJS, both typed | yes (publint, arethetypeswrong) |
| Exponential | 6.0.15 or later (main) | the reference document is compared with Exponential main every day |

The runtime cases ([test/runtime/cases.mjs](test/runtime/cases.mjs)) send real requests with an API key and a
siteaccess, stop a slow answer with an `AbortSignal`, and turn an error status into `ExponentialApiError`, in each
runtime.

## Security

- **API keys stay on the server.** A key acts as its user. Never put a key that may write, or that reads more than the
  public may, into a browser bundle; a browser app reads anonymously (no `apiKey`) or through your own server.
- Writes (`POST`, `PUT`, `PATCH`, `DELETE` operations) are methods like reads; a site opts in to them itself, per set
  and per role. Give a writing key only to the server code that needs it.
- The site decides: every call runs with the key's rights, and a set that is switched off answers 404.
- The client sends the key only to `baseUrl`, as `Authorization: Bearer`; it does not log, store or follow anything
  else. Use `https`.

## How it is made

| Step | What |
|---|---|
| 1 | `npm run reference:fetch` (scripts/fetch-reference.mjs) runs `./console exp:api:operations:export` in a throwaway container of the nightly image of Exponential main, `ghcr.io/se7enxweb/exponential:edge` (no database, no network) with the image's own settings, so the document holds what a default installation exposes, and writes `reference/exponential-operations.openapi.json` and `reference/source.json` with the kernel commit, the image digest and the feature sets it holds. `--kernel <dir>` uses a kernel checkout with PHP instead |
| 2 | `npm run generate` writes `src/generated/` with `@exponentialcms/codegen --openapi --split-by-set`: `index.ts` (everything) and a module per feature set; `npm run docs:api` writes the API reference |
| 3 | CI, on every push: `npm run generate:check` fails when the committed client differs from the committed document |
| 4 | CI, every day, on every push and by hand: the reference job fetches the document from Exponential main the same way and fails when it differs from the committed one, with the commands that update it |

To regenerate:

```bash
npm run reference:fetch && npm run generate && npm run build && npm test && npm run docs:api
```

## Related packages

- [@exponentialcms/codegen](https://github.com/se7enxweb/exponentialcms-codegen): the generator of this client, and of a client of one site's own document
- [@exponentialcms/client](https://github.com/se7enxweb/exponentialcms-client): the GraphQL client of the content API
- [@exponentialcms/ai-tools](https://github.com/se7enxweb/exponentialcms-ai-tools): tron's tools for AI agents
- [@exponentialcms/forms](https://github.com/se7enxweb/exponentialcms-forms), [@exponentialcms/commerce](https://github.com/se7enxweb/exponentialcms-commerce): front-end helpers of the forms and commerce sets
- [create-exponentialcms](https://github.com/se7enxweb/create-exponentialcms): a new site and front end in one command

## Documentation

- [API reference](docs/api-reference.md): every operation, generated
- [CHANGELOG.md](CHANGELOG.md)
- Exponential itself: [doc.exponential.earth](https://doc.exponential.earth/) and
  [github.com/se7enxweb/exponential](https://github.com/se7enxweb/exponential)

The feature sets, in the Exponential documentation:

- [Feature sets: operations on the contract](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/feature-sets.md)
- [Health and status](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/health-and-status.md)
- [The tron tool catalogue](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/tron-tools.md)
- [Search](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/search.md)
- [Media](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/media.md)
- [Languages (i18n)](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/i18n.md)
- [SEO and routing](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/seo-and-routing.md)
- [The webhooks API](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/webhooks-api.md)
- [Accounts (self-service)](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/accounts.md)
- [Multi-site](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/multi-site.md)
- [Analytics and audit](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/analytics-and-audit.md)
- [Bulk operations and content jobs](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/bulk-and-jobs.md)
- [The event feed](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/events-feed.md)
- [Forms](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/forms.md)
- [Commerce](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/commerce.md)
- [Access: what may I do?](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/access.md)
- [Navigation](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/navigation.md)
- [Relations, states, sections and the trash](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/objects.md)
- [Cache: state and purge](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/cache.md)
- [E-mail preferences and consent](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/mail-preferences.md)
- [Bookmarks](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/bookmarks.md)
- [Community: comments, reviews, polls](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/community.md)
- [Feeds as JSON Feed](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/feeds.md)
- [Migrations and job events](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/bulk-and-jobs.md)
- [Content as PDF](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/pdf-export.md)
- [Versions and editorial work](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/versions-and-editorial.md)
- [Notifications](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/notifications.md)
- [Page meta data (xrowmetadata)](https://github.com/se7enxweb/xrowmetadata/blob/master/doc/meta-api.md)

The sets of extensions, not in this package (generate a client from a site that switches them on):

- [The services bridge](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/services-bridge.md)
- [Taxonomy (eZ Tags)](https://github.com/se7enxweb/eztags/blob/master/doc/taxonomy-api.md)
- [The jobs API (expqueue)](https://github.com/se7enxweb/expqueue/blob/main/doc/jobs-api.md)
- [The tickets API (ticketsystem)](https://github.com/se7enxweb/ticketsystem/blob/main/doc/tickets-api.md)
- [The App Store API (exp_app_store)](https://github.com/se7enxweb/exp_app_store/blob/main/doc/app-store-api.md)
- [The ratings API (ezstarrating)](https://github.com/se7enxweb/ezstarrating/blob/master/doc/ratings-api.md)
- [The newsletter API (cjw_newsletter)](https://github.com/se7enxweb/cjw_newsletter/blob/master/doc/newsletter-api.md)
- [The AI API (expai)](https://github.com/se7enxweb/expai/blob/main/doc/ai-api.md)
- [The translation API (expai)](https://github.com/se7enxweb/expai/blob/main/doc/translation-api.md)
- [The request shield API (exp_request_shield)](https://github.com/se7enxweb/exp_request_shield/blob/main/doc/api.md)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). The checks before a pull request:

```bash
npm ci
npm run generate:check && npm run typecheck && npm test && npm run build && npm run docs:check
```

## License

Available under the MIT License, the GNU Lesser General Public License v2.1 or later, or the GNU General Public
License v2.0 or later, at your choice: `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`.

Copyright (c) 2026 7x (se7enx.com); Copyright (C) Exponential Foundation and 7x. See [LICENSING.md](LICENSING.md)
and the license texts [LICENSE-MIT](LICENSE-MIT), [LICENSE-LGPL-2.1-or-later](LICENSE-LGPL-2.1-or-later) and
[LICENSE-GPL-2.0-or-later](LICENSE-GPL-2.0-or-later).
