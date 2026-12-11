import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import app from '../app.js';

test('health endpoint reports server status and expected CORS origin', async () => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();

  try {
    const apiResponse = await fetch(`http://127.0.0.1:${port}/api`);
    assert.equal(apiResponse.status, 200);
    assert.deepEqual(await apiResponse.json(), { service: 'EduTrack API', status: 'ok' });

    for (const origin of ['http://localhost:5173', 'http://127.0.0.1:5173']) {
      const response = await fetch(`http://127.0.0.1:${port}/api/health`, {
        headers: { Origin: origin },
      });
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('access-control-allow-origin'), origin);
      assert.deepEqual(await response.json(), { status: 'ok' });
    }

    const protectedResponse = await fetch(`http://127.0.0.1:${port}/api/assignments`);
    assert.equal(protectedResponse.status, 401);
    assert.deepEqual(await protectedResponse.json(), { error: 'A bearer token is required.' });

    const announcementsResponse = await fetch(`http://127.0.0.1:${port}/api/announcements`);
    assert.equal(announcementsResponse.status, 401);

    const studentsResponse = await fetch(`http://127.0.0.1:${port}/api/users/students`);
    assert.equal(studentsResponse.status, 401);

    const databaseResponse = await fetch(`http://127.0.0.1:${port}/api/health/database`);
    assert.equal(databaseResponse.status, 503);
    assert.deepEqual(await databaseResponse.json(), { status: 'error', database: 'disconnected' });
  } finally {
    server.close();
    await once(server, 'close');
  }
});
