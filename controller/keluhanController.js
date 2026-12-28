const { Op } = require('sequelize');
const { Keluhan, Penghuni, User, Kamar } = require('../models');

const VALID_STATUS = ['Baru', 'Diproses', 'Selesai'];

exports.getAll = async (req, res, next) => {
  try {
    const { q, status } = req.query;
    const where = {};
    if (status) {
      if (!VALID_STATUS.includes(status)) {
        return res.status(400).json({ message: 'Status keluhan harus Baru, Diproses, atau Selesai' });
      }
      where.status = status;
    }
    if (q) {
      const keyword = q.trim();
      where[Op.or] = [
        { judul: { [Op.iLike]: `%${keyword}%` } },
        { isi: { [Op.iLike]: `%${keyword}%` } },
      ];
    }

    const includePenghuni = {
      model: Penghuni,
      include: [
        { model: User, attributes: ['id', 'nama', 'email'] },
        { model: Kamar, attributes: ['id', 'nomorKamar'] },
      ],
    };
    if (req.user.role === 'Penghuni') {
      includePenghuni.where = { userId: req.user.id };
    }

    const data = await Keluhan.findAll({
      where,
      include: [includePenghuni],
      order: [['createdAt', 'DESC']],
    });
    return res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const data = await Keluhan.findByPk(req.params.id, { include: [Penghuni] });
    if (!data) return res.status(404).json({ message: 'Keluhan tidak ditemukan' });
    if (req.user.role === 'Penghuni' && data.Penghuni.userId !== req.user.id) {
      return res.status(403).json({ message: 'Akses ditolak' });
    }
    return res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const penghuni = await Penghuni.findOne({ where: { userId: req.user.id } });
    if (!penghuni) {
      return res.status(404).json({ message: 'Data penghuni tidak ditemukan untuk akun ini' });
    }
    const judul = typeof req.body.judul === 'string' ? req.body.judul.trim() : '';
    const isi = typeof req.body.isi === 'string' ? req.body.isi.trim() : '';
    if (!judul || !isi) {
      return res.status(400).json({ message: 'judul dan isi wajib diisi' });
    }
    const data = await Keluhan.create({
      penghuniId: penghuni.id,
      judul,
      isi,
      status: 'Baru',
    });
    return res.status(201).json({ message: 'Keluhan berhasil dikirim', data });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const data = await Keluhan.findByPk(req.params.id, { include: [Penghuni] });
    if (!data) return res.status(404).json({ message: 'Keluhan tidak ditemukan' });

    if (req.user.role === 'Penghuni') {
      if (data.Penghuni.userId !== req.user.id) {
        return res.status(403).json({ message: 'Akses ditolak' });
      }
      if (data.status !== 'Baru') {
        return res.status(400).json({ message: 'Keluhan yang sudah diproses tidak dapat diubah' });
      }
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
    } else {
      const { status, tanggapan } = req.body;
      if (status !== undefined && !VALID_STATUS.includes(status)) {
        return res.status(400).json({ message: 'Status keluhan harus Baru, Diproses, atau Selesai' });
      }
      await data.update({
        status: status ?? data.status,
        tanggapan: typeof tanggapan === 'string' ? tanggapan.trim() : data.tanggapan,
      });
    }
    return res.status(200).json({ message: 'Keluhan berhasil diperbarui', data });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const data = await Keluhan.findByPk(req.params.id, { include: [Penghuni] });
    if (!data) return res.status(404).json({ message: 'Keluhan tidak ditemukan' });
    if (req.user.role === 'Penghuni' && data.Penghuni.userId !== req.user.id) {
      return res.status(403).json({ message: 'Akses ditolak' });
    }
    await data.destroy();
    return res.status(200).json({ message: 'Keluhan berhasil dihapus' });
  } catch (err) {
    next(err);
  }
};