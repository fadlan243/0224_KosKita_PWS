const { Op } = require('sequelize');
const { sequelize, Penghuni, Kamar, User, Pembayaran, Keluhan } = require('../models');

const userAttrs = ['id', 'nama', 'email', 'role'];

const isFutureDate = (dateStr) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const inputDate = new Date(dateStr);
  if (Number.isNaN(inputDate.getTime())) return 'INVALID';
  inputDate.setHours(0, 0, 0, 0);
  return inputDate > today;
};

exports.getAll = async (req, res, next) => {
  try {
    const { q, status } = req.query;
    const where = {};
    if (status) where.status = status;
    if (req.user.role === 'Penghuni') where.userId = req.user.id;
    if (q) {
      const keyword = q.trim();
      where[Op.or] = [
        { noHp: { [Op.iLike]: `%${keyword}%` } },
        { '$User.nama$': { [Op.iLike]: `%${keyword}%` } },
        { '$Kamar.nomorKamar$': { [Op.iLike]: `%${keyword}%` } },
      ];
    }
    const data = await Penghuni.findAll({
      where,
      include: [
        { model: User, attributes: userAttrs },
        { model: Kamar },
      ],
      order: [['id', 'DESC']],
    });
    return res.status(200).json({ data });
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const penghuni = await Penghuni.findByPk(req.params.id, {
      include: [
        { model: User, attributes: userAttrs },
        { model: Kamar },
      ],
    });
    if (!penghuni) return res.status(404).json({ message: 'Penghuni tidak ditemukan' });
    if (req.user.role === 'Penghuni' && penghuni.userId !== req.user.id) {
      return res.status(403).json({ message: 'Akses ditolak' });
    }
    return res.status(200).json({ data: penghuni });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const { userId, kamarId, noHp, tanggalMasuk } = req.body || {};
    const noHpTrim = typeof noHp === 'string' ? noHp.trim() : '';

    if (!userId || !kamarId || !noHpTrim || !tanggalMasuk) {
      await t.rollback();
      return res.status(400).json({ message: 'userId, kamarId, noHp, dan tanggalMasuk wajib diisi' });
    }
    if (!/^\d+$/.test(noHpTrim)) {
      await t.rollback();
      return res.status(400).json({ message: 'noHp hanya boleh berisi angka' });
    }
    const futureCheck = isFutureDate(tanggalMasuk);
    if (futureCheck === 'INVALID') {
      await t.rollback();
      return res.status(400).json({ message: 'Format tanggalMasuk tidak valid' });
    }
    if (futureCheck === true) {
      await t.rollback();
      return res.status(400).json({ message: 'tanggalMasuk tidak boleh melebihi tanggal hari ini' });
    }

    const user = await User.findByPk(userId, { transaction: t });
    if (!user) {
      await t.rollback();
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const kamar = await Kamar.findByPk(kamarId, { transaction: t });
    if (!kamar) {
      await t.rollback();
      return res.status(404).json({ message: 'Kamar tidak ditemukan' });
    }
    if (kamar.status !== 'Kosong') {
      await t.rollback();
      return res.status(409).json({ message: 'Kamar sedang terisi atau nonaktif' });
    }

    const existing = await Penghuni.findOne({ where: { userId }, transaction: t });
    if (existing) {
      await t.rollback();
      return res.status(409).json({ message: 'User sudah terdaftar sebagai penghuni' });
    }

    const penghuni = await Penghuni.create(
      { userId, kamarId, noHp: noHpTrim, tanggalMasuk, status: 'Aktif' },
      { transaction: t }
    );
    await kamar.update({ status: 'Terisi' }, { transaction: t });
    await t.commit();
    return res.status(201).json({ message: 'Penghuni berhasil ditambahkan', data: penghuni });
  } catch (err) {
    await t.rollback();
    next(err);
  }
};

exports.update = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const penghuni = await Penghuni.findByPk(req.params.id, { transaction: t });
    if (!penghuni) {
      await t.rollback();
      return res.status(404).json({ message: 'Penghuni tidak ditemukan' });
    }

    const { kamarId, noHp, tanggalMasuk } = req.body || {};
    let nextNoHp = penghuni.noHp;
    if (noHp !== undefined) {
      if (typeof noHp !== 'string' || !noHp.trim()) {
        await t.rollback();
        return res.status(400).json({ message: 'noHp tidak boleh kosong' });
      }
      const trimmed = noHp.trim();
      if (!/^\d+$/.test(trimmed)) {
        await t.rollback();
        return res.status(400).json({ message: 'noHp hanya boleh berisi angka' });
      }
      nextNoHp = trimmed;
    }

    let nextTanggalMasuk = penghuni.tanggalMasuk;
    if (tanggalMasuk !== undefined) {
      const futureCheck = isFutureDate(tanggalMasuk);
      if (futureCheck === 'INVALID') {
        await t.rollback();
        return res.status(400).json({ message: 'Format tanggalMasuk tidak valid' });
      }
      if (futureCheck === true) {
        await t.rollback();
        return res.status(400).json({ message: 'tanggalMasuk tidak boleh melebihi tanggal hari ini' });
      }
      nextTanggalMasuk = tanggalMasuk;
    }

    if (kamarId && Number(kamarId) !== penghuni.kamarId) {
      const kamarBaru = await Kamar.findByPk(kamarId, { transaction: t });
      if (!kamarBaru) {
        await t.rollback();
        return res.status(404).json({ message: 'Kamar tujuan tidak ditemukan' });
      }
      if (kamarBaru.status !== 'Kosong') {
        await t.rollback();
        return res.status(409).json({ message: 'Kamar tujuan sedang terisi atau nonaktif' });
      }
      await Kamar.update({ status: 'Kosong' }, { where: { id: penghuni.kamarId }, transaction: t });
      await kamarBaru.update({ status: 'Terisi' }, { transaction: t });
    }

    await penghuni.update(
      {
        kamarId: kamarId ?? penghuni.kamarId,
        noHp: nextNoHp,
        tanggalMasuk: nextTanggalMasuk,
      },
      { transaction: t }
    );
    await t.commit();
    return res.status(200).json({ message: 'Data penghuni berhasil diperbarui', data: penghuni });
  } catch (err) {
    await t.rollback();
    next(err);
  }
};

