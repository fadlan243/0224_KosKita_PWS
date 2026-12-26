const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Penghuni = sequelize.define(
  'Penghuni',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.INTEGER, allowNull: false, unique: true },
    kamarId: { type: DataTypes.INTEGER, allowNull: false },
    noHp: { type: DataTypes.STRING(20), allowNull: false },
    tanggalMasuk: { type: DataTypes.DATEONLY, allowNull: false },
    tanggalKeluar: { type: DataTypes.DATEONLY, allowNull: true },
    status: {
      type: DataTypes.ENUM('Aktif', 'Keluar'),
      allowNull: false,
      defaultValue: 'Aktif',
    },
  },
  {
    tableName: 'penghuni',
    timestamps: true,
  }
);

module.exports = Penghuni;