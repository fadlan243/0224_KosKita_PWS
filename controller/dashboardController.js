const { Kamar, Penghuni, Pembayaran, Keluhan, Pengumuman } = require('../models');

exports.getSummary = async (req, res, next) => {
  try {
    if (req.user.role === 'Pemilik') {
      const [
        totalKamar,
        kamarKosong,
        kamarTerisi,
        penghuniAktif,
        pembayaranMenunggu,
        keluhanBaru,
      ] = await Promise.all([
        Kamar.count(),
        Kamar.count({ where: { status: 'Kosong' } }),
        Kamar.count({ where: { status: 'Terisi' } }),
        Penghuni.count({ where: { status: 'Aktif' } }),
        Pembayaran.count({ where: { status: 'Menunggu' } }),
        Keluhan.count({ where: { status: 'Baru' } }),
      ]);
      return res.status(200).json({
        role: 'Pemilik',
        data: {
          totalKamar,
          kamarKosong,
          kamarTerisi,
          penghuniAktif,
          pembayaranMenunggu,
          keluhanBaru,
        },
      });
    }

    const penghuni = await Penghuni.findOne({
      where: { userId: req.user.id },
      include: [{ model: Kamar }],
    });
    const tagihanBelum = penghuni
      ? await Pembayaran.count({ where: { penghuniId: penghuni.id, status: 'Belum' } })
      : 0;
    const keluhanAktif = penghuni
      ? await Keluhan.count({ where: { penghuniId: penghuni.id, status: 'Baru' } })
      : 0;
    const pengumumanTerbaru = await Pengumuman.findAll({
      order: [['createdAt', 'DESC']],
      limit: 3,
    });

    return res.status(200).json({
      role: 'Penghuni',
      data: {
        kamar: penghuni ? penghuni.Kamar : null,
        tagihanBelum,
        keluhanAktif,
        pengumumanTerbaru,
      },
    });
  } catch (err) {
    next(err);
  }
};