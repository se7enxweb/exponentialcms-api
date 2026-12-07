// Writes docs/api-reference.md from the generated client (src/generated/), with the TypeScript compiler that is
// already a development dependency: the shared exports of src/generated/index.ts with their doc comments, then one
// section per feature set (its entry point @exponentialcms/api/<set>, its factory, and every operation with its
// HTTP method and path, its parameters and its answer type, as the generator wrote them from the reference document).
//
//   node scripts/api-docs.mjs           write docs/api-reference.md
//   node scripts/api-docs.mjs --check   fail when the checked-in file differs from what would be written
//
// Nothing in the reference is written by hand: change the kernel's document (or the generator), then run
// npm run generate && npm run docs:api.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';

const root = process.cwd();
const check = process.argv.includes('--check');
const generated = resolve(root, 'src/generated');
const out = resolve(root, 'docs/api-reference.md');
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const source = JSON.parse(readFileSync(resolve(root, 'reference/source.json'), 'utf8'));

const indexText = readFileSync(resolve(generated, 'index.ts'), 'utf8');
const file = ts.createSourceFile('index.ts', indexText, ts.ScriptTarget.ES2022, true);

const oneLine = (s) => s.replace(/\s+/g, ' ').trim();
const cell = (s) => oneLine(s).replace(/\|/g, '\\|');
const docOf = (node) => {
  const ranges = ts.getLeadingCommentRanges(indexText, node.getFullStart()) ?? [];
  const last = ranges.filter((r) => indexText.slice(r.pos, r.pos + 3) === '/**').pop();
  if (!last) return '';
  return indexText
    .slice(last.pos + 3, last.end - 2)
    .split('\n')
    .map((l) => l.replace(/^\s*\* ?/, ''))
    .join('\n')
    .trim();
};
const summaryOf = (doc) => doc.split(/\n```|\n@/)[0].trim();

// ------------------------------------------------------------------ the operations of createContentApi()
const operations = new Map();
let shared = [];
for (const statement of file.statements) {
  if (ts.isFunctionDeclaration(statement) && statement.name?.text === 'createContentApi') {
    const ret = statement.body?.statements.find((s) => ts.isReturnStatement(s));
    const literal = ret?.expression;
    if (!literal || !ts.isObjectLiteralExpression(literal)) throw new Error('createContentApi() does not return an object literal');
    for (const prop of literal.properties) {
      if (!ts.isPropertyAssignment(prop) || !ts.isArrowFunction(prop.initializer)) continue;
      const fn = prop.initializer;
      const doc = docOf(prop);
      const route = /\b(GET|POST|PUT|PATCH|DELETE) (\/\S*)/.exec(doc);
      const params = fn.parameters[0];
      operations.set(prop.name.getText(file), {
        doc: oneLine(doc.replace(/\b(GET|POST|PUT|PATCH|DELETE) \/\S*/, '').replace('@deprecated', '')),
        deprecated: /@deprecated/.test(doc),
        method: route?.[1] ?? '',
        path: route?.[2] ?? '',
        params: params ? `${params.name.getText(file)}${params.questionToken ? '?' : ''}: ${params.type ? params.type.getText(file) : 'unknown'}` : '',
        returns: fn.type ? fn.type.getText(file) : '',
      });
    }
  }
  // the shared exports: functions, classes, constants, interfaces and types that are not a schema of an answer
  const exported = statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
  if (!exported) continue;
  const name =
    ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement) || ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)
      ? statement.name?.text
      : ts.isVariableStatement(statement)
        ? statement.declarationList.declarations[0]?.name.getText(file)
        : undefined;
  if (!name) continue;
  const kind = ts.isFunctionDeclaration(statement) ? 'function' : ts.isClassDeclaration(statement) ? 'class' : ts.isVariableStatement(statement) ? 'const' : ts.isInterfaceDeclaration(statement) ? 'interface' : 'type';
  shared.push({ name, kind, doc: docOf(statement) });
}
const CORE = new Set(['createContentApi', 'ContentApiOptions', 'CallOptions', 'ExponentialApiError', 'Problem', 'SCHEMA_HASH', 'API_VERSION', 'DEFAULT_BASE_URL', 'isClass', 'ClassIdentifier', 'CLASS_IDENTIFIERS', 'ContentByClass']);
const core = shared.filter((e) => CORE.has(e.name));
const schemas = shared.filter((e) => !CORE.has(e.name) && (e.kind === 'interface' || e.kind === 'type'));

// ------------------------------------------------------------------ the feature sets
const sets = readdirSync(generated)
  .filter((f) => f.endsWith('.ts') && f !== 'index.ts')
  .sort()
  .map((f) => {
    const text = readFileSync(resolve(generated, f), 'utf8');
    const set = f.replace(/\.ts$/, '');
    const factory = /export function (create\w+Api)\(/.exec(text)?.[1];
    const constant = /export const (\w+_OPERATIONS) = (\[.*?\]) as const;/.exec(text);
    if (!factory || !constant) throw new Error(`${f} is not a feature set module`);
    return { set, factory, constant: constant[1], ids: JSON.parse(constant[2]) };
  });

const problems = [];
for (const s of sets) {
  const missing = s.ids.filter((id) => !operations.has(id));
  if (missing.length === s.ids.length) problems.push(`src/generated/${s.set}.ts: the set ${s.set} is no longer in the reference document; remove the module (git rm)`);
  else for (const id of missing) problems.push(`${s.set}: ${id} is not a method of createContentApi()`);
}
if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`FAIL: ${problems.length} problem(s)`);
  process.exit(1);
}
const inSets = new Set(sets.flatMap((s) => s.ids));
const outside = [...operations.keys()].filter((id) => !inSets.has(id));

// ------------------------------------------------------------------ the page
const total = operations.size;
const lines = [];
lines.push(
  '# API reference',
  '',
  `<!-- Generated by scripts/api-docs.mjs from src/generated/ (npm run docs:api); do not edit. CI checks it (npm run docs:check). -->`,
  '',
  `\`${pkg.name}\` ${pkg.version}: ${total} operations in ${sets.length} feature sets, generated from the reference document of`,
  `Exponential main, kernel commit [\`${source.kernel.commit.slice(0, 10)}\`](${source.kernel.repository}/commit/${source.kernel.commit}), schema \`${source.schemaHash}\`.`,
  'Every operation is a method of `createContentApi()` (entry point `@exponentialcms/api`) and of the client of its feature',
  'set (entry point `@exponentialcms/api/<set>`). Each takes its parameters as one object and `CallOptions` (`signal`,',
  '`headers`) and answers a `Promise` of its answer type; an error answer throws `ExponentialApiError`.',
  '',
  'A site answers only the sets it switched on (`rest.ini [ApiOperationSettings] EnabledSetList[]`) and only the',
  'operations the request may call.',
  '',
  '## Contents',
  '',
  '- [Shared exports](#shared-exports)',
  ...sets.map((s) => `- [${s.set}](#${s.set}) (${s.ids.length})`),
  ...(outside.length ? ['- [Operations of no set](#operations-of-no-set)'] : []),
  '- [Answer types](#answer-types)',
  '',
  '## Shared exports',
  '',
  '| Export | Kind | What |',
  '|---|---|---|',
  ...core.map((e) => `| \`${e.name}\` | ${e.kind} | ${cell(summaryOf(e.doc)) || '-'} |`),
  '',
);
const operationRows = (ids) => [
  '| Method | HTTP | Parameters | Answer | What |',
  '|---|---|---|---|---|',
  ...ids.map((id) => {
    const op = operations.get(id);
    return `| \`${id}\`${op.deprecated ? ' (deprecated)' : ''} | \`${op.method} ${op.path}\` | \`${cell(op.params)}\` | \`${cell(op.returns.replace(/^Promise<(.*)>$/s, '$1'))}\` | ${cell(op.doc) || '-'} |`;
  }),
];
for (const s of sets) {
  lines.push(
    `## ${s.set}`,
    '',
    `\`import { ${s.factory}, ${s.constant} } from '${pkg.name}/${s.set}';\` ${s.ids.length} operation${s.ids.length === 1 ? '' : 's'}.`,
    '',
    ...operationRows(s.ids),
    '',
  );
}
if (outside.length) lines.push('## Operations of no set', '', ...operationRows(outside), '');
lines.push(
  '## Answer types',
  '',
  `The ${schemas.length} interfaces and types of the answers and parameters, exported by \`${pkg.name}\`. Their fields and`,
  'doc comments are in the type declarations (`dist/esm/generated/index.d.ts`), so an editor shows them.',
  '',
  schemas.map((e) => `\`${e.name}\``).join(', '),
  '',
);
const page = `${lines.join('\n')}\n`;

if (check) {
  const current = existsSync(out) ? readFileSync(out, 'utf8') : '';
  if (current !== page) {
    console.error('FAIL: docs/api-reference.md is not what scripts/api-docs.mjs writes from src/generated/: run npm run docs:api and commit it');
    process.exit(1);
  }
  console.log(`PASS: docs/api-reference.md is current (${total} operations, ${sets.length} sets)`);
} else {
  mkdirSync(resolve(root, 'docs'), { recursive: true });
  writeFileSync(out, page);
  console.log(`PASS: wrote docs/api-reference.md (${total} operations, ${sets.length} sets, ${schemas.length} answer types)`);
}
