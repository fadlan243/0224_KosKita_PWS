const express = require('express');
const router = express.Router();

const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const uploadMiddleware = require('../middleware/uploadMiddleware');

const authController = require('../controller/authController');
const kamarController = require('../controller/kamarController');
const penghuniController = require('../controller/penghuniController');
const pembayaranController = require('../controller/pembayaranController');
const keluhanController = require('../controller/keluhanController');
const pengumumanController = require('../controller/pengumumanController');
const dashboardController = require('../controller/dashboardController');
const chatbotController = require('../controller/chatbotController');

// Auth
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.post('/auth/refresh', authController.refresh);
router.post('/auth/logout', authMiddleware, authController.logout);

// Kamar
router.get('/kamar', authMiddleware, kamarController.getAll);
router.get('/kamar/:id', authMiddleware, kamarController.getById);
router.post('/kamar', authMiddleware, roleMiddleware('Pemilik'), uploadMiddleware.single('foto'), kamarController.create);
router.put('/kamar/:id', authMiddleware, roleMiddleware('Pemilik'), uploadMiddleware.single('foto'), kamarController.update);
router.delete('/kamar/:id', authMiddleware, roleMiddleware('Pemilik'), kamarController.remove);

// Penghuni
router.get('/penghuni', authMiddleware, penghuniController.getAll);
router.get('/penghuni/:id', authMiddleware, penghuniController.getById);
router.post('/penghuni', authMiddleware, roleMiddleware('Pemilik'), penghuniController.create);
router.put('/penghuni/:id', authMiddleware, roleMiddleware('Pemilik'), penghuniController.update);
router.put('/penghuni/:id/keluar', authMiddleware, roleMiddleware('Pemilik'), penghuniController.tandaiKeluar);
router.delete('/penghuni/:id', authMiddleware, roleMiddleware('Pemilik'), penghuniController.remove);

// Pembayaran
router.get('/pembayaran', authMiddleware, pembayaranController.getAll);
router.get('/pembayaran/:id', authMiddleware, pembayaranController.getById);
router.post('/pembayaran', authMiddleware, roleMiddleware('Pemilik'), pembayaranController.create);
router.put('/pembayaran/:id', authMiddleware, roleMiddleware('Pemilik'), pembayaranController.update);
router.delete('/pembayaran/:id', authMiddleware, roleMiddleware('Pemilik'), pembayaranController.remove);
router.post('/pembayaran/:id/bukti', authMiddleware, roleMiddleware('Penghuni'), uploadMiddleware.single('bukti'), pembayaranController.uploadBukti);
router.put('/pembayaran/:id/verifikasi', authMiddleware, roleMiddleware('Pemilik'), pembayaranController.verifikasi);

// Keluhan
router.get('/keluhan', authMiddleware, keluhanController.getAll);
router.get('/keluhan/:id', authMiddleware, keluhanController.getById);
router.post('/keluhan', authMiddleware, roleMiddleware('Penghuni'), keluhanController.create);
router.put('/keluhan/:id', authMiddleware, keluhanController.update);
router.delete('/keluhan/:id', authMiddleware, keluhanController.remove);

// Pengumuman
router.get('/pengumuman', authMiddleware, pengumumanController.getAll);
router.get('/pengumuman/:id', authMiddleware, pengumumanController.getById);
router.post('/pengumuman', authMiddleware, roleMiddleware('Pemilik'), pengumumanController.create);
router.put('/pengumuman/:id', authMiddleware, roleMiddleware('Pemilik'), pengumumanController.update);
router.delete('/pengumuman/:id', authMiddleware, roleMiddleware('Pemilik'), pengumumanController.remove);

// Dashboard
router.get('/dashboard', authMiddleware, dashboardController.getSummary);


// Chatbot
router.get('/chatbot/ui', chatbotController.ui);
router.post('/chatbot', authMiddleware, chatbotController.ask);

module.exports = router;