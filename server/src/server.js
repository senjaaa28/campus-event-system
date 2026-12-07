require('dotenv').config({ quiet: true });

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET belum diisi di server/.env');
  process.exit(1);
}

const app = require('./app');

const port = Number(process.env.PORT) || 3000;

app.listen(port, () => {
  console.log(`Server berjalan di http://localhost:${port}`);
});
