const { Op } = require('sequelize');
const { Keluhan, Penghuni, User, Kamar } = require('../models');

const VALID_STATUS = ['Baru', 'Diproses', 'Selesai'];

const includePenghuni = {
  model: Penghuni,
  include: [
    { model: User, attributes: ['id', 'nama', 'email'] },
    { model: Kamar, attributes: ['id', 'nomorKamar', 'tipe'] },
  ],
};

exports.getAll = async (req, res, next) => {
  try {
    const { q, status } = req.query;
    const where = {};

    if (status) {
      if (!VALID_STATUS.includes(status)) {
        return res.status(400).json({ message: 'Status harus Baru, Diproses, atau Selesai' });
      }
      where.status = status;
    }

    if (q && q.trim()) {
      const keyword = q.trim();
      where[Op.or] = [
        { judul: { [Op.iLike]: `%${keyword}%` } },
        { isi: { [Op.iLike]: `%${keyword}%` } },
      ];
    }

    const penghuniInclude = { ...includePenghuni };
    if (req.user.role === 'Penghuni') {
      penghuniInclude.where = { userId: req.user.id };
    }

    const data = await Keluhan.findAll({
      where,
      include: [penghuniInclude],
      order: [['id', 'DESC']],
    });
    return res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const data = await Keluhan.findByPk(req.params.id, {
      include: [includePenghuni],
    });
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
    if (penghuni.status === 'Keluar') {
      return res.status(403).json({
        message: 'Penghuni yang sudah keluar tidak dapat membuat keluhan baru',
      });
    }

    const { judul, isi } = req.body || {};
    const judulTrim = typeof judul === 'string' ? judul.trim() : '';
    const isiTrim = typeof isi === 'string' ? isi.trim() : '';

    if (!judulTrim || !isiTrim) {
      return res.status(400).json({ message: 'judul dan isi keluhan wajib diisi' });
    }
    if (judulTrim.length > 150) {
      return res.status(400).json({ message: 'judul maksimal 150 karakter' });
    }

    const data = await Keluhan.create({
      penghuniId: penghuni.id,
      judul: judulTrim,
      isi: isiTrim,
      status: 'Baru',
      tanggapan: null,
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

    const { judul, isi, status, tanggapan } = req.body || {};

    if (req.user.role === 'Pemilik') {
      let nextStatus = data.status;
      if (status !== undefined) {
        if (!VALID_STATUS.includes(status)) {
          return res.status(400).json({ message: 'Status harus Baru, Diproses, atau Selesai' });
        }
        nextStatus = status;
      }

      await data.update({
        status: nextStatus,
        tanggapan: tanggapan !== undefined ? tanggapan : data.tanggapan,
      });
      return res.status(200).json({ message: 'Status keluhan berhasil diperbarui', data });
    }

    // Role Penghuni
    if (data.Penghuni.userId !== req.user.id) {
      return res.status(403).json({ message: 'Akses ditolak' });
    }
    if (status !== undefined || tanggapan !== undefined) {
      return res.status(403).json({ message: 'Penghuni tidak dapat mengubah status atau tanggapan keluhan' });
    }
    if (data.status !== 'Baru') {
      return res.status(409).json({ message: 'Keluhan yang sudah diproses atau selesai tidak dapat diubah' });
    }

    const nextJudul = judul !== undefined ? String(judul).trim() : data.judul;
    const nextIsi = isi !== undefined ? String(isi).trim() : data.isi;
    if (!nextJudul || !nextIsi) {
      return res.status(400).json({ message: 'judul dan isi keluhan tidak boleh kosong' });
    }
    if (nextJudul.length > 150) {
      return res.status(400).json({ message: 'judul maksimal 150 karakter' });
    }

    await data.update({ judul: nextJudul, isi: nextIsi });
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
    return res.status(200).json({ message: 'Keluhan berhasil dihapus (diarsipkan)' });
  } catch (err) {
    next(err);
  }
};