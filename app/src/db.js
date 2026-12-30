import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export function createDatabase(filename = process.env.MOCKJET_DB_PATH || 'data/mockjet.sqlite') {
  const path = filename === ':memory:' ? filename : resolve(filename);
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const connection = new DatabaseSync(path);
  try {
    connection.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  } catch (error) {
    connection.close();
    throw error;
  }

  // SQL is authored by the application; all external values remain bound.
  function query(sql, values = []) {
    const parameters = [];
    const statement = connection.prepare(sql.replace(/\$(\d+)/g, (_, index) => {
      const value = values[Number(index) - 1];
      parameters.push(value !== null && typeof value === 'object' ? JSON.stringify(value) : value);
      return '?';
    }));
    if (/^\s*SELECT\b|\bRETURNING\b/i.test(sql)) {
      const rows = statement.all(...parameters).map(row => {
        const result = { ...row };
        for (const key of ['payment', 'data']) {
          if (typeof result[key] === 'string') result[key] = JSON.parse(result[key]);
        }
        return result;
      });
      return { rows, rowCount: rows.length };
    }
    const result = statement.run(...parameters);
    return { rows: [], rowCount: Number(result.changes) };
  }

  // No awaits inside a transaction: concurrent requests cannot interleave
  // operations on this connection, and BEGIN IMMEDIATE reserves the writer.
  function transaction(callback) {
    connection.exec('BEGIN IMMEDIATE');
    try {
      const result = callback();
      if (result && typeof result.then === 'function') throw new Error('SQLite transaction callbacks must be synchronous');
      connection.exec('COMMIT');
      return result;
    } catch (error) {
      connection.exec('ROLLBACK');
      throw error;
    }
  }

  return { query, transaction, exec: sql => connection.exec(sql), close: () => connection.close(), path };
}
