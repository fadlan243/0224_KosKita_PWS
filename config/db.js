const { Sequelize } = require('sequelize');
const pg = require('pg');
require('dotenv').config();

const sequelize = new Sequelize(process.env.POSTGRES_URL, {
  dialect: 'postgres',
  dialectModule: pg,
  logging: false,
  dialectOptions:
    process.env.NODE_ENV === 'production' || (process.env.POSTGRES_URL && process.env.POSTGRES_URL.includes('supabase'))
      ? { ssl: { require: true, rejectUnauthorized: false } }
      : {},
});

module.exports = sequelize;