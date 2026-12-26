const sequelize = require('../config/db');
const User = require('./user');
const RefreshToken = require('./refreshToken');
const Kamar = require('./kamar');
const Penghuni = require('./penghuni');
const Pembayaran = require('./pembayaran');
const Keluhan = require('./keluhan');
const Pengumuman = require('./pengumuman');

// Users 1:N RefreshTokens
User.hasMany(RefreshToken, { foreignKey: 'userId', onDelete: 'CASCADE' });
RefreshToken.belongsTo(User, { foreignKey: 'userId' });

// Users 1:0..1 Penghuni (UNIQUE userId)
User.hasOne(Penghuni, { foreignKey: 'userId', unique: true });
Penghuni.belongsTo(User, { foreignKey: 'userId' });

// Users 1:N Pengumuman
User.hasMany(Pengumuman, { foreignKey: 'createdBy' });
Pengumuman.belongsTo(User, { foreignKey: 'createdBy', as: 'pembuat' });

// Kamar 1:N Penghuni
Kamar.hasMany(Penghuni, { foreignKey: 'kamarId' });
Penghuni.belongsTo(Kamar, { foreignKey: 'kamarId' });

// Penghuni 1:N Pembayaran
Penghuni.hasMany(Pembayaran, { foreignKey: 'penghuniId' });
Pembayaran.belongsTo(Penghuni, { foreignKey: 'penghuniId' });

// Penghuni 1:N Keluhan
Penghuni.hasMany(Keluhan, { foreignKey: 'penghuniId' });
Keluhan.belongsTo(Penghuni, { foreignKey: 'penghuniId' });

module.exports = {
  sequelize,
  User,
  RefreshToken,
  Kamar,
  Penghuni,
  Pembayaran,
  Keluhan,
  Pengumuman,
};