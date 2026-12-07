// Runtime cases of @exponentialcms/api: run by exponentialcms-ci's runtime matrix in Node.js, Bun, Deno and workerd
// against its echo server, with the built package and nothing but each runtime's own fetch, AbortSignal and JSON.
//
// The echo server has no content API; its GraphQL end point answers any method with what it received (the
// siteaccess, whether an Authorization header came) and obeys X-Echo-Delay and X-Echo-Status. A base URL that ends in
// `/api/graphql?route=/api/content/v1` keeps the client from adding /api/content/v1 itself and puts the operation's
// path into the query string, so every call reaches that end point over real HTTP.
/* global AbortSignal */
import { API_VERSION, ExponentialApiError, SCHEMA_HASH, createContentApi } from '../../dist/esm/index.js';
import { createHealthApi } from '../../dist/esm/generated/health.js';

const echo = (base, options = {}) => createContentApi({ baseUrl: `${base}/api/graphql?route=/api/content/v1`, ...options });

export default [
  {
    name: 'a GET operation sends the API key and the siteaccess over the runtime\'s fetch and answers the JSON',
    async run({ base, assert }) {
      await fetch(`${base}/log/reset`, { method: 'POST' });
      const api = echo(base, { apiKey: 'expk_runtime_test', siteaccess: 'site' });
      const answer = await api.healthReady();
      assert.equal(answer.data.echo.authorization, 'present');
      assert.equal(answer.data.echo.siteaccess, 'site');
      const log = await (await fetch(`${base}/log`)).json();
      assert.deepEqual(log.map((r) => [r.method, r.path]), [['GET', '/api/graphql']]);
    },
  },
  {
    name: 'without an API key no Authorization header is sent; a feature set client works the same',
    async run({ base, assert }) {
      const health = createHealthApi({ baseUrl: `${base}/api/graphql?route=/api/content/v1` });
      const answer = await health.healthLive();
      assert.equal(answer.data.echo.authorization, null);
      assert.ok(SCHEMA_HASH.length > 0 && API_VERSION.endsWith(SCHEMA_HASH));
    },
  },
  {
    name: 'a write operation is a JSON request with its method',
    async run({ base, assert }) {
      await fetch(`${base}/log/reset`, { method: 'POST' });
      const api = echo(base, { apiKey: 'expk_runtime_test' });
      const answer = await api.accountApiKeysCreate({ name: 'runtime', scopes: ['graphql:read'], days: 1 });
      assert.equal(answer.data.echo.authorization, 'present');
      const log = await (await fetch(`${base}/log`)).json();
      assert.deepEqual(log.map((r) => [r.method, r.contentType]), [['POST', 'application/json']]);
    },
  },
  {
    name: 'AbortSignal.timeout() stops a slow answer',
    async run({ base, assert }) {
      const api = echo(base, { headers: { 'X-Echo-Delay': '3000' } });
      const started = Date.now();
      await assert.rejects(() => api.healthReady(undefined, { signal: AbortSignal.timeout(150) }), (e) => !(e instanceof ExponentialApiError));
      assert.ok(Date.now() - started < 2500, 'the signal did not stop the request in time');
    },
  },
  {
    name: 'an error status is an ExponentialApiError with the status, the URL and the problem body',
    async run({ base, assert }) {
      const api = echo(base, { headers: { 'X-Echo-Status': '503' } });
      const error = await assert.rejects(() => api.healthReady(), (e) => e instanceof ExponentialApiError);
      assert.equal(error.status, 503);
      assert.match(error.url, /\/api\/content\/v1\/health\/ready$/);
      assert.ok(error.problem !== null, 'the JSON body is kept as the problem');
    },
  },
  {
    name: 'a path parameter is required before anything is sent',
    async run({ base, assert }) {
      const api = echo(base);
      await assert.rejects(() => api.accountApiKeysRevoke({ id: undefined }), (e) => e instanceof TypeError && /id is required/.test(e.message));
    },
  },
];
