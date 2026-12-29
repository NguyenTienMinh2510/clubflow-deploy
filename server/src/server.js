import { createApp } from './app.js';
import { config } from './config.js';
import { query } from './db.js';
import { seed } from './seed.js';

// A new database has no tables yet: create them with the demo data. Existing data is never touched.
const { rows } = await query("SELECT to_regclass('users') IS NULL AS empty");
if (rows[0].empty) {
  await seed();
  console.log('Empty database: seeded the demo data.');
}

createApp().listen(config.port, () => {
  console.log(`ClubFlow API on http://localhost:${config.port}/api (now = ${config.appToday})`);
});
