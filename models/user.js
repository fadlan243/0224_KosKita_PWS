const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const User = sequelize.define(
  'User',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nama: { type: DataTypes.STRING(100), allowNull: false },
    email: { type: DataTypes.STRING(150), allowNull: false, unique: true },
    passwordHash: { type: DataTypes.STRING(255), allowNull: false },
    role: {
      type: DataTypes.ENUM('Pemilik', 'Penghuni'),
      allowNull: false,
      defaultValue: 'Penghuni',
    },
  },
  {
    tableName: 'users',
    timestamps: true,
    updatedAt: false,
  }
);

module.exports = User;