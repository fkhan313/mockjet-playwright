import { createDatabase } from './db.js';
import { migrate } from './migrate.js';
import { createApp } from './app.js';

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '127.0.0.1';
let db, server;
let closing = false;
function closeDatabase() {
  if (db) { db.close(); db = undefined; }
}
function shutdown() {
  if (closing) return;
  closing = true;
  if (server) {
    server.close(error => {
      closeDatabase();
      if (error) process.exitCode = 1;
    });
    server.closeIdleConnections();
  } else closeDatabase();
}
try {
  if (process.env.NODE_ENV === 'production' && process.env.MOCKJET_TEST_API_ENABLED === 'true') throw new Error('Test APIs cannot be enabled in production.');
  if (process.env.NODE_ENV === 'production' && process.env.MOCKJET_SEED_DEMO !== 'false') throw new Error('Demo users must be disabled in production.');
  db = createDatabase();
  await migrate(db, {seedDemo:process.env.MOCKJET_SEED_DEMO !== 'false'});
  server = createApp(db, {secureCookies:process.env.MOCKJET_SECURE_COOKIES === 'true',testApiEnabled:process.env.MOCKJET_TEST_API_ENABLED === 'true',testApiToken:process.env.MOCKJET_TEST_API_TOKEN ?? '',latency:process.env.MOCKJET_SIMULATE_LATENCY !== 'false'}).listen(port,host,()=>console.log(`MockJet available at http://${host}:${port}`));
  server.on('error', error => { console.error(error.message); closeDatabase(); process.exitCode=1; });
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
} catch (error) {
  console.error('Startup failed:',error.message);
  closeDatabase();
  process.exitCode=1;
}
