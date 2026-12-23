# @exponentialcms/api

[![CI](https://github.com/se7enxweb/exponentialcms-api/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-api/actions/workflows/ci.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md)

The typed TypeScript client of the **feature sets** of the Exponential API contract, for applications and servers
that call an Exponential site over REST: the sets of the kernel (health, search, media, languages, SEO, URL aliases,
webhooks, accounts, users, roles, multi-site, analytics, audit, bulk content jobs, the event feed, forms, commerce,
access, navigation, relations and the trash, links, cache purge, e-mail preferences, bookmarks, comments and reviews,
JSON feeds, migrations, content as PDF, versions and editorial work, workflows, collaboration, notifications, content
classes, view resolution, the operation list) and the sets of the extensions shipped with it (see [Feature sets](#feature-sets)). It is
**generated**: `src/generated/` is written by `@exponentialcms/codegen` from the reference OpenAPI document of
Exponential main, and nothing in it is written by hand. One `fetch`, no runtime dependency.

<!-- reference:start -->
The types are generated from Exponential main at kernel commit [`fcb5b09140`](https://github.com/se7enxweb/exponential/commit/fcb5b0914067414d14b71e25ffde7b7e87f54b03), exported in the image `ghcr.io/se7enxweb/exponential@sha256:65b1377945a45b8cc1edaf5aaa58c17917bb6f71c8dc81a0598c687f6b4cfbb8`: 861 operations, schema `d1bc467fc10d` ([reference/source.json](reference/source.json)). They cover the kernel and the extensions that bring operations (`exp_app_store`, `exp_request_shield`, `expai`, `expqueue`, `expservices`, `ezjscore`, `ezstarrating`, `eztags`, `tron`, `xrowmetadata`), 45 feature sets: `access`, `account`, `ai`, `analytics`, `appstore`, `audit`, `bookmarks`, `bulk`, `cache`, `collaboration`, `commerce`, `community`, `contentclasses`, `editorial`, `events`, `export`, `feeds`, `forms`, `health`, `i18n`, `jobs`, `links`, `mailpreferences`, `media`, `meta`, `migration`, `navigation`, `notifications`, `objects`, `operations`, `ratings`, `roles`, `search`, `seo`, `services`, `shield`, `sites`, `taxonomy`, `translation`, `tron`, `urlaliases`, `users`, `view`, `webhooks`, `workflows`.
<!-- reference:end -->

> New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md) runs Exponential 6 in a container and puts a typed query on a page.

## Install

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

## Feature sets

Every set has its entry point `@exponentialcms/api/<set>` with `create<Set>Api()`; the full list with every
operation is in [docs/api-reference.md](docs/api-reference.md). A site answers a set only when it switches it on
(`rest.ini [ApiOperationSettings] EnabledSetList[]=<set>`), and the sets of an extension only where that extension
is installed and active:

| Set | Comes from |
|---|---|
| `services` | the kernel's services bridge over the ezjscore server functions (`ezjscore`, `expservices`) |
| `tron` | the kernel, for the `tron` extension's tool catalogue |
| `meta` | `xrowmetadata` |
| `taxonomy` | `eztags` |
| `jobs` | `expqueue` |
| `ai`, `translation` | `expai` |
| `appstore` | `exp_app_store` |
| `ratings` | `ezstarrating` |
| `shield` | `exp_request_shield` |
| every other set | the kernel |

Not in this package: `tickets` (the `ticketsystem` extension is not part of the Exponential image) and `newsletter`;
generate a client from a site that has them (`npx exponential-codegen --openapi <site>/api/openapi.json`).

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
| 1 | `npm run reference:fetch` (scripts/fetch-reference.mjs) runs `./console exp:api:operations:export` in a throwaway container of the nightly image of Exponential main, `ghcr.io/se7enxweb/exponential:edge` (no database, no network), after switching on the extensions that bring operations (`ezjscore`, `expservices`, `tron`, and every extension whose `settings/rest.ini.append.php` adds to `ProviderList[]`), and writes `reference/exponential-operations.openapi.json` and `reference/source.json` with the kernel commit, the image digest, the extensions and the feature sets. `--kernel <dir>` uses a kernel checkout with PHP instead, and `--kernel <dir> --activate` takes the same steps as in the image in a throwaway checkout (`composer install --no-dev`), recording the extensions |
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

The sets of the extensions:

- [The services bridge](https://github.com/se7enxweb/exponential/blob/main/doc/eng-us/headless/services-bridge.md)
- [Taxonomy (eZ Tags)](https://github.com/se7enxweb/eztags/blob/master/doc/taxonomy-api.md)
- [The jobs API (expqueue)](https://github.com/se7enxweb/expqueue/blob/main/doc/jobs-api.md)
- [The tickets API (ticketsystem)](https://github.com/se7enxweb/ticketsystem/blob/main/doc/tickets-api.md) (not in this package)
- [The App Store API (exp_app_store)](https://github.com/se7enxweb/exp_app_store/blob/main/doc/app-store-api.md)
- [The ratings API (ezstarrating)](https://github.com/se7enxweb/ezstarrating/blob/master/doc/ratings-api.md)
- [The newsletter API (cjw_newsletter)](https://github.com/se7enxweb/cjw_newsletter/blob/master/doc/newsletter-api.md) (not in this package)
- [The AI API (expai)](https://github.com/se7enxweb/expai/blob/main/doc/ai-api.md)
- [The translation API (expai)](https://github.com/se7enxweb/expai/blob/main/doc/translation-api.md)
- [The request shield API (exp_request_shield)](https://github.com/se7enxweb/exp_request_shield/blob/main/doc/api.md)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). The checks before a pull request:

```bash
npm ci
npm run generate:check && npm run typecheck && npm test && npm run build && npm run docs:check
```

## Other clients

The same contract, generated for other platforms. The contract itself is described in the
[headless guides](https://github.com/se7enxweb/exponential/tree/main/doc/eng-us/headless) and on
[eZpedia](https://ezpedia.exponential.earth/en/exp/headless).

Every client, integration, library and tool with its registry, version and status, and every platform app of the Exponential app, in one list: [exponentialcms-clients](https://github.com/se7enxweb/exponentialcms-clients).

- **TypeScript**: typed client for browsers, Node.js and edge runtimes. `npm install @exponentialcms/client-typescript` from [npm](https://www.npmjs.com/package/@exponentialcms/client-typescript), source [exponentialcms-client-typescript](https://github.com/se7enxweb/exponentialcms-client-typescript).
- **Dart and Flutter**: client for Dart and Flutter apps on every Flutter platform. `dart pub add exponentialcms_client` from [pub.dev](https://pub.dev/packages/exponentialcms_client), source [exponentialcms-client-dart](https://github.com/se7enxweb/exponentialcms-client-dart).
- **PHP**: client for PHP applications. `composer require se7enxweb/exponentialcms-client-php` from [Packagist](https://packagist.org/packages/se7enxweb/exponentialcms-client-php), source [exponentialcms-client-php](https://github.com/se7enxweb/exponentialcms-client-php).
- **Python**: client for Python, also from PyQt and PyGObject applications. `pip install exponentialcms-client` from [PyPI](https://pypi.org/project/exponentialcms-client/), source [exponentialcms-client-python](https://github.com/se7enxweb/exponentialcms-client-python).
- **Swift and Objective-C**: Swift package for Linux and Apple platforms, with an Objective-C bridge and SwiftUI examples. `.package(url: "https://github.com/se7enxweb/exponentialcms-client-swift.git", from: "0.0.3")` from [Swift Package Index](https://swiftpackageindex.com/se7enxweb/exponentialcms-client-swift), source [exponentialcms-client-swift](https://github.com/se7enxweb/exponentialcms-client-swift).
- **.NET (C#)**: client for .NET 8 and .NET Standard 2.0 (.NET Framework 4.6.2+, Unity, MAUI). `dotnet add package ExponentialCMS.Client` from [NuGet](https://www.nuget.org/packages/ExponentialCMS.Client), source [exponentialcms-client-dotnet](https://github.com/se7enxweb/exponentialcms-client-dotnet).
- **PowerShell**: module on the .NET client for Windows PowerShell 5.1 and PowerShell 7. `Install-Module ExponentialCMS` from [PowerShell Gallery](https://www.powershellgallery.com/packages/ExponentialCMS), source [exponentialcms-powershell](https://github.com/se7enxweb/exponentialcms-powershell).
- **Rust**: async client on reqwest and Tokio, with an optional blocking feature ([docs.rs](https://docs.rs/exponentialcms-client/0.0.1/exponentialcms_client/)). `cargo add exponentialcms-client` from [crates.io](https://crates.io/crates/exponentialcms-client), source [exponentialcms-client-rust](https://github.com/se7enxweb/exponentialcms-client-rust).
- **Go**: client on the standard library's net/http. `go get github.com/se7enxweb/exponentialcms-client-go@v0.0.2` from [pkg.go.dev](https://pkg.go.dev/github.com/se7enxweb/exponentialcms-client-go), source [exponentialcms-client-go](https://github.com/se7enxweb/exponentialcms-client-go).
- **Zig**: native client on std.http.Client and std.json for Zig 0.17 and 0.16. `zig fetch --save git+https://github.com/se7enxweb/exponentialcms-client-zig#v0.0.2` from [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-zig/releases), source [exponentialcms-client-zig](https://github.com/se7enxweb/exponentialcms-client-zig).
- **WebAssembly (WASI)**: WASI 0.2 component built from the Rust client on wasi-http, for wasmtime, jco (Node.js and browsers), Spin and wasmCloud. `wkg oci pull ghcr.io/se7enxweb/exponentialcms-client-wasm:0.0.2` from [GitHub Container Registry](https://github.com/se7enxweb/exponentialcms-client-wasm/pkgs/container/exponentialcms-client-wasm), source [exponentialcms-client-wasm](https://github.com/se7enxweb/exponentialcms-client-wasm).
- **Kotlin and Java**: client for Android (API 24+) and the JVM (11+). `implementation("earth.exponential:exponentialcms-client:0.0.3")` from [Maven Central](https://central.sonatype.com/artifact/earth.exponential/exponentialcms-client), source [exponentialcms-client-kotlin](https://github.com/se7enxweb/exponentialcms-client-kotlin).
- **Java**: pure Java client for Java 11+ on java.net.http and Jackson, synchronous and CompletableFuture, with a JPMS module. `implementation("earth.exponential:exponentialcms-client-java:0.0.2")` from [Maven Central](https://central.sonatype.com/artifact/earth.exponential/exponentialcms-client-java), source [exponentialcms-client-java](https://github.com/se7enxweb/exponentialcms-client-java).
- **Ruby**: client for Ruby 3.1+ on Faraday 2. `gem install exponentialcms-client` from [RubyGems](https://rubygems.org/gems/exponentialcms-client), source [exponentialcms-client-ruby](https://github.com/se7enxweb/exponentialcms-client-ruby).
- **CFML**: components for Lucee 5.4 and 6, Adobe ColdFusion 2021 to 2025 and BoxLang on cfhttp, also a ColdBox and CommandBox module. Source on GitHub; the ForgeBox release is pending, source [exponentialcms-client-cfml](https://github.com/se7enxweb/exponentialcms-client-cfml).
- **Elixir and Erlang**: client on Req and Finch with Telemetry events, and the module exponentialcms for Erlang and rebar3. `{:exponentialcms_client, "~> 0.0.2"}` from [Hex](https://hex.pm/packages/exponentialcms_client), source [exponentialcms-client-elixir](https://github.com/se7enxweb/exponentialcms-client-elixir).
- **Lua**: client for Lua 5.1 to 5.4 and LuaJIT, on OpenResty (lua-resty-http), LuaSocket and Neovim. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-lua/releases), source [exponentialcms-client-lua](https://github.com/se7enxweb/exponentialcms-client-lua).
- **Perl**: CPAN distribution for Perl 5.16 and later, on HTTP::Tiny, LWP or Mojo::UserAgent. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-perl/releases), source [exponentialcms-client-perl](https://github.com/se7enxweb/exponentialcms-client-perl).
- **Tcl**: package for Tcl 8.6 and 9, on the http and tls packages. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-tcl/releases), source [exponentialcms-client-tcl](https://github.com/se7enxweb/exponentialcms-client-tcl).
- **R**: R package on httr2, with content lists as data frames (tibbles when installed). From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-r/releases), source [exponentialcms-client-r](https://github.com/se7enxweb/exponentialcms-client-r).
- **Julia**: Julia package ExponentialCMS on HTTP.jl and JSON3, with typed results. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-julia/releases), source [exponentialcms-client-julia](https://github.com/se7enxweb/exponentialcms-client-julia).
- **D**: DUB package on Phobos (std.net.curl, std.json) for DMD and LDC on Linux, macOS and Windows. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-d/releases), source [exponentialcms-client-d](https://github.com/se7enxweb/exponentialcms-client-d).
- **Pascal**: client for Free Pascal 3.2+ and Delphi, with a Lazarus package; fphttpclient and fpjson. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-pascal/releases), source [exponentialcms-client-pascal](https://github.com/se7enxweb/exponentialcms-client-pascal).
- **Nim**: client on std/httpclient and std/json for Nim 2.2 and 2.0. `requires "https://github.com/se7enxweb/exponentialcms-client-nim#v0.0.2"` from [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-nim/releases), source [exponentialcms-client-nim](https://github.com/se7enxweb/exponentialcms-client-nim).
- **Crystal**: shard on HTTP::Client and JSON::Serializable for Crystal 1.10+, no dependencies. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-crystal/releases), source [exponentialcms-client-crystal](https://github.com/se7enxweb/exponentialcms-client-crystal).
- **Ada**: Alire crate for Ada 2012 and later on the Ada Web Server client (HTTP and HTTPS) and GNATCOLL.JSON. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-ada/releases), source [exponentialcms-client-ada](https://github.com/se7enxweb/exponentialcms-client-ada).
- **C++/Qt**: library for KDE and other Qt 5 and Qt 6 applications, built with CMake. From [GitHub releases](https://exponential.gateway.scarf.sh/exponentialcms-client-qt/releases), source [exponentialcms-client-qt](https://github.com/se7enxweb/exponentialcms-client-qt).
- **Vala/GObject**: library for GNOME applications, built with Meson. From [GitHub releases](https://exponential.gateway.scarf.sh/exponentialcms-client-vala/releases), source [exponentialcms-client-vala](https://github.com/se7enxweb/exponentialcms-client-vala).
- **Haiku**: native C++ on the Network Kit, with a HaikuPorts recipe. From [GitHub releases](https://exponential.gateway.scarf.sh/exponentialcms-client-haiku/releases), source [exponentialcms-client-haiku](https://github.com/se7enxweb/exponentialcms-client-haiku).
- **Amiga**: C89 library for AmigaOS 3.x with HTTPS through AmiSSL, also AmigaOS 4.x and MorphOS, as LHA archives. From [GitHub releases](https://exponential.gateway.scarf.sh/exponentialcms-client-amiga/releases), source [exponentialcms-client-amiga](https://github.com/se7enxweb/exponentialcms-client-amiga).
- **C++/WinRT**: header-only client for Windows 10 1809+ desktop and packaged apps, with a vcpkg port. From [GitHub releases](https://exponential.gateway.scarf.sh/exponentialcms-client-cppwinrt/releases), source [exponentialcms-client-cppwinrt](https://github.com/se7enxweb/exponentialcms-client-cppwinrt).
- **C++**: standard C++17 library on libcurl and nlohmann/json for Linux, macOS and Windows, with a CMake package, pkg-config, a vcpkg port and a Conan recipe. From [GitHub releases](https://exponential.gateway.scarf.sh/exponentialcms-client-cpp/releases), source [exponentialcms-client-cpp](https://github.com/se7enxweb/exponentialcms-client-cpp).
- **C for Windows**: WinHTTP client from Windows 7 SP1 to 11, with a legacy build for Windows 2000 to Vista. From [GitHub releases](https://exponential.gateway.scarf.sh/exponentialcms-client-win32/releases), source [exponentialcms-client-win32](https://github.com/se7enxweb/exponentialcms-client-win32).
- **C for DOS**: client for 32-bit DOS with DJGPP and Watt-32, TLS through Mbed TLS. From [GitHub releases](https://exponential.gateway.scarf.sh/exponentialcms-client-dos/releases), source [exponentialcms-client-dos](https://github.com/se7enxweb/exponentialcms-client-dos).
- **C for POSIX and embedded systems**: libexponentialcms for Linux, the BSDs, macOS and illumos (libcurl or Mbed TLS) and for ESP-IDF, Zephyr and FreeRTOS with lwIP, with expcat and the curses reader expread; the canonical copy of the shared C core. From [GitHub releases](https://exponential.gateway.scarf.sh/exponentialcms-client-c/releases), source [exponentialcms-client-c](https://github.com/se7enxweb/exponentialcms-client-c).
- **COBOL**: batch programs on fixed-length records generated from the contract: GnuCOBOL 3.x on libexponentialcms (Linux, the BSDs, macOS, Windows) and a z/OS Enterprise COBOL set on the Client Web Enablement Toolkit (HWTHTTP, HWTJSON). From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-cobol/releases), source [exponentialcms-client-cobol](https://github.com/se7enxweb/exponentialcms-client-cobol).
- **OCaml**: client on cohttp-lwt-unix and Yojson, records and variants for every schema, results with the API's problem details. Source on GitHub; the opam release is pending, source [exponentialcms-client-ocaml](https://github.com/se7enxweb/exponentialcms-client-ocaml).
- **Haskell**: client on http-client and http-client-tls with aeson records, errors as values with the API's problem details, and a replaceable transport for tests. Source on GitHub; the Hackage release is pending, source [exponentialcms-client-haskell](https://github.com/se7enxweb/exponentialcms-client-haskell).
- **F#**: records, Async and Task functions with Result errors, on top of the .NET client ExponentialCMS.Client. Source on GitHub; the NuGet release is pending, source [exponentialcms-client-fsharp](https://github.com/se7enxweb/exponentialcms-client-fsharp).
- **Scala**: client for Scala 3 and 2.13 on sttp client 4 and circe, for any sttp backend (JDK HTTP client, Futures, cats-effect, ZIO). `libraryDependencies += "earth.exponential" %% "exponentialcms-client-scala" % "0.0.2"` from [Maven Central](https://central.sonatype.com/artifact/earth.exponential/exponentialcms-client-scala_3), source [exponentialcms-client-scala](https://github.com/se7enxweb/exponentialcms-client-scala).
- **Clojure**: data-oriented client on hato (the JDK's HttpClient) and jsonista, with the contract as data, for Clojure 1.11+ on JDK 11+. Source on GitHub; the Clojars release is pending, source [exponentialcms-client-clojure](https://github.com/se7enxweb/exponentialcms-client-clojure).
- **Flutter example**: a reader app built on the Dart client, source [exponentialcms-example-flutter](https://github.com/se7enxweb/exponentialcms-example-flutter).
- **Swift server example**: a Vapor web server that renders a site and serves JSON for apps, built on the Swift client, source [exponential-swift-server](https://github.com/se7enxweb/exponential-swift-server).

### Framework integrations

- **React**: React bindings for the Exponential CMS: provider, query hook, rich text and image components. `npm install @exponentialcms/react` from [npm](https://www.npmjs.com/package/@exponentialcms/react), source [exponentialcms-react](https://github.com/se7enxweb/exponentialcms-react).
- **Next.js**: Next.js App Router integration for the Exponential CMS: revalidation by cache tags and draft previews. `npm install @exponentialcms/next` from [npm](https://www.npmjs.com/package/@exponentialcms/next), source [exponentialcms-next](https://github.com/se7enxweb/exponentialcms-next).
- **React Router and Remix**: React Router 7 (framework mode) and Remix integration for the Exponential CMS: queries in loaders with the purge tags of the page, header merging for routes, the webhook action and the draft preview loaders. `npm install @exponentialcms/react-router` from [npm](https://www.npmjs.com/package/@exponentialcms/react-router), source [exponentialcms-react-router](https://github.com/se7enxweb/exponentialcms-react-router).
- **Vue**: Vue 3 integration for the Exponential CMS: a plugin that provides the client, a query composable that follows reactive variables and drops stale answers, and rich text and image components built with render functions. `npm install @exponentialcms/vue` from [npm](https://www.npmjs.com/package/@exponentialcms/vue), source [exponentialcms-vue](https://github.com/se7enxweb/exponentialcms-vue).
- **Nuxt**: Nuxt integration for the Exponential CMS: query composable on useAsyncData and a tag index for the Nitro cache. `npm install @exponentialcms/nuxt` from [npm](https://www.npmjs.com/package/@exponentialcms/nuxt), source [exponentialcms-nuxt](https://github.com/se7enxweb/exponentialcms-nuxt).
- **Angular**: Angular integration for the Exponential CMS: the client as a provider, queries that hydrate through TransferState, the page's purge tags. `npm install @exponentialcms/angular` from [npm](https://www.npmjs.com/package/@exponentialcms/angular), source [exponentialcms-angular](https://github.com/se7enxweb/exponentialcms-angular).
- **SvelteKit**: SvelteKit integration for the Exponential CMS: queries in load functions with the page's purge tags, the webhook route and draft previews. `npm install @exponentialcms/sveltekit` from [npm](https://www.npmjs.com/package/@exponentialcms/sveltekit), source [exponentialcms-sveltekit](https://github.com/se7enxweb/exponentialcms-sveltekit).
- **Astro**: Astro integration for the Exponential CMS: content loader, webhook endpoint and cache tag header. `npm install @exponentialcms/astro` from [npm](https://www.npmjs.com/package/@exponentialcms/astro), source [exponentialcms-astro](https://github.com/se7enxweb/exponentialcms-astro).
- **SolidJS and SolidStart**: SolidJS and SolidStart integration for the Exponential CMS: a query resource that aborts stale requests and exposes cache tags, webhook and preview routes, cache-tag headers for server functions, and safe rich text and image helpers. `npm install @exponentialcms/solid` from [npm](https://www.npmjs.com/package/@exponentialcms/solid), source [exponentialcms-solid](https://github.com/se7enxweb/exponentialcms-solid).
- **Qwik City**: Qwik City integration for the Exponential CMS: queries in routeLoader$ with the purge tags of the page, the webhook end point as onPost and the draft preview routes as onGet. `npm install @exponentialcms/qwik` from [npm](https://www.npmjs.com/package/@exponentialcms/qwik), source [exponentialcms-qwik](https://github.com/se7enxweb/exponentialcms-qwik).
- **Lit**: Lit integration for the Exponential CMS: a reactive controller for queries that aborts on disconnect and drops stale answers, and rich text and image templates. `npm install @exponentialcms/lit` from [npm](https://www.npmjs.com/package/@exponentialcms/lit), source [exponentialcms-lit](https://github.com/se7enxweb/exponentialcms-lit).
- **Ember**: Ember integration for the Exponential CMS: plain-function template helpers for rich text and images, a deduplicating, tag-invalidated store for route model hooks, and live invalidation over subscriptions. `npm install @exponentialcms/ember` from [npm](https://www.npmjs.com/package/@exponentialcms/ember), source [exponentialcms-ember](https://github.com/se7enxweb/exponentialcms-ember).
- **Gatsby**: Gatsby 5 source plugin for the Exponential CMS: ExponentialContent nodes from a cursor walk that deletes nothing when it fails, explicit base types, and incremental builds through the plugin cache. `npm install @exponentialcms/gatsby` from [npm](https://www.npmjs.com/package/@exponentialcms/gatsby), source [exponentialcms-gatsby](https://github.com/se7enxweb/exponentialcms-gatsby).
- **Eleventy**: Eleventy 3 integration for the Exponential CMS: rich text and image filters, an async shortcode, global data, and collections for _data files built on a cursor walk that fails the build instead of publishing a partial site. `npm install @exponentialcms/eleventy` from [npm](https://www.npmjs.com/package/@exponentialcms/eleventy), source [exponentialcms-eleventy](https://github.com/se7enxweb/exponentialcms-eleventy).
- **Docusaurus**: Docusaurus 3 integration for the Exponential CMS: a plugin that loads content into global data, and an exporter that writes Markdown docs with escaped frontmatter and MDX-safe bodies, removing only files it wrote, after a complete walk. `npm install @exponentialcms/docusaurus` from [npm](https://www.npmjs.com/package/@exponentialcms/docusaurus), source [exponentialcms-docusaurus](https://github.com/se7enxweb/exponentialcms-docusaurus).
- **VitePress**: VitePress integration for the Exponential CMS: data loaders for *.data.ts files and dynamic route paths with rich text as Markdown that VitePress's Vue compiler cannot misread, built on a cursor walk that fails the build when incomplete. `npm install @exponentialcms/vitepress` from [npm](https://www.npmjs.com/package/@exponentialcms/vitepress), source [exponentialcms-vitepress](https://github.com/se7enxweb/exponentialcms-vitepress).
- **Deno Fresh**: Fresh 2 (Deno) integration for the Exponential CMS: a middleware with a query function on ctx.state that tags responses with the purge tags of every answer, the webhook handler and the draft preview handlers. `npm install @exponentialcms/deno-fresh` from [npm](https://www.npmjs.com/package/@exponentialcms/deno-fresh), source [exponentialcms-deno-fresh](https://github.com/se7enxweb/exponentialcms-deno-fresh).
- **Web components**: Framework-free custom elements for the Exponential CMS: <exp-node> fills a template with the text of a node, <exp-richtext> renders rich text safely and <exp-image> renders an image alias. `npm install @exponentialcms/web-components` from [npm](https://www.npmjs.com/package/@exponentialcms/web-components), source [exponentialcms-web-components](https://github.com/se7enxweb/exponentialcms-web-components).
- **Expo and React Native**: Expo and React Native bindings for the Exponential CMS: native rich text, image sources and secure-store auth. `npm install @exponentialcms/expo` from [npm](https://www.npmjs.com/package/@exponentialcms/expo), source [exponentialcms-expo](https://github.com/se7enxweb/exponentialcms-expo).
- **Electron**: Electron integration for the Exponential CMS: the client and its API key stay in the main process, renderers run named operations of an allow-list over IPC, and the key is stored encrypted with safeStorage. `npm install @exponentialcms/electron` from [npm](https://www.npmjs.com/package/@exponentialcms/electron), source [exponentialcms-electron](https://github.com/se7enxweb/exponentialcms-electron).
- **Tauri**: Tauri integration for the Exponential CMS: the web view's client sends requests through a Tauri command that adds the API key from the OS keyring on the Rust side, so the key never reaches the web view. `npm install @exponentialcms/tauri` from [npm](https://www.npmjs.com/package/@exponentialcms/tauri), source [exponentialcms-tauri](https://github.com/se7enxweb/exponentialcms-tauri).
- **Edge runtimes**: Edge runtime integration for the Exponential CMS (Cloudflare Workers, Vercel and Netlify edge functions, Deno Deploy): the webhook fetch handler, query answers cached in the Cache API by purge tag, and tag purges for Cloudflare and Netlify. `npm install @exponentialcms/edge` from [npm](https://www.npmjs.com/package/@exponentialcms/edge), source [exponentialcms-edge](https://github.com/se7enxweb/exponentialcms-edge).
- **Node servers**: Node server integration for the Exponential CMS: the webhook route that drops cached pages on content changes, draft previews and CDN cache tags for Express, Fastify, Hono and NestJS, on shared raw-body and Web Request helpers. `npm install @exponentialcms/node` from [npm](https://www.npmjs.com/package/@exponentialcms/node), source [exponentialcms-node](https://github.com/se7enxweb/exponentialcms-node).

### Libraries and tooling

- **GraphQL client**: Typed, dependency-free TypeScript client for the Exponential CMS GraphQL API. `npm install @exponentialcms/client` from [npm](https://www.npmjs.com/package/@exponentialcms/client), source [exponentialcms-client](https://github.com/se7enxweb/exponentialcms-client).
- **Feature-set API client** (this repo): The typed client of the Exponential feature sets, generated from the kernel's reference OpenAPI document. `npm install @exponentialcms/api` from [npm](https://www.npmjs.com/package/@exponentialcms/api), source [exponentialcms-api](https://github.com/se7enxweb/exponentialcms-api).
- **Code generator**: TypeScript types for the content classes of an Exponential CMS siteaccess. `npm install @exponentialcms/codegen` from [npm](https://www.npmjs.com/package/@exponentialcms/codegen), source [exponentialcms-codegen](https://github.com/se7enxweb/exponentialcms-codegen).
- **Field types**: Field value types and mutation value formats of the Exponential CMS GraphQL API. `npm install @exponentialcms/datatypes` from [npm](https://www.npmjs.com/package/@exponentialcms/datatypes), source [exponentialcms-datatypes](https://github.com/se7enxweb/exponentialcms-datatypes).
- **Query builder**: A typed query builder for the Exponential CMS GraphQL API. `npm install @exponentialcms/query` from [npm](https://www.npmjs.com/package/@exponentialcms/query), source [exponentialcms-query](https://github.com/se7enxweb/exponentialcms-query).
- **Mutations**: Typed mutations of the Exponential CMS GraphQL API. `npm install @exponentialcms/write` from [npm](https://www.npmjs.com/package/@exponentialcms/write), source [exponentialcms-write](https://github.com/se7enxweb/exponentialcms-write).
- **Rich text**: The rich text of the Exponential CMS as a typed tree, rendered to HTML, text or Markdown. `npm install @exponentialcms/richtext` from [npm](https://www.npmjs.com/package/@exponentialcms/richtext), source [exponentialcms-richtext](https://github.com/se7enxweb/exponentialcms-richtext).
- **Forms**: Forms of an Exponential site (information collection) for any front end: per-class form definitions, Zod and Valibot schemas generated from the content classes, validation by the kernel's own rules, submit with typed errors, a honeypot and idempotency keys, and adapters for React, Vue, Solid and Qwik. `npm install @exponentialcms/forms` from [npm](https://www.npmjs.com/package/@exponentialcms/forms), source [exponentialcms-forms](https://github.com/se7enxweb/exponentialcms-forms).
- **Sign-in (OAuth and OpenID Connect)**: Sign users of an Exponential site, or any OpenID Connect provider, into apps: authorization code with PKCE where the site's own web form does login and two-step sign-in, single-flight token refresh, a browser redirect flow, a back end for front end with an encrypted HttpOnly cookie, and id_token validation with JWKS. `npm install @exponentialcms/auth` from [npm](https://www.npmjs.com/package/@exponentialcms/auth), source [exponentialcms-auth](https://github.com/se7enxweb/exponentialcms-auth).
- **Live updates**: Live updates for front ends of an Exponential site: one shared SSE or WebSocket connection per tab or per browser, resumed with Last-Event-ID, and cache-tag invalidation that refetches exactly the queries an event made stale, with adapters for React, Vue, TanStack Query, SWR, Next.js, Nuxt and SvelteKit and a server relay for back ends fo. `npm install @exponentialcms/realtime` from [npm](https://www.npmjs.com/package/@exponentialcms/realtime), source [exponentialcms-realtime](https://github.com/se7enxweb/exponentialcms-realtime).
- **Commerce**: The shop of an Exponential site for any front end: exact money with the kernel's rounding, VAT per country, prices of ezprice and ezmultiprice fields, a basket, checkout, order and business-customer client over the proposed shop API, a back end for front end that keeps the basket token on the server and never trusts client totals, and Rea. `npm install @exponentialcms/commerce` from [npm](https://www.npmjs.com/package/@exponentialcms/commerce), source [exponentialcms-commerce](https://github.com/se7enxweb/exponentialcms-commerce).
- **Exponential Layouts**: Exponential Layouts (the page builder of the Exponential CMS) in React, Vue, Svelte and Astro: a typed layout, zone and block model, a block registry, zone linking and cache tags; and a click-to-edit overlay that writes drafts, updates the preview over postMessage without a reload, and publishes with a separate Publish button. `npm install @exponentialcms/layouts` from [npm](https://www.npmjs.com/package/@exponentialcms/layouts), source [exponentialcms-layouts](https://github.com/se7enxweb/exponentialcms-layouts).
- **Mock API**: An in-memory mock of Exponential's GraphQL API for unit and end-to-end tests: real GraphQL execution against the site's schema, fixture and generated content, mutations, cache tags, persisted queries, keys, faults, subscriptions and signed webhooks, with a fetch and an HTTP server. `npm install @exponentialcms/mock` from [npm](https://www.npmjs.com/package/@exponentialcms/mock), source [exponentialcms-mock](https://github.com/se7enxweb/exponentialcms-mock).
- **Developer tools**: Developer tools for the Exponential CMS TypeScript SDK, without a browser extension: a client middleware that records each request (cache tags, schema hash, request id, cache state, rate limit, error codes), an overlay element for development, and the exponential-devtools command line. `npm install @exponentialcms/devtools` from [npm](https://www.npmjs.com/package/@exponentialcms/devtools), source [exponentialcms-devtools](https://github.com/se7enxweb/exponentialcms-devtools).
- **AI agent tools**: Typed tools for AI agents on the Exponential CMS: read tools, Exponential Tron's tools and their types, adapters for the Vercel AI SDK, LangChain.js and Mastra. `npm install @exponentialcms/ai-tools` from [npm](https://www.npmjs.com/package/@exponentialcms/ai-tools), source [exponentialcms-ai-tools](https://github.com/se7enxweb/exponentialcms-ai-tools).
- **Shared CI**: the shared CI of the @exponentialcms TypeScript packages: the reusable package workflow, the cross-repository version and type sync check, and the internal pin updates, source [exponentialcms-ci](https://github.com/se7enxweb/exponentialcms-ci).

### Tools

- **Command line and shells**: `exp`, the content tree as a file system, with an interactive shell and completion for bash, zsh and fish. `pipx install exponentialcms-cli` from [PyPI](https://pypi.org/project/exponentialcms-cli/), source [exponentialcms-cli](https://github.com/se7enxweb/exponentialcms-cli).
- **DuckDB extension**: table functions exp_children, exp_search, exp_content, exp_resolve and exp_classes, with filter pushdown, paging and secrets. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-duckdb/releases), source [exponentialcms-duckdb](https://github.com/se7enxweb/exponentialcms-duckdb).
- **PostgreSQL foreign data wrapper**: foreign tables exp_locations, exp_content and exp_search, IMPORT FOREIGN SCHEMA per content class, qual and LIMIT pushdown. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-pg-fdw/releases), source [exponentialcms-pg-fdw](https://github.com/se7enxweb/exponentialcms-pg-fdw).
- **Exponential Edge (Swift web front end)**: a Vapor server in front of one Exponential installation or a cluster: SSR with Leaf, static pages renewed by the publish webhook, API and GraphQL routes, image aliases, preview, Valkey/Redis cache, failover between backend nodes. `docker pull ghcr.io/se7enxweb/exponential-edge:0.1.0` from [GitHub Container Registry](https://github.com/se7enxweb/exponential-edge/pkgs/container/exponential-edge), source [exponential-edge](https://github.com/se7enxweb/exponential-edge).
- **The Exponential app**: read, edit and administer any Exponential site; eight apps from one specification: Flutter, the web (PWA), SwiftUI, WinUI 3, Qt for KDE, GTK for GNOME, Jetpack Compose and Haiku. From [GitHub releases](https://github.com/se7enxweb/exponential-app/releases), source [exponential-app](https://github.com/se7enxweb/exponential-app).
- **fork-exponential**: forks the official Exponential repositories into a GitHub organization or user account, keeps the forks in sync and reports how far each is ahead or behind; a PHP 8.0 to 8.6 command line tool. From [Packagist](https://packagist.org/packages/se7enxweb/fork-exponential), source [fork-exponential](https://github.com/se7enxweb/fork-exponential).

<img referrerpolicy="no-referrer-when-downgrade" src="https://static.scarf.sh/a.png?x-pxid=869297bb-1dda-405a-a9e2-5536a4422dde" alt="" />

## License

Available under the MIT License, the GNU Lesser General Public License v2.1 or later, or the GNU General Public
License v2.0 or later, at your choice: `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`.

Copyright (c) 2026 7x (se7enx.com); Copyright (C) Exponential Foundation and 7x. See [LICENSING.md](LICENSING.md)
and the license texts [LICENSE-MIT](LICENSE-MIT), [LICENSE-LGPL-2.1-or-later](LICENSE-LGPL-2.1-or-later) and
[LICENSE-GPL-2.0-or-later](LICENSE-GPL-2.0-or-later).
