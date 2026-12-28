const { Op } = require('sequelize');
const { Pengumuman, User } = require('../models');

exports.getAll = async (req, res, next) => {
  try {
    const { q } = req.query;
    const where = {};
    if (q) {
      const keyword = q.trim();
      where[Op.or] = [
        { judul: { [Op.iLike]: `%${keyword}%` } },
        { isi: { [Op.iLike]: `%${keyword}%` } },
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
    const judul = typeof req.body.judul === 'string' ? req.body.judul.trim() : '';
    const isi = typeof req.body.isi === 'string' ? req.body.isi.trim() : '';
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
    let nextJudul = data.judul;
    let nextIsi = data.isi;

    if (judul !== undefined) {
      if (typeof judul !== 'string' || !judul.trim()) {
        return res.status(400).json({ message: 'judul tidak boleh kosong' });
      }
      nextJudul = judul.trim();
    }
    if (isi !== undefined) {
      if (typeof isi !== 'string' || !isi.trim()) {
        return res.status(400).json({ message: 'isi tidak boleh kosong' });
      }
      nextIsi = isi.trim();
    }

    await data.update({ judul: nextJudul, isi: nextIsi });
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