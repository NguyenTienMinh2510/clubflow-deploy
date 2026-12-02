import { createApp } from './app.js';
import { config } from './config.js';

createApp().listen(config.port, () => {
  console.log(`ClubFlow API on http://localhost:${config.port}/api (now = ${config.appToday})`);
});
