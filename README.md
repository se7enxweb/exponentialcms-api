# @exponentialcms/api

The typed TypeScript client of every **feature set** of the Exponential API contract: health, the tron tool catalogue, the services bridge
(about 700 ezjscore server functions a site may opt in to), the operation list, and every set that follows. It is
**generated**: `src/generated/` is written by `@exponentialcms/codegen` from the kernel's reference OpenAPI
document, and nothing in it is written by hand.

> Not on npm yet. Install it from GitHub: `npm install github:se7enxweb/exponentialcms-api`.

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

const health = createHealthApi({ baseUrl: 'https://www.example.com' });
await health.healthReady();

const tron = createTronApi({ baseUrl: 'https://www.example.com', apiKey: process.env.EXPONENTIAL_API_KEY });
const { hash, tools } = await tron.tronTools({ write: false });   // tron's tools the key may run, with JSON Schemas
```

Writes (POST, PUT, PATCH, DELETE operations) are methods too, their JSON body's properties as named parameters; the
reference document holds reads only today, because a site opts in to writes itself.

## Documentation

- [Feature sets: operations on the contract](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/feature-sets.md)
- [The services bridge](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/services-bridge.md)
- [Health and status](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/health-and-status.md)
- [The tron tool catalogue](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/tron-tools.md)

## License

GPL-2.0-or-later.
