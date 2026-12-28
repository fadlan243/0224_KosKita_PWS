const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Keluhan = sequelize.define(
  'Keluhan',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    penghuniId: { type: DataTypes.INTEGER, allowNull: false },
    judul: { type: DataTypes.STRING(150), allowNull: false },
    isi: { type: DataTypes.TEXT, allowNull: false },
    status: {
      type: DataTypes.ENUM('Baru', 'Diproses', 'Selesai'),
      allowNull: false,
      defaultValue: 'Baru',
    },
    tanggapan: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    tableName: 'keluhan',
    timestamps: true,
    updatedAt: false,
    paranoid: true,
  }
);

module.exports = Keluhan;