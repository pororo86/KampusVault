const express = require('express');
const cors = require('cors');
const { CORS_ORIGIN } = require('./config');
const routes = require('./routes');

const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: CORS_ORIGIN === '*' ? true : CORS_ORIGIN.split(',').map((s) => s.trim()) }));
app.use(express.json({ limit: '1mb' }));

app.get('/', (req, res) => res.json({ app: 'KampusVault API', status: 'ok' }));
app.use('/api', routes);
app.use((req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan.' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: err.expose ? err.message : 'Terjadi kesalahan pada server.' });
});

module.exports = app;
