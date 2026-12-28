const path = require('path');
const fs = require('fs');

const openapiPath = path.join(__dirname, 'openapi.json');

module.exports = (app) => {
  app.get('/openapi.json', (req, res) => {
    const spec = JSON.parse(fs.readFileSync(openapiPath, 'utf8'));
    res.setHeader('Content-Type', 'application/json');
    res.status(200).json(spec);
  });

  app.get('/api-docs', (req, res) => {
    res.setHeader('Content-Type', 'text/html');
    res.status(200).send(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>KosKita API Docs</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.36.0/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.36.0/swagger-ui-bundle.js"></script>
  <script>
    window.ui = SwaggerUIBundle({
      url: '/openapi.json',
      dom_id: '#swagger-ui',
      presets: [SwaggerUIBundle.presets.apis, SwaggerUIBundle.SwaggerUIStandalonePreset],
      layout: 'BaseLayout'
    });
  </script>
</body>
</html>`);
  });
};