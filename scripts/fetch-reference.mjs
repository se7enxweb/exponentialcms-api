#!/usr/bin/env node
// Obtains the reference OpenAPI document of the feature sets from Exponential main, the same way every time, and
// writes it to reference/exponential-operations.openapi.json with reference/source.json, which records where it came
// from (the kernel commit and the container image digest). `npm run generate` then writes src/generated/ from it.
//
//   node scripts/fetch-reference.mjs                 the nightly image of main, ghcr.io/se7enxweb/exponential:edge
//   node scripts/fetch-reference.mjs --image <ref>   another image (a tag or name@sha256:...)
//   node scripts/fetch-reference.mjs --kernel <dir>  a checkout of the kernel with its Composer dependencies and PHP
//   ... --kernel <dir> --activate                    a throwaway checkout: switch on the extensions as in the image
//   node scripts/fetch-reference.mjs --check         fetch, compare with the committed document, write nothing
//   node scripts/fetch-reference.mjs --record        write source.json and the README line even when the document is unchanged
//
// The document is what `./console exp:api:operations:export` writes (kernel: bin/php/expapioperationsexport.php):
// the core document of the content API with the operations of every provider that is available, switched on or not.
// It needs no database. With an image, the command runs inside a throwaway container of it (docker, no network), after
// switching on the extensions that bring operations: ezjscore, expservices and tron (the services bridge and the tron
// set) and every extension of the image whose settings/rest.ini.append.php adds to [ApiOperationSettings]
// ProviderList[] (a fresh image ships them installed but not active). source.json records the extensions and the sets.
// With --kernel, the checkout's own settings decide which extensions are active; with --activate as well, the same
// steps as in the image switch them on (they overwrite the checkout's settings/override/site.ini.append.php, so use
// a throwaway checkout, `composer install --no-dev` as the image's) and source.json records them. The image does not carry its
// commit, so the kernel commit is the head of the image workflow's run on main that built it (GitHub API; set
// GITHUB_TOKEN for a higher rate limit). With --check the exit code is 1 when the document differs (CI drift check).
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const REFERENCE = 'reference/exponential-operations.openapi.json';
const SOURCE = 'reference/source.json';
const KERNEL_REPOSITORY = 'se7enxweb/exponential';
const IMAGE_WORKFLOW = 'docker.yml';
const DEFAULT_IMAGE = process.env.EXP_KERNEL_IMAGE ?? 'ghcr.io/se7enxweb/exponential:edge';
const EXPORT = ['bin/php/expapioperationsexport.php'];
// run inside the image: switch on the extensions that bring operations, rebuild the caches and autoloads, export
const IN_IMAGE = `set -e
extensions="ezjscore expservices tron"
for f in extension/*/settings/rest.ini.append.php; do
  grep -q '^ProviderList\\[\\]=' "$f" && extensions="$extensions $(echo "$f" | cut -d/ -f2)" || true
done
extensions=$(for e in $extensions; do [ -d "extension/$e" ] && echo "$e"; done | sort -u | tr '\\n' ' ')
{ printf '<?php /* #?ini charset="utf-8"?\\n\\n[ExtensionSettings]\\nActiveExtensions[]\\n'; for e in $extensions; do printf 'ActiveExtensions[]=%s\\n' "$e"; done; printf '*/ ?>\\n'; } > settings/override/site.ini.append.php
echo "$extensions" > /out/extensions.txt
php bin/php/ezcache.php --clear-all > /out/prepare.log 2>&1
php bin/php/ezpgenerateautoloads.php -e >> /out/prepare.log 2>&1
php ${EXPORT[0]} --output=/out/reference.json`;

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const check = args.includes('--check');
const kernelDir = option('--kernel');
const activate = args.includes('--activate');
const image = option('--image') ?? DEFAULT_IMAGE;

const fail = (message) => {
  console.error(`FAIL: ${message}`);
  process.exit(2);
};
const run = (cmd, argv, opts = {}) => {
  const result = spawnSync(cmd, argv, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });
  if (result.error) fail(`${cmd} could not be started: ${result.error.message}`);
  if (result.status !== 0) fail(`${cmd} ${argv.join(' ')} exited with ${result.status}:\n${(result.stderr || result.stdout || '').trim().slice(-3000)}`);
  return result.stdout;
};

