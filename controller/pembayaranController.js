const { Op } = require('sequelize');
const { Pembayaran, Penghuni, User, Kamar } = require('../models');
const { uploadToSupabase } = require('../config/supabase');

exports.getAll = async (req, res, next) => {
  try {
    const { q, status, bulan, tahun } = req.query;
    const where = {};
    if (status) where.status = status;
    if (bulan) where.bulan = bulan;
    if (tahun) where.tahun = tahun;

    if (q) {
      where[Op.or] = [
        { '$Penghuni.User.nama$': { [Op.iLike]: `%${q}%` } },
        { '$Penghuni.Kamar.nomorKamar$': { [Op.iLike]: `%${q}%` } },
      ];
    }

    const includePenghuni = {
      model: Penghuni,
      include: [
        { model: User, attributes: ['id', 'nama', 'email'] },
        { model: Kamar, attributes: ['id', 'nomorKamar', 'tipe'] },
      ],
    };
    if (req.user.role === 'Penghuni') {
      includePenghuni.where = { userId: req.user.id };
    }

    const data = await Pembayaran.findAll({
      where,
      include: [includePenghuni],
      order: [['tahun', 'DESC'], ['bulan', 'DESC']],
    });
    return res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const data = await Pembayaran.findByPk(req.params.id, {
      include: [
        {
          model: Penghuni,
          include: [
            { model: User, attributes: ['id', 'nama', 'email'] },
            { model: Kamar, attributes: ['id', 'nomorKamar', 'tipe'] },
          ],
        },
      ],
    });
    if (!data) return res.status(404).json({ message: 'Tagihan tidak ditemukan' });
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
    const { penghuniId, bulan, tahun, jumlah } = req.body;
    if (!penghuniId || !bulan || !tahun || !jumlah) {
      return res.status(400).json({ message: 'penghuniId, bulan, tahun, dan jumlah wajib diisi' });
    }

    const bulanNum = Number(bulan);
    const tahunNum = Number(tahun);
    const jumlahNum = Number(jumlah);
    if (!Number.isInteger(bulanNum) || bulanNum < 1 || bulanNum > 12) {
      return res.status(400).json({ message: 'bulan harus berupa angka bulat antara 1 sampai 12' });
    }
    if (!Number.isInteger(tahunNum) || tahunNum < 2000) {
      return res.status(400).json({ message: 'tahun tidak valid' });
    }
    if (Number.isNaN(jumlahNum) || jumlahNum <= 0) {
      return res.status(400).json({ message: 'jumlah harus lebih dari 0' });
    }

    const penghuni = await Penghuni.findByPk(penghuniId);
    if (!penghuni) {
      return res.status(404).json({ message: 'Penghuni tidak ditemukan' });
    }

    const exists = await Pembayaran.findOne({
      where: { penghuniId, bulan: bulanNum, tahun: tahunNum },
    });
    if (exists) {
      return res.status(409).json({ message: 'Tagihan untuk bulan dan tahun tersebut sudah ada' });
    }

    const data = await Pembayaran.create({
      penghuniId,
      bulan: bulanNum,
      tahun: tahunNum,
      jumlah: jumlahNum,
      status: 'Belum',
      alasanPenolakan: null,
    });
    return res.status(201).json({ message: 'Tagihan berhasil dibuat', data });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const data = await Pembayaran.findByPk(req.params.id);
    if (!data) return res.status(404).json({ message: 'Tagihan tidak ditemukan' });
    const { bulan, tahun, jumlah, status } = req.body;
    await data.update({
      bulan: bulan ?? data.bulan,
      tahun: tahun ?? data.tahun,
      jumlah: jumlah ?? data.jumlah,
      status: status ?? data.status,
    });
    return res.status(200).json({ message: 'Tagihan berhasil diperbarui', data });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const data = await Pembayaran.findByPk(req.params.id);
    if (!data) return res.status(404).json({ message: 'Tagihan tidak ditemukan' });
    await data.destroy();
    return res.status(200).json({ message: 'Tagihan berhasil dihapus' });
  } catch (err) {
    next(err);
  }
};

exports.uploadBukti = async (req, res, next) => {
  try {
    const data = await Pembayaran.findByPk(req.params.id, { include: [Penghuni] });
    if (!data) return res.status(404).json({ message: 'Tagihan tidak ditemukan' });
    if (data.Penghuni.userId !== req.user.id) {
      return res.status(403).json({ message: 'Akses ditolak' });
    }
    if (!req.file) {
      return res.status(400).json({ message: 'File bukti transfer wajib diunggah' });
    }

    const buktiPath = await uploadToSupabase(req.file, 'bukti');

    await data.update({
      buktiPath,
      tanggalBayar: new Date(),
      status: 'Menunggu',
      alasanPenolakan: null, // Reset alasan penolakan saat upload ulang
    });
    return res.status(200).json({ message: 'Bukti transfer berhasil diunggah', data });
  } catch (err) {
    next(err);
  }
};

exports.verifikasi = async (req, res, next) => {
  try {
    const data = await Pembayaran.findByPk(req.params.id);
    if (!data) return res.status(404).json({ message: 'Tagihan tidak ditemukan' });
    const { status, alasanPenolakan } = req.body; // 'Lunas' atau 'Belum'

    if (!['Lunas', 'Belum'].includes(status)) {
      return res.status(400).json({ message: 'Status verifikasi harus Lunas atau Belum' });
    }
    if (status === 'Belum' && (!alasanPenolakan || !alasanPenolakan.trim())) {
      return res.status(400).json({
        message: 'Alasan penolakan wajib diisi saat menolak bukti pembayaran',
      });
    }

    await data.update({
      status,
      alasanPenolakan: status === 'Belum' ? alasanPenolakan.trim() : null,
    });
    return res.status(200).json({
      message:
        status === 'Lunas'
          ? 'Pembayaran berhasil diverifikasi sebagai Lunas'
          : 'Bukti pembayaran ditolak, status dikembalikan ke Belum',
      data,
    });
  } catch (err) {
    next(err);
  }
};