# @exponentialcms/api

[![CI](https://github.com/se7enxweb/exponentialcms-api/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-api/actions/workflows/ci.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md) ![npm: not published yet](https://img.shields.io/badge/npm-not%20published%20yet-lightgrey)

The typed TypeScript client of every **feature set** of the Exponential API contract: health, search, media, languages, SEO and routing, taxonomy (eZ Tags), webhooks, accounts, multi-site, analytics, audit, bulk content jobs, jobs, newsletter sign-up, help desk tickets, the App Store, the event feed, forms, commerce, access (what may I do), navigation, relations and the trash, cache purge, e-mail preferences, bookmarks, comments and reviews, JSON feeds, the state of the migrations, content as PDF, star ratings, versions and approvals, notifications, Exponential Intelligence, the tron tool catalogue, the services bridge
(about 700 ezjscore server functions a site may opt in to), the operation list, and every set that follows. It is
**generated**: `src/generated/` is written by `@exponentialcms/codegen` from the kernel's reference OpenAPI
document, and nothing in it is written by hand.

> Not on npm yet. Install it from GitHub: `npm install github:se7enxweb/exponentialcms-api`.

> New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md) runs Exponential 6 in a container and puts a typed query on a page.

## Use

```ts
import { createContentApi } from '@exponentialcms/api';

const api = createContentApi({ baseUrl: 'https://www.example.com', apiKey: process.env.EXPONENTIAL_API_KEY });

const ready = await api.healthReady();                         // { status: 'ok', checks: [...] }
const node = await api.servicesExpnodeGet({ nodeId: 2 });      // { data: ServicesNode, meta }
const children = await api.servicesExpnodeChildren({ nodeId: 2, limit: 10 });
const operations = await api.operationsList({ set: 'health' });
```

A site answers only the sets it switched on (`rest.ini [ApiOperationSettings] EnabledSetList[]`) and only the
operations the request may call; a call of anything else answers 404 or 403 (`ExponentialApiError`). To get a client
with exactly what one site serves, generate it from that site instead:

```bash
npx exponential-codegen --openapi https://www.example.com/api/openapi.json --out src/exponential.ts
```

## How it is made

| Step | What |
|---|---|
| 1 | `./console exp:api:operations:export --output=exponential-operations.openapi.json` on an installation with every shipped extension: the core document plus the operations of every available provider |
| 2 | the file is committed as `reference/exponential-operations.openapi.json` |
| 3 | `npm run generate` writes `src/generated/` with `@exponentialcms/codegen --openapi --split-by-set`: `index.ts` (everything) and a module per feature set |
| 4 | CI: `npm run generate:check` fails when the committed client differs from the reference document |

The reference document is also exported as `@exponentialcms/api/reference.openapi.json`.

Every feature set has its own entry point with a client of only its operations:

```ts
import { createHealthApi } from '@exponentialcms/api/health';
import { createServicesApi } from '@exponentialcms/api/services';
import { createTronApi } from '@exponentialcms/api/tron';
import { createSearchApi } from '@exponentialcms/api/search';
import { createMediaApi } from '@exponentialcms/api/media';

const health = createHealthApi({ baseUrl: 'https://www.example.com' });
await health.healthReady();

const tron = createTronApi({ baseUrl: 'https://www.example.com', apiKey: process.env.EXPONENTIAL_API_KEY });
const { hash, tools } = await tron.tronTools({ write: false });   // tron's tools the key may run, with JSON Schemas

const search = createSearchApi({ baseUrl: 'https://www.example.com' });
const { hits, facets } = await search.searchQuery({ q: 'fitness', sort: 'published', facets: ['class'] });

const media = createMediaApi({ baseUrl: 'https://www.example.com' });
const { srcset, focalPoint } = await media.mediaImage({ contentId: 99, attribute: 'image', aliases: ['small', 'large'] });
```

Writes (POST, PUT, PATCH, DELETE operations) are methods too, their JSON body's properties as named parameters; the
reference document holds reads only today, because a site opts in to writes itself.

## Documentation

- [Feature sets: operations on the contract](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/feature-sets.md)
- [The services bridge](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/services-bridge.md)
- [Health and status](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/health-and-status.md)
- [The tron tool catalogue](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/tron-tools.md)
- [Search](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/search.md)
- [Media](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/media.md)
- [Languages (i18n)](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/i18n.md)
- [SEO and routing](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/seo-and-routing.md)
- [Taxonomy (eZ Tags)](https://github.com/se7enxweb/eztags/blob/master/doc/taxonomy-api.md)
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
- [The jobs API (expqueue)](https://github.com/se7enxweb/expqueue/blob/main/doc/jobs-api.md)
- [The tickets API (ticketsystem)](https://github.com/se7enxweb/ticketsystem/blob/main/doc/tickets-api.md)
- [The App Store API (exp_app_store)](https://github.com/se7enxweb/exp_app_store/blob/main/doc/app-store-api.md)
- [The ratings API (ezstarrating)](https://github.com/se7enxweb/ezstarrating/blob/master/doc/ratings-api.md)
- [Page meta data (xrowmetadata)](https://github.com/se7enxweb/xrowmetadata/blob/master/doc/meta-api.md)
- [The newsletter API (cjw_newsletter)](https://github.com/se7enxweb/cjw_newsletter/blob/master/doc/newsletter-api.md)
- [The AI API (expai)](https://github.com/se7enxweb/expai/blob/main/doc/ai-api.md)
- [The translation API (expai)](https://github.com/se7enxweb/expai/blob/main/doc/translation-api.md)
- [The request shield API (exp_request_shield)](https://github.com/se7enxweb/exp_request_shield/blob/main/doc/api.md)

## License

Available under the MIT License, the GNU Lesser General Public License v2.1 or later, or the GNU General Public
License v2.0 or later, at your choice: `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`.

Copyright (c) 2026 7x (se7enx.com); Copyright (C) Exponential Foundation and 7x. See [LICENSING.md](LICENSING.md)
and the license texts [LICENSE-MIT](LICENSE-MIT), [LICENSE-LGPL-2.1-or-later](LICENSE-LGPL-2.1-or-later) and
[LICENSE-GPL-2.0-or-later](LICENSE-GPL-2.0-or-later).
