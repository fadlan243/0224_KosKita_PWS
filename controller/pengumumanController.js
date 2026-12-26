const { Op } = require('sequelize');
const { Pengumuman, User } = require('../models');

exports.getAll = async (req, res, next) => {
  try {
    const { q } = req.query;
    const where = {};
    if (q) {
      where[Op.or] = [
        { judul: { [Op.iLike]: `%${q}%` } },
        { isi: { [Op.iLike]: `%${q}%` } },
      ];
    }
    const data = await Pengumuman.findAll({
      where,
      include: [{ model: User, as: 'pembuat', attributes: ['id', 'nama', 'email'] }],
      order: [['createdAt', 'DESC']],
    });
    return res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const data = await Pengumuman.findByPk(req.params.id, {
      include: [{ model: User, as: 'pembuat', attributes: ['id', 'nama', 'email'] }],
    });
    if (!data) return res.status(404).json({ message: 'Pengumuman tidak ditemukan' });
    return res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { judul, isi } = req.body;
    if (!judul || !isi) {
      return res.status(400).json({ message: 'judul dan isi wajib diisi' });
    }
    const data = await Pengumuman.create({
      judul,
      isi,
      createdBy: req.user.id,
    });
    return res.status(201).json({ message: 'Pengumuman berhasil dibuat', data });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const data = await Pengumuman.findByPk(req.params.id);
    if (!data) return res.status(404).json({ message: 'Pengumuman tidak ditemukan' });
    const { judul, isi } = req.body;
    await data.update({ judul: judul ?? data.judul, isi: isi ?? data.isi });
    return res.status(200).json({ message: 'Pengumuman berhasil diperbarui', data });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const data = await Pengumuman.findByPk(req.params.id);
    if (!data) return res.status(404).json({ message: 'Pengumuman tidak ditemukan' });
    await data.destroy();
    return res.status(200).json({ message: 'Pengumuman berhasil dihapus' });
  } catch (err) {
    next(err);
  }
};