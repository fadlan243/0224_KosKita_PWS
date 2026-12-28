const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../index');

function request(server, method, path) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: '127.0.0.1', port: server.address().port, path, method },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => resolve({ status: res.statusCode, body: data }));
      }
    );
    req.on('error', reject);
    req.end();
  });
}

test('Swagger UI dan OpenAPI JSON mengembalikan HTTP 200', async () => {
  const server = app.listen(0);
  try {
    const docs = await request(server, 'GET', '/api-docs');
    assert.equal(docs.status, 200);
    const json = await request(server, 'GET', '/openapi.json');
    assert.equal(json.status, 200);
    const spec = JSON.parse(json.body);
    assert.equal(spec.openapi, '3.0.3');
  } finally {
    server.close();
  }
});

test('Endpoint terproteksi menolak request tanpa token (401)', async () => {
  const server = app.listen(0);
  try {
    const res = await request(server, 'GET', '/api/kamar');
    assert.equal(res.status, 401);
  } finally {
    server.close();
  }
});