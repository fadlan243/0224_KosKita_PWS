const { Op } = require('sequelize');
const { Kamar, Penghuni } = require('../models');
const { uploadToSupabase, deleteFromSupabase } = require('../config/supabase');

const VALID_TIPE = ['Standard', 'Deluxe', 'VIP'];
const VALID_STATUS = ['Kosong', 'Terisi', 'Nonaktif'];
const MAX_HARGA = 3000000;

exports.getAll = async (req, res, next) => {
  try {
    const { q, status } = req.query;
    const where = {};

    if (status) {
      if (!VALID_STATUS.includes(status)) {
        return res.status(400).json({ message: 'Status harus Kosong, Terisi, atau Nonaktif' });
      }
      where.status = status;
    }

    if (q) {
      const keyword = q.trim();
      where[Op.or] = [
        { nomorKamar: { [Op.iLike]: `%${keyword}%` } },
        { tipe: { [Op.iLike]: `%${keyword}%` } },
      ];
    }

    const data = await Kamar.findAll({
      where,
      order: [['id', 'ASC']],
    });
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
    const { nomorKamar, tipe, hargaPerBulan, fasilitas, status } = req.body || {};

    const nomorNorm = typeof nomorKamar === 'string' ? nomorKamar.trim().toUpperCase() : '';
    if (!nomorNorm || !tipe || hargaPerBulan === undefined || hargaPerBulan === '') {
      return res.status(400).json({ message: 'nomorKamar, tipe, dan hargaPerBulan wajib diisi' });
    }
    if (nomorNorm.length > 10) {
      return res.status(400).json({ message: 'nomorKamar maksimal 10 karakter' });
    }
    if (!VALID_TIPE.includes(tipe)) {
      return res.status(400).json({ message: 'tipe kamar harus Standard, Deluxe, atau VIP' });
    }

    const hargaNum = Number(hargaPerBulan);
    if (Number.isNaN(hargaNum) || hargaNum < 1 || hargaNum > MAX_HARGA) {
      return res.status(400).json({ message: 'hargaPerBulan harus berupa angka antara Rp1 sampai Rp3.000.000' });
    }

    const statusFinal = status || 'Kosong';
    if (!VALID_STATUS.includes(statusFinal)) {
      return res.status(400).json({ message: 'Status harus Kosong, Terisi, atau Nonaktif' });
    }

    const existing = await Kamar.findOne({
      where: { nomorKamar: { [Op.iLike]: nomorNorm } },
    });
    if (existing) {
      return res.status(409).json({ message: 'Nomor kamar sudah digunakan' });
    }

    let fotoPath = null;
    if (req.file) {
      fotoPath = await uploadToSupabase(req.file, 'kamar');
    }

    const data = await Kamar.create({
      nomorKamar: nomorNorm,
      tipe,
      hargaPerBulan: hargaNum,
      fasilitas: typeof fasilitas === 'string' ? fasilitas.trim() : '',
      status: statusFinal,
      fotoPath,
    });

    return res.status(201).json({ message: 'Kamar berhasil ditambahkan', data });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const kamar = await Kamar.findByPk(req.params.id);
    if (!kamar) return res.status(404).json({ message: 'Kamar tidak ditemukan' });

    const { nomorKamar, tipe, hargaPerBulan, fasilitas, status } = req.body || {};

    let nextNomor = kamar.nomorKamar;
    if (nomorKamar !== undefined) {
      nextNomor = typeof nomorKamar === 'string' ? nomorKamar.trim().toUpperCase() : '';
      if (!nextNomor) {
        return res.status(400).json({ message: 'nomorKamar tidak boleh kosong' });
      }
      if (nextNomor.length > 10) {
        return res.status(400).json({ message: 'nomorKamar maksimal 10 karakter' });
      }
      if (nextNomor.toLowerCase() !== kamar.nomorKamar.toLowerCase()) {
        const existing = await Kamar.findOne({
          where: {
            nomorKamar: { [Op.iLike]: nextNomor },
            id: { [Op.ne]: kamar.id },
          },
        });
        if (existing) {
          return res.status(409).json({ message: 'Nomor kamar sudah digunakan' });
        }
      }
    }

    let nextTipe = kamar.tipe;
    if (tipe !== undefined) {
      if (!VALID_TIPE.includes(tipe)) {
        return res.status(400).json({ message: 'tipe kamar harus Standard, Deluxe, atau VIP' });
      }
      nextTipe = tipe;
    }

    let nextHarga = kamar.hargaPerBulan;
    if (hargaPerBulan !== undefined && hargaPerBulan !== '') {
      const hargaNum = Number(hargaPerBulan);
      if (Number.isNaN(hargaNum) || hargaNum < 1 || hargaNum > MAX_HARGA) {
        return res.status(400).json({ message: 'hargaPerBulan harus berupa angka antara Rp1 sampai Rp3.000.000' });
      }
      nextHarga = hargaNum;
    }

    let nextStatus = kamar.status;
    if (status !== undefined) {
      if (!VALID_STATUS.includes(status)) {
        return res.status(400).json({ message: 'Status harus Kosong, Terisi, atau Nonaktif' });
      }
      if (status === 'Nonaktif') {
        const penghuniAktif = await Penghuni.findOne({
          where: { kamarId: kamar.id, status: 'Aktif' },
        });
        if (penghuniAktif) {
          return res.status(409).json({ message: 'Kamar yang masih memiliki penghuni aktif tidak boleh dinonaktifkan' });
        }
      }
      nextStatus = status;
    }

    let nextFotoPath = kamar.fotoPath;
    if (req.file) {
      const newUrl = await uploadToSupabase(req.file, 'kamar');
      if (kamar.fotoPath) {
        await deleteFromSupabase(kamar.fotoPath);
      }
      nextFotoPath = newUrl;
    }

    await kamar.update({
      nomorKamar: nextNomor,
      tipe: nextTipe,
      hargaPerBulan: nextHarga,
      fasilitas: fasilitas !== undefined ? String(fasilitas).trim() : kamar.fasilitas,
      status: nextStatus,
      fotoPath: nextFotoPath,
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

    const jmlPenghuni = await Penghuni.count({ where: { kamarId: kamar.id } });
    if (jmlPenghuni > 0) {
      return res.status(409).json({
        message: 'Kamar tidak dapat dihapus karena masih memiliki data penghuni terkait',
      });
    }

    if (kamar.fotoPath) {
      await deleteFromSupabase(kamar.fotoPath);
    }

    await kamar.destroy();
    return res.status(200).json({ message: 'Kamar berhasil dihapus' });
  } catch (err) {
    next(err);
  }
};