exports.tandaiKeluar = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const penghuni = await Penghuni.findByPk(req.params.id, { transaction: t });
    if (!penghuni) {
      await t.rollback();
      return res.status(404).json({ message: 'Penghuni tidak ditemukan' });
    }
    if (penghuni.status === 'Keluar') {
      await t.rollback();
      return res.status(409).json({ message: 'Penghuni sudah berstatus Keluar' });
    }

    const { tanggalKeluar } = req.body || {};
    if (!tanggalKeluar) {
      await t.rollback();
      return res.status(400).json({ message: 'tanggalKeluar wajib diisi' });
    }
    if (new Date(tanggalKeluar) < new Date(penghuni.tanggalMasuk)) {
      await t.rollback();
      return res.status(400).json({ message: 'Tanggal keluar tidak boleh lebih awal dari tanggal masuk' });
    }

    await penghuni.update({ status: 'Keluar', tanggalKeluar }, { transaction: t });
    await Kamar.update({ status: 'Kosong' }, { where: { id: penghuni.kamarId }, transaction: t });
    await t.commit();
    return res.status(200).json({ message: 'Penghuni berhasil ditandai keluar', data: penghuni });
  } catch (err) {
    await t.rollback();
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const penghuni = await Penghuni.findByPk(req.params.id, { transaction: t });
    if (!penghuni) {
      await t.rollback();
      return res.status(404).json({ message: 'Penghuni tidak ditemukan' });
    }

    const [jmlPembayaran, jmlKeluhan] = await Promise.all([
      Pembayaran.count({ where: { penghuniId: penghuni.id }, transaction: t }),
      Keluhan.count({ where: { penghuniId: penghuni.id }, transaction: t }),
    ]);

    if (jmlPembayaran > 0 || jmlKeluhan > 0) {
      await t.rollback();
      return res.status(409).json({
        message:
          'Penghuni tidak dapat dihapus karena memiliki riwayat pembayaran atau keluhan. Gunakan endpoint PUT /api/penghuni/:id/keluar untuk menandai keluar.',
      });
    }

    if (penghuni.status === 'Aktif') {
      await Kamar.update({ status: 'Kosong' }, { where: { id: penghuni.kamarId }, transaction: t });
    }
    await penghuni.destroy({ transaction: t });
    await t.commit();
    return res.status(200).json({ message: 'Data penghuni berhasil dihapus' });
  } catch (err) {
    await t.rollback();
    next(err);
  }
};