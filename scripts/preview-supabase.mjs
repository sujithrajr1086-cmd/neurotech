// Explicit native Next.js preview; the Worker preview remains a separate runtime.
import nextEnv from '@next/env';
nextEnv.loadEnvConfig(process.cwd());
const port = Number(process.env.PORT || '3000');
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('Invalid local port');
process.env.APP_URL = `http://127.0.0.1:${port}`;
nextEnv.updateInitialEnv({ APP_URL: process.env.APP_URL });
console.log(`Supabase preview origin: ${process.env.APP_URL}`);
process.argv = [process.execPath, 'next', 'start', '--hostname', '127.0.0.1', '--port', String(port)];
await import('next/dist/bin/next');
