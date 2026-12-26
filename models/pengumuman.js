const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Pengumuman = sequelize.define(
  'Pengumuman',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    judul: { type: DataTypes.STRING(150), allowNull: false },
    isi: { type: DataTypes.TEXT, allowNull: false },
    createdBy: { type: DataTypes.INTEGER, allowNull: false },
  },
  {
    tableName: 'pengumuman',
    timestamps: true,
    updatedAt: false,
  }
);

module.exports = Pengumuman;