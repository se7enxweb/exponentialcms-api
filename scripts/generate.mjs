// Generates src/generated/ from the kernel's reference OpenAPI document (exp:api:operations:export) with
// @exponentialcms/codegen --split-by-set: index.ts (everything) and one module per feature set. --check exits 1 when a
// committed file differs from what would be written (CI drift check).
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(root, 'package.json'));
const codegenPackage = require.resolve('@exponentialcms/codegen/package.json');
const cli = join(dirname(codegenPackage), 'dist', 'esm', 'cli.js');
// paths relative to the package, so the banner of the generated files is the same on every machine
const args = [cli, '--openapi', 'reference/exponential-operations.openapi.json', '--split-by-set', '--out', 'src/generated'];
if (process.argv.includes('--check')) args.push('--check');
const result = spawnSync(process.execPath, args, { stdio: 'inherit', cwd: root });
process.exit(result.status ?? 1);
