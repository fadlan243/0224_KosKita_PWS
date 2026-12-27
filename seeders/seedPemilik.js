require('dotenv').config();
const bcrypt = require('bcrypt');
const { sequelize, User } = require('../models');

async function seedPemilik() {
  try {
    await sequelize.authenticate();
    await sequelize.sync();

    const email = process.env.OWNER_EMAIL || 'owner@koskita.local';
    const password = process.env.OWNER_PASSWORD || 'Owner123!';

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      console.log(`Akun Pemilik (${email}) sudah tersedia.`);
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await User.create({
      nama: 'Pemilik KosKita',
      email,
      passwordHash,
      role: 'Pemilik',
    });

    console.log(`Berhasil membuat akun Pemilik: ${email} / ${password}`);
  } catch (err) {
    console.error('Gagal menjalankan seedPemilik:', err.message);
  } finally {
    await sequelize.close();
  }
}

seedPemilik();