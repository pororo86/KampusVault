// Menjalankan backend secara lokal: npm run dev
const app = require('./src/app');
const { PORT } = require('./src/config');

app.listen(PORT, () => console.log(`KampusVault API berjalan di http://localhost:${PORT}`));
