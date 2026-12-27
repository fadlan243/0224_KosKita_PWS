require('dotenv').config();
const express = require('express');
const path = require('path');
const setupSwagger = require('./docs/swagger');
const { sequelize } = require('./models');
const apiRoutes = require('./routes/api');

const app = express();
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 1. Pasang dokumentasi Swagger sebelum middleware DB
setupSwagger(app);

// 2. Middleware koneksi database untuk endpoint /api
let dbInitialized = false;
app.use('/api', async (req, res, next) => {
  try {
    if (!dbInitialized) {
      await sequelize.authenticate();
      dbInitialized = true;
    }
    next();
  } catch (err) {
    res.status(500).json({ message: 'Koneksi database gagal', error: err.message });
  }
});

// 3. Router utama
app.use('/api', apiRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'KosKita API berjalan. Buka /api-docs untuk dokumentasi Swagger.' });
});

// Global error handler
app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ message: err.message || 'Internal Server Error' });
});

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  sequelize.sync().then(() => {
    app.listen(PORT, () => console.log(`Server KosKita berjalan di http://localhost:${PORT}`));
  }).catch((err) => console.error('Gagal sync DB:', err));
}

module.exports = app;