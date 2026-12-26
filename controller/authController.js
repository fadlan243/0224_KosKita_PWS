const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User, RefreshToken } = require('../models');

const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { id: user.id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES || '15m' }
  );
  const refreshToken = jwt.sign(
    { id: user.id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d' }
  );
  return { accessToken, refreshToken };
};

exports.register = async (req, res, next) => {
  try {
    const { nama, email, password, konfirmasiPassword } = req.body;
    if (!nama || !email || !password || !konfirmasiPassword) {
      return res.status(400).json({ message: 'Semua field wajib diisi' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password minimal 8 karakter' });
    }
    if (password !== konfirmasiPassword) {
      return res.status(400).json({ message: 'Konfirmasi password tidak cocok' });
    }

    const exists = await User.findOne({ where: { email } });
    if (exists) {
      return res.status(409).json({ message: 'Email sudah terdaftar' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      nama,
      email,
      passwordHash,
      role: 'Penghuni',
    });

    return res.status(201).json({
      message: 'Registrasi berhasil',
      data: { id: user.id, nama: user.nama, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email dan password wajib diisi' });
    }

    const user = await User.findOne({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Email atau password salah' });
    }

    const { accessToken, refreshToken } = generateTokens(user);
    const expiredAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await RefreshToken.create({
      userId: user.id,
      token: refreshToken,
      expiredAt,
      isRevoked: false,
    });

    return res.status(200).json({
      message: 'Login berhasil',
      accessToken,
      refreshToken,
      user: { id: user.id, nama: user.nama, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
};

exports.refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ message: 'Refresh token wajib diisi' });
    }

    const stored = await RefreshToken.findOne({
      where: { token: refreshToken, isRevoked: false },
    });
    if (!stored || new Date() > stored.expiredAt) {
      return res.status(401).json({
        message: 'Refresh token tidak valid atau kedaluwarsa',
      });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findByPk(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'Pengguna tidak ditemukan' });
    }

    const accessToken = jwt.sign(
      { id: user.id, role: user.role, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES || '15m' }
    );

    return res.status(200).json({ accessToken });
  } catch (err) {
    return res.status(401).json({ message: 'Refresh token tidak valid' });
  }
};

exports.logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await RefreshToken.update(
        { isRevoked: true },
        { where: { token: refreshToken } }
      );
    }
    return res.status(200).json({ message: 'Logout berhasil' });
  } catch (err) {
    next(err);
  }
};