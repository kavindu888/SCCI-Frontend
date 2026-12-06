// P6-14: starts the API for the browser tests on a THROWAWAY database (used by playwright.config.js).
//   E2E_DB_CONNECTION  full PostgreSQL connection string; its Database name must contain "e2e" or "test".
//   E2E_BACKEND_DIR    the SCCI-Backend folder (default ../SCCI-Backend)
//   E2E_API_PORT       default 5100
// Steps: build into obj/e2e (so a running dev API that locks bin/ is not disturbed), create the database if missing and apply migrations,
// add the demo data (seed-demo: Development only, idempotent), then serve. The connection string is never printed.
import { execFileSync, spawn } from 'node:child_process';
import { join, resolve } from 'node:path';

const cs = process.env.E2E_DB_CONNECTION;
const db = cs && /(?:^|;)\s*(?:Database|Initial Catalog)\s*=\s*([^;]+)/i.exec(cs)?.[1]?.trim();
if (!db || !/(e2e|test)/i.test(db)) {
  console.error('Refusing to start: set E2E_DB_CONNECTION to a THROWAWAY database whose name contains "e2e" or "test".');
  process.exit(1);
}

const backend = resolve(process.env.E2E_BACKEND_DIR || '../SCCI-Backend');
const artifacts = join(backend, 'obj', 'e2e');
const port = process.env.E2E_API_PORT || '5100';
const env = { ...process.env, ASPNETCORE_ENVIRONMENT: 'Development', ConnectionStrings__DefaultConnection: cs };

execFileSync('dotnet', ['build', join(backend, 'Scci.MembershipApi.csproj'), '--artifacts-path', artifacts, '-v', 'q', '-nologo'], {
  stdio: 'inherit',
});
const dll = join(artifacts, 'bin', 'Scci.MembershipApi', 'debug', 'Scci.MembershipApi.dll');
const run = (...args) => execFileSync('dotnet', [dll, ...args], { env, cwd: backend, stdio: 'inherit' });
run('migrate', '--create-database');
if (process.env.E2E_SEED === 'full') run('seed-demo', '--full'); // the full seed includes the standard demo data
else run('seed-demo');

console.log(`Test API on http://localhost:${port} (database ${db})`);
const api = spawn('dotnet', [dll, '--urls', `http://localhost:${port}`], { env, cwd: backend, stdio: 'inherit' });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => api.kill());
api.on('exit', (code) => process.exit(code ?? 0));
