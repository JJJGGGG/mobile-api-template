// Manual check that the app refuses redirects on a real device (.claude/rules/mobile-architecture.md).
// Stands in for the API on port 3000 and answers its health routes with a redirect to a healthy
// answer. Stop the API first. Run: node apps/mobile/scripts/redirect-check.mjs
import { createServer } from 'node:http';

const PORT = 3000;
const TARGET = '/redirected';
const healthy = { status: 'ok', version: 'redirect-followed', checks: { database: 'ok' } };

createServer((request, response) => {
  console.log(`${request.method} ${request.url}`);
  if (request.url.startsWith(TARGET)) {
    response.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(healthy));
    return;
  }
  response.writeHead(302, { location: `${TARGET}${request.url}` }).end();
}).listen(PORT, '127.0.0.1', () => console.log(`Redirecting every request on 127.0.0.1:${PORT}`));
