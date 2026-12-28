import { createApp, seed } from './app.js';

const app = createApp({
  dbFile: process.env.KLINIKA_DB || 'klinika.db',
  secret: process.env.KLINIKA_SECRET,
});
if (seed(app)) console.log('Baza boş idi: başlanğıc məlumat yazıldı');

const server = await app.listen(Number(process.env.PORT) || undefined);
app.jobs.start();
console.log(`${app.config.name}: http://localhost:${server.address().port}`);

process.on('SIGINT', () => {
  server.close(() => {
    app.close();
    process.exit(0);
  });
});
