import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createDatabase } from './db.js';
import { USERS, bookingsByEmail } from './catalog.js';
import { hashPassword } from './security.js';

export async function migrate(db, {seedDemo = true} = {}) {
  db.transaction(() => {
    db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY NOT NULL, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)');
    const dir = new URL('../db/migrations/', import.meta.url);
    for (const name of readdirSync(dir).filter(n => n.endsWith('.sql')).sort()) {
      if (db.query('SELECT 1 FROM schema_migrations WHERE name=$1', [name]).rowCount) continue;
      db.exec(readFileSync(new URL(name, dir), 'utf8'));
      db.query('INSERT INTO schema_migrations(name) VALUES($1)', [name]);
    }
  });
  if (!seedDemo || db.query("SELECT 1 FROM schema_migrations WHERE name='demo_seed_v1'").rowCount) return;

  const demoUsers = [...USERS];
  for (const tier of ['basic', 'silver', 'gold']) {
    for (let i = 2; i <= 3; i++) demoUsers.push({email: `${tier}${i}@mockjet.dev`, password:'Test1234!', name:`Demo ${tier} ${i}`, status:'active', tier, phone:'', dob:'', passport:''});
  }
  // Password derivation runs before acquiring the database write lock.
  const hashes = await Promise.all(demoUsers.map(user => hashPassword(user.password)));
  db.transaction(() => {
    // A different process might have seeded while password derivation ran.
    if (db.query("SELECT 1 FROM schema_migrations WHERE name='demo_seed_v1'").rowCount) return;
    for (const [index, user] of demoUsers.entries()) {
      const result = db.query(
        'INSERT INTO users(email,password_hash,name,status,tier,phone,dob,passport,payment) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT DO NOTHING RETURNING email',
        [user.email,hashes[index],user.name,user.status,user.tier,user.phone,user.dob,user.passport,user.payment ?? null]);
      if (!result.rowCount) continue;
      for (const booking of bookingsByEmail.get(user.email) ?? []) {
        db.query('INSERT INTO bookings(code,email,booked_at,data) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING', [booking.confirmationCode,user.email,booking.bookedAt,booking]);
      }
    }
    db.query("INSERT INTO schema_migrations(name) VALUES('demo_seed_v1')");
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const db = createDatabase();
  try { await migrate(db, {seedDemo: process.env.MOCKJET_SEED_DEMO !== 'false'}); console.log('Database ready'); }
  finally { db.close(); }
}
