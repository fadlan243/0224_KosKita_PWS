const db = require('../models');

const Kamar = db.Kamar || db.kamar;
const Pengumuman = db.Pengumuman || db.pengumuman;
const Pembayaran = db.Pembayaran || db.pembayaran;
const Keluhan = db.Keluhan || db.keluhan;

function escapeText(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

exports.ask = async (req, res) => {
  try {
    const rawMessage = (req.body?.message || '').trim();
    if (!rawMessage) {
      return res.status(400).json({ message: 'message wajib diisi' });
    }

    const q = rawMessage.toLowerCase();
    const role = req.user?.role || 'Guest';
    const userId = req.user?.id || null;

    // 1. Cek kamar kosong
    if (q.includes('kamar') && (q.includes('kosong') || q.includes('tersedia') || q.includes('ready'))) {
      let info = 'Silakan cek daftar kamar kosong melalui endpoint GET /api/kamar.';
      if (Kamar) {
        const rows = await Kamar.findAll({ where: { status: 'Kosong' } });
        info = rows.length
          ? `Tersedia ${rows.length} kamar kosong: ${rows.map((r) => r.nomorKamar || r.id).join(', ')}.`
          : 'Saat ini tidak ada kamar berstatus Kosong.';
      }
      return res.json({ intent: 'kamar_kosong', role, reply: info });
    }

    // 2. Pengumuman terbaru
    if (q.includes('pengumuman') || q.includes('info') || q.includes('jadwal')) {
      let info = 'Pengumuman terbaru dapat dilihat di GET /api/pengumuman.';
      if (Pengumuman) {
        const rows = await Pengumuman.findAll({
          order: [['id', 'DESC']],
          limit: 3,
        });
        if (rows.length) {
          info = rows.map((p) => `• ${p.judul}: ${p.isi}`).join('\n');
        }
      }
      return res.json({ intent: 'pengumuman', role, reply: info });
    }

    // 3. Tagihan / pembayaran
    if (q.includes('bayar') || q.includes('tagihan') || q.includes('pembayaran')) {
      let info = 'Untuk cek status tagihan, buka GET /api/pembayaran lalu unggah bukti via POST /api/pembayaran/:id/bukti.';
      if (Pembayaran && userId && role === 'Penghuni') {
        const rows = await Pembayaran.findAll({ where: { status: 'Menunggu' } });
        info = `Ada ${rows.length} pembayaran berstatus Menunggu. ${info}`;
      }
      return res.json({ intent: 'pembayaran', role, reply: info });
    }

    // 4. Keluhan
    if (q.includes('keluhan') || q.includes('rusak') || q.includes('lapor')) {
      let extra = '';
      if (Keluhan && role === 'Penghuni') {
        const aktif = await Keluhan.count();
        extra = ` Total keluhan tercatat di sistem: ${aktif}.`;
      }
      return res.json({
        intent: 'keluhan',
        role,
        reply: `Penghuni aktif dapat mengirim keluhan lewat POST /api/keluhan (judul & isi).${extra}`,
      });
    }

    // 5. Fallback / bantuan
    return res.json({
      intent: 'fallback',
      role,
      reply:
        'Asisten KosKita siap membantu: tanya "kamar kosong", "pengumuman terbaru", "cara bayar tagihan", atau "cara lapor keluhan".',
    });
  } catch (err) {
    return res.status(500).json({
      message: 'Gagal memproses chatbot',
      error: escapeText(err.message),
    });
  }
};

exports.ui = (req, res) => {
  res.type('html').send(`<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>KosKita Chatbot</title>
  <style>
    body{font-family:system-ui,sans-serif;background:#f4f7fc;margin:0;padding:24px;color:#0f172a}
    .card{max-width:640px;margin:0 auto;background:#fff;border-radius:14px;box-shadow:0 8px 24px rgba(13,44,84,.08);overflow:hidden}
    .hdr{background:#0d2c54;color:#fff;padding:16px 20px;font-weight:600}
    .msgs{padding:16px 20px;height:340px;overflow-y:auto;display:flex;flex-direction:column;gap:10px}
    .msg{padding:10px 14px;border-radius:12px;max-width:82%;white-space:pre-line;font-size:14px}
    .bot{background:#eef2ff;align-self:flex-start}
    .user{background:#2563eb;color:#fff;align-self:flex-end}
    .bar{display:flex;gap:8px;padding:12px 16px;border-top:1px solid #e2e8f0}
    input{flex:1;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px}
    button{background:#0d2c54;color:#fff;border:0;padding:10px 16px;border-radius:8px;cursor:pointer;font-weight:600}
  </style>
</head>
<body>
  <div class="card">
    <div class="hdr">KosKita Assistant (PWS)</div>
    <div id="msgs" class="msgs">
      <div class="msg bot">Halo! Tanyakan info kamar kosong, pengumuman, pembayaran, atau keluhan.</div>
    </div>
    <form id="f" class="bar">
      <input id="token" placeholder="Bearer token (opsional)" style="max-width:190px" />
      <input id="input" placeholder="Tulis pertanyaan..." required />
      <button type="submit">Kirim</button>
    </form>
  </div>
  <script>
    const msgs = document.getElementById('msgs');
    const form = document.getElementById('f');
    function addMsg(text, cls) {
      const div = document.createElement('div');
      div.className = 'msg ' + cls;
      div.textContent = text;
      msgs.appendChild(div);
      msgs.scrollTop = msgs.scrollHeight;
    }
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('input');
      const token = document.getElementById('token').value.trim();
      const message = input.value.trim();
      if (!message) return;
      addMsg(message, 'user');
      input.value = '';
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = token.startsWith('Bearer ') ? token : 'Bearer ' + token;
      const res = await fetch('/api/chatbot', {
        method: 'POST',
        headers,
        body: JSON.stringify({ message })
      });
      const data = await res.json();
      addMsg(data.reply || data.message || 'Tidak ada respons', 'bot');
    });
  </script>
</body>
</html>`);
};