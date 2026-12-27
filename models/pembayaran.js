const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Pembayaran = sequelize.define(
  'Pembayaran',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    penghuniId: { type: DataTypes.INTEGER, allowNull: false },
    bulan: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1, max: 12 } },
    tahun: { type: DataTypes.INTEGER, allowNull: false },
    jumlah: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    tanggalBayar: { type: DataTypes.DATE, allowNull: true },
    status: {
      type: DataTypes.ENUM('Belum', 'Menunggu', 'Lunas'),
      allowNull: false,
      defaultValue: 'Belum',
    },
    buktiPath: { type: DataTypes.STRING(255), allowNull: true },
    alasanPenolakan: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    tableName: 'pembayaran',
    timestamps: true,
    indexes: [{ unique: true, fields: ['penghuniId', 'bulan', 'tahun'] }],
  }
);

module.exports = Pembayaran;