import { createApp } from './app.js';
import { config } from './config.js';
import { seedIfEmpty } from './seed.js';

await seedIfEmpty();

createApp().listen(config.port, () => {
  console.log(`ClubFlow API on http://localhost:${config.port}/api (now = ${config.appToday})`);
});