/** The head commit of the image workflow's run on main during which the image was built. */
async function kernelCommitOfImage(created) {
  const url = `https://api.github.com/repos/${KERNEL_REPOSITORY}/actions/workflows/${IMAGE_WORKFLOW}/runs?branch=main&status=success&per_page=30`;
  const headers = { accept: 'application/vnd.github+json', 'user-agent': 'exponentialcms-api-reference' };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const response = await fetch(url, { headers });
  if (!response.ok) fail(`the GitHub API answered ${response.status} for the runs of ${IMAGE_WORKFLOW}`);
  const { workflow_runs: runs } = await response.json();
  const at = Date.parse(created);
  const match = runs.find((r) => r.event !== 'pull_request' && Date.parse(r.run_started_at ?? r.created_at) <= at && at <= Date.parse(r.updated_at));
  if (!match) fail(`no successful run of ${IMAGE_WORKFLOW} on main was running when the image was built (${created})`);
  return { commit: match.head_sha, run: match.html_url };
}

/** The README's sentence on the source of the types (scripts/fetch-reference.mjs writes it; a test compares it). */
function referenceLine(record) {
  const commit = record.kernel.commit;
  const image = record.image ? `, exported in the image \`${record.image.digest.replace(/^.*@/, `${record.image.name.replace(/:.*$/, '')}@`)}\`` : '';
  const sets = Object.keys(record.sets ?? {});
  return `The types are generated from Exponential main at kernel commit [\`${commit.slice(0, 10)}\`](${record.kernel.repository}/commit/${commit})${image}: ${record.operations} operations, schema \`${record.schemaHash}\` ([reference/source.json](reference/source.json)). They cover the kernel and the extensions that bring operations (${(record.extensions ?? []).map((e) => `\`${e}\``).join(', ')}), ${sets.length} feature sets: ${sets.map((set) => `\`${set}\``).join(', ')}.`;
}

async function fromImage() {
  run('docker', ['pull', '--quiet', image], { stdio: ['ignore', 'pipe', 'pipe'] });
  const [digest, created] = run('docker', ['image', 'inspect', '--format', '{{index .RepoDigests 0}}|{{.Created}}', image]).trim().split('|');
  if (!digest || !digest.includes('@sha256:')) fail(`${image} has no registry digest`);
  const out = mkdtempSync(join(tmpdir(), 'exp-reference-'));
  chmodSync(out, 0o777); // the image runs as www-data
  const result = spawnSync('docker', ['run', '--rm', '--network', 'none', '-v', `${out}:/out`, '--entrypoint', 'sh', digest, '-c', IN_IMAGE], { encoding: 'utf8' });
  if (result.status !== 0 || !existsSync(join(out, 'reference.json'))) fail(`the export failed in ${digest}:\n${`${result.stdout}\n${result.stderr}`.trim().slice(-3000)}`);
  console.error(result.stdout.trim());
  const { commit, run: buildRun } = await kernelCommitOfImage(created);
  return {
    text: readFileSync(join(out, 'reference.json'), 'utf8'),
    source: {
      kernel: { repository: `https://github.com/${KERNEL_REPOSITORY}`, commit },
      image: { name: image, digest, created, build: buildRun },
      extensions: readFileSync(join(out, 'extensions.txt'), 'utf8').trim().split(/\s+/).filter(Boolean),
    },
  };
}

function fromKernel() {
  const dir = resolve(kernelDir);
  if (!existsSync(join(dir, EXPORT[0]))) fail(`${dir} is not a kernel checkout with ${EXPORT[0]}`);
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();
  const source = { kernel: { repository: `https://github.com/${KERNEL_REPOSITORY}`, commit }, image: null };
  if (activate) {
    // the steps of the image, in the checkout: the extensions that bring operations, the caches, the export
    const outDir = mkdtempSync(join(tmpdir(), 'exp-reference-'));
    run('sh', ['-c', `mkdir -p settings/override\n${IN_IMAGE.replaceAll('/out/', `${outDir}/`)}`], { cwd: dir });
    if (!existsSync(join(outDir, 'reference.json'))) fail(`the export failed in ${dir}:\n${readFileSync(join(outDir, 'prepare.log'), 'utf8').slice(-3000)}`);
    source.extensions = readFileSync(join(outDir, 'extensions.txt'), 'utf8').trim().split(/\s+/).filter(Boolean);
    return { text: readFileSync(join(outDir, 'reference.json'), 'utf8'), source };
  }
  const out = join(mkdtempSync(join(tmpdir(), 'exp-reference-')), 'reference.json');
  console.error(run('php', [...EXPORT, `--output=${out}`], { cwd: dir }).trim());
  return { text: readFileSync(out, 'utf8'), source };
}

