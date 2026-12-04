import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContentApi, SCHEMA_HASH } from '../src/index.js';

const reference = JSON.parse(readFileSync(new URL('../../reference/exponential-operations.openapi.json', import.meta.url), 'utf8')) as {
  info: { 'x-exponential-schema-hash': string };
  paths: Record<string, Record<string, { operationId?: string }>>;
};

test('every GET operation of the reference document is a method of the client', () => {
  const api = createContentApi({ baseUrl: 'https://www.example.com', fetch: async () => new Response('{}') }) as unknown as Record<string, unknown>;
  let count = 0;
  for (const item of Object.values(reference.paths)) {
    const id = item['get']?.operationId;
    if (!id) continue;
    assert.equal(typeof api[id], 'function', id);
    count++;
  }
  assert.ok(count > 700, `${count} operations`);
});

test('the client was generated from the reference document', () => {
  assert.equal(SCHEMA_HASH, reference.info['x-exponential-schema-hash']);
});

test('a call goes to the content API path with typed query parameters', async () => {
  const seen: string[] = [];
  const api = createContentApi({
    baseUrl: 'https://www.example.com',
    fetch: async (url: string | URL | Request) => {
      seen.push(String(url));
      return new Response('{"data":{"node_id":2},"meta":{}}', { headers: { 'Content-Type': 'application/json' } });
    },
  });
  const answer = await api.servicesExpnodeGet({ nodeId: 2 });
  assert.equal(seen[0], 'https://www.example.com/api/content/v1/services/expnode/get?nodeId=2');
  assert.equal((answer.data as { node_id: number }).node_id, 2);
});

test('each feature set has its own entry point with only its operations', async () => {
  const health = await import('../src/generated/health.js');
  const services = await import('../src/generated/services.js');
  const api = health.createHealthApi({ baseUrl: 'https://www.example.com' }) as unknown as Record<string, unknown>;
  assert.deepEqual(Object.keys(api).sort(), [...health.HEALTH_OPERATIONS].sort());
  assert.ok(!('servicesExpnodeGet' in api));
  assert.ok(services.SERVICES_OPERATIONS.length > 690);
});
