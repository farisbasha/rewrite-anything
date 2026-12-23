// Runs SQL files against one SQLite database with node's built-in driver (node 22.13 or later), so the rig needs no sqlite3
// binary and no package. Usage: node db.mjs <database-file> <file.sql>...
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const [file, ...sql] = process.argv.slice(2);
if (!file || sql.length === 0) throw new Error('usage: node db.mjs <database-file> <file.sql>...');
const db = new DatabaseSync(file);
for (const f of sql) db.exec(readFileSync(f, 'utf8'));
db.close();
