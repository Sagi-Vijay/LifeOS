export const createSnapshots = 'CREATE TABLE IF NOT EXISTS snapshots (id INTEGER PRIMARY KEY, payload TEXT NOT NULL)';
export const readSnapshot = 'SELECT payload FROM snapshots WHERE id = 1';
export const writeSnapshot = 'INSERT INTO snapshots (id, payload) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload';