const { text, source } = kernelDir ? fromKernel() : await fromImage();
let document;
try {
  document = JSON.parse(text);
} catch {
  fail('the export did not write JSON');
}
const operations = Object.values(document.paths ?? {}).reduce((n, item) => n + Object.keys(item).filter((m) => ['get', 'post', 'put', 'patch', 'delete'].includes(m)).length, 0);
const schemaHash = document.info?.['x-exponential-schema-hash'] ?? null;
const committed = existsSync(join(root, REFERENCE)) ? readFileSync(join(root, REFERENCE), 'utf8') : '';
const same = committed !== '' && JSON.stringify(JSON.parse(committed)) === JSON.stringify(document);
const summary = `kernel ${source.kernel.commit}${source.image ? `, image ${source.image.digest}` : ''}: ${operations} operations, schema ${schemaHash}`;

if (check) {
  if (same) {
    console.log(`PASS: ${REFERENCE} is what Exponential main exports (${summary})`);
    process.exit(0);
  }
  const before = committed ? JSON.parse(committed) : { paths: {} };
  const ids = (d) => new Set(Object.values(d.paths ?? {}).flatMap((item) => Object.values(item).map((o) => o?.operationId).filter(Boolean)));
  const [was, now] = [ids(before), ids(document)];
  const added = [...now].filter((id) => !was.has(id));
  const removed = [...was].filter((id) => !now.has(id));
  console.error(`FAIL: ${REFERENCE} differs from what Exponential main exports (${summary}).`);
  console.error(`  schema ${before.info?.['x-exponential-schema-hash'] ?? '-'} -> ${schemaHash}; operations added: ${added.length ? added.slice(0, 20).join(', ') : 'none'}; removed: ${removed.length ? removed.slice(0, 20).join(', ') : 'none'}`);
  console.error('  To update: npm run reference:fetch && npm run generate && npm run build && npm test && npm run docs:api,');
  console.error('  then commit reference/, src/generated/ and docs/api-reference.md with a CHANGELOG line.');
  process.exit(1);
}

if (same && existsSync(join(root, SOURCE)) && !args.includes('--record')) {
  // the record keeps the commit the committed document was taken from; a newer image that exports the same changes nothing
  console.log(`PASS: unchanged ${REFERENCE} (${summary}); ${SOURCE} and the README keep the commit it was taken from`);
  process.exit(0);
}
writeFileSync(join(root, REFERENCE), text); // as the command wrote it
// the feature sets in the document, with their operation counts (x-exponential-operation is <set>.<name>; the
// content API's own routes carry none)
const sets = {};
for (const item of Object.values(document.paths ?? {})) {
  for (const op of Object.values(item)) {
    const set = typeof op?.['x-exponential-operation'] === 'string' ? op['x-exponential-operation'].split('.')[0] : null;
    if (set) sets[set] = (sets[set] ?? 0) + 1;
  }
}
const record = { document: REFERENCE, command: './console exp:api:operations:export', ...source, schemaHash, operations, sets: Object.fromEntries(Object.entries(sets).sort()) };
writeFileSync(join(root, SOURCE), `${JSON.stringify(record, null, 2)}\n`);
// the README states where the types come from, between its reference markers
const readmePath = join(root, 'README.md');
const readme = readFileSync(readmePath, 'utf8');
const block = /<!-- reference:start -->[\s\S]*?<!-- reference:end -->/;
if (!block.test(readme)) fail('README.md has no <!-- reference:start --> ... <!-- reference:end --> block');
writeFileSync(readmePath, readme.replace(block, `<!-- reference:start -->\n${referenceLine(record)}\n<!-- reference:end -->`));
console.log(`PASS: written ${REFERENCE} and ${SOURCE} (${summary})`);
