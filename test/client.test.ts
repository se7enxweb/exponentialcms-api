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
  assert.ok(count > 100, `${count} operations`);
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
  const answer = await api.searchQuery({ q: 'soup', limit: 2 });
  assert.equal(seen[0], 'https://www.example.com/api/content/v1/search/query?q=soup&limit=2');
  assert.equal((answer as unknown as { data: { node_id: number } }).data.node_id, 2);
});

test('each feature set has its own entry point with only its operations', async () => {
  const health = await import('../src/generated/health.js');
  const search = await import('../src/generated/search.js');
  const api = health.createHealthApi({ baseUrl: 'https://www.example.com' }) as unknown as Record<string, unknown>;
  assert.deepEqual(Object.keys(api).sort(), [...health.HEALTH_OPERATIONS].sort());
  assert.ok(!('searchQuery' in api));
  assert.ok(search.SEARCH_OPERATIONS.includes('searchQuery'));
});

test('the README and reference/source.json state the kernel commit the reference document came from', () => {
  const source = JSON.parse(readFileSync(new URL('../../reference/source.json', import.meta.url), 'utf8')) as {
    kernel: { commit: string };
    image: { digest: string } | null;
    schemaHash: string;
  };
  assert.match(source.kernel.commit, /^[0-9a-f]{40}$/);
  assert.equal(source.schemaHash, reference.info['x-exponential-schema-hash']);
  const readme = readFileSync(new URL('../../README.md', import.meta.url), 'utf8');
  const block = /<!-- reference:start -->([\s\S]*?)<!-- reference:end -->/.exec(readme)?.[1] ?? '';
  assert.ok(block.includes(source.kernel.commit), 'the README names another kernel commit: run npm run reference:fetch');
  assert.ok(block.includes(source.schemaHash));
  if (source.image) assert.ok(block.includes(source.image.digest.replace(/^.*@/, '')));
});
