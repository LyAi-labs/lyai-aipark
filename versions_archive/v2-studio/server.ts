// Root server entry point for Cloud Run production deployment
process.env['NG_ALLOWED_HOSTS'] = '*';
import { app } from './dist/app/server/server.mjs';

const port = Number(process.env['PORT'] || 4000);
app.listen(port, '0.0.0.0', () => {
  console.log(`Node Express server listening on http://0.0.0.0:${port}`);
});
