const { Op } = require('sequelize');
const { Kamar, Penghuni } = require('../models');
const { uploadToSupabase } = require('../config/supabase');

exports.getAll = async (req, res, next) => {
  try {
    const { q, status } = req.query;
    const where = {};
    if (status) where.status = status;
    if (q) {
      where[Op.or] = [
        { nomorKamar: { [Op.iLike]: `%${q}%` } },
        { tipe: { [Op.iLike]: `%${q}%` } },
        { fasilitas: { [Op.iLike]: `%${q}%` } },
      ];
    }
    const data = await Kamar.findAll({ where, order: [['nomorKamar', 'ASC']] });
    return res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const kamar = await Kamar.findByPk(req.params.id);
    if (!kamar) return res.status(404).json({ message: 'Kamar tidak ditemukan' });
    return res.status(200).json({ data: kamar });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { nomorKamar, tipe, hargaPerBulan, fasilitas, status } = req.body;
    if (!nomorKamar || !tipe || !hargaPerBulan) {
      return res.status(400).json({ message: 'nomorKamar, tipe, dan hargaPerBulan wajib diisi' });
    }
    const exists = await Kamar.findOne({ where: { nomorKamar } });
    if (exists) {
      return res.status(409).json({ message: 'Nomor kamar sudah digunakan' });
    }

    let fotoPath = null;
    if (req.file) {
      fotoPath = await uploadToSupabase(req.file, 'kamar');
    }

    const kamar = await Kamar.create({
      nomorKamar,
      tipe,
      hargaPerBulan,
      fasilitas,
      status: status || 'Kosong',
      fotoPath,
    });
    return res.status(201).json({ message: 'Kamar berhasil ditambahkan', data: kamar });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const kamar = await Kamar.findByPk(req.params.id);
    if (!kamar) return res.status(404).json({ message: 'Kamar tidak ditemukan' });

    const { nomorKamar, tipe, hargaPerBulan, fasilitas, status } = req.body;
    if (nomorKamar && nomorKamar !== kamar.nomorKamar) {
      const exists = await Kamar.findOne({ where: { nomorKamar } });
      if (exists) return res.status(409).json({ message: 'Nomor kamar sudah digunakan' });
    }

    let fotoPath = kamar.fotoPath;
    if (req.file) {
      fotoPath = await uploadToSupabase(req.file, 'kamar');
    }

    await kamar.update({
      nomorKamar: nomorKamar ?? kamar.nomorKamar,
      tipe: tipe ?? kamar.tipe,
      hargaPerBulan: hargaPerBulan ?? kamar.hargaPerBulan,
      fasilitas: fasilitas ?? kamar.fasilitas,
      status: status ?? kamar.status,
      fotoPath,
    });
    return res.status(200).json({ message: 'Kamar berhasil diperbarui', data: kamar });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const kamar = await Kamar.findByPk(req.params.id);
    if (!kamar) return res.status(404).json({ message: 'Kamar tidak ditemukan' });

    const riwayat = await Penghuni.count({ where: { kamarId: kamar.id } });
    if (riwayat > 0) {
      return res.status(409).json({
        message: 'Kamar tidak dapat dihapus karena memiliki riwayat penghuni. Ubah status menjadi Nonaktif.',
      });
    }
    await kamar.destroy();
    return res.status(200).json({ message: 'Kamar berhasil dihapus' });
  } catch (err) {
    next(err);
  }
};