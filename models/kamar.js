const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Kamar = sequelize.define(
  'Kamar',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nomorKamar: { type: DataTypes.STRING(20), allowNull: false, unique: true },
    tipe: { type: DataTypes.STRING(50), allowNull: false },
    hargaPerBulan: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    fasilitas: { type: DataTypes.TEXT, allowNull: true },
    status: {
      type: DataTypes.ENUM('Kosong', 'Terisi', 'Nonaktif'),
      allowNull: false,
      defaultValue: 'Kosong',
    },
    fotoPath: { type: DataTypes.STRING(255), allowNull: true },
  },
  {
    tableName: 'kamar',
    timestamps: true,
  }
);

module.exports = Kamar;