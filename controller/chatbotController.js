const db = require('../models');

const Kamar = db.Kamar || db.kamar;
const Penghuni = db.Penghuni || db.penghuni;
const Pembayaran = db.Pembayaran || db.pembayaran;
const Keluhan = db.Keluhan || db.keluhan;
const Pengumuman = db.Pengumuman || db.pengumuman;

function escapeText(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function matchRoomCode(raw) {
  const m = raw.match(/\b([a-zA-Z]+-?\d+)\b/);
  return m ? m[1].toUpperCase() : null;
}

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
      <div class="msg bot">Halo! Tanyakan info dashboard, kamar kosong / kamar A-01, penghuni, tagihan, keluhan, pengumuman senam, atau auth.</div>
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
      const data = await res.json().catch(() => ({}));
      addMsg(data.reply || data.error || data.message || ('HTTP ' + res.status), 'bot');
    });
  </script>
</body>
</html>`);
};

exports.ask = async (req, res) => {
  try {
    const rawMessage = (req.body?.message || '').trim();
    if (!rawMessage) {
      return res.status(400).json({ message: 'message wajib diisi' });
    }

    const q = rawMessage.toLowerCase();
    const role = req.user?.role || 'Guest';
    const userId = req.user?.id || null;
    const isOwner = role === 'Pemilik';

    // 1. Dashboard / Ringkasan
    if (q.includes('dashboard') || q.includes('ringkasan') || q.includes('status kos') || q.includes('rekap')) {
      const parts = [];
      if (Kamar) {
        const allKamar = await Kamar.findAll();
        const kosong = allKamar.filter((r) => r.status === 'Kosong').length;
        parts.push(`Kamar: ${kosong} kosong dari ${allKamar.length}`);
      }
      if (Penghuni) {
        const totalPenghuni = await Penghuni.count();
        parts.push(`Penghuni: ${totalPenghuni}`);
      }
      if (Pembayaran) {
        const pending = await Pembayaran.count({ where: { status: 'Menunggu' } });
        parts.push(`Pembayaran menunggu: ${pending}`);
      }
      if (Keluhan) {
        const totalKeluhan = await Keluhan.count();
        parts.push(`Keluhan: ${totalKeluhan}`);
      }
      return res.json({
        intent: 'dashboard',
        role,
        reply: parts.length
          ? `Ringkasan KosKita (${role}) — ${parts.join(' | ')}. Detail: GET /api/dashboard.`
          : 'Ringkasan tersedia di GET /api/dashboard.',
      });
    }

    // 2. Kamar (spesifik / kosong / semua)
    if (q.includes('kamar')) {
      const kode = matchRoomCode(rawMessage);
      if (Kamar) {
        if (kode) {
          const room = await Kamar.findOne({ where: { nomorKamar: kode } });
          if (room) {
            const harga = room.harga ? `Rp${Number(room.harga).toLocaleString('id-ID')}` : 'cek detail';
            return res.json({
              intent: 'kamar_detail',
              role,
              reply: `Kamar ${room.nomorKamar} — Status: ${room.status}, Harga: ${harga}. Detail: GET /api/kamar/${room.id}.`,
            });
          }
          return res.json({
            intent: 'kamar_detail',
            role,
            reply: `Kamar ${kode} tidak ditemukan. Cek daftar di GET /api/kamar.`,
          });
        }

        if (q.includes('kosong') || q.includes('tersedia') || q.includes('ready')) {
          const rows = await Kamar.findAll({ where: { status: 'Kosong' } });
          return res.json({
            intent: 'kamar_kosong',
            role,
            reply: rows.length
              ? `Tersedia ${rows.length} kamar kosong: ${rows.map((r) => r.nomorKamar || r.id).join(', ')}.`
              : 'Saat ini tidak ada kamar berstatus Kosong.',
          });
        }

        const rows = await Kamar.findAll();
        return res.json({
          intent: 'kamar_list',
          role,
          reply: rows.length
            ? `Total ${rows.length} kamar: ${rows.map((r) => `${r.nomorKamar || r.id} (${r.status})`).join(', ')}.`
            : 'Belum ada data kamar. Endpoint: GET /api/kamar.',
        });
      }
      return res.json({ intent: 'kamar', role, reply: 'Kelola kamar via GET/POST/PUT/DELETE /api/kamar.' });
    }

    // 3. Penghuni
    if (q.includes('penghuni') || q.includes('checkout') || q.includes('keluar')) {
      let info = isOwner
        ? 'Pemilik dapat mengelola penghuni di GET/POST/PUT /api/penghuni dan tandai keluar via PUT /api/penghuni/:id/keluar.'
        : 'Data penghuni dikelola oleh Pemilik (GET /api/penghuni untuk akses terotorisasi).';
      if (Penghuni && isOwner) {
        const rows = await Penghuni.findAll({ limit: 10 });
        info = `Total penghuni terdata: ${rows.length}. ${info}`;
      }
      return res.json({ intent: 'penghuni', role, reply: info });
    }

    // 4. Pembayaran / Tagihan
    if (q.includes('bayar') || q.includes('tagihan') || q.includes('pembayaran') || q.includes('bukti') || q.includes('verifikasi')) {
      let info = 'Cek tagihan di GET /api/pembayaran. Penghuni unggah bukti via POST /api/pembayaran/:id/bukti; Pemilik verifikasi via PUT /api/pembayaran/:id/verifikasi.';
      if (Pembayaran) {
        const where = !isOwner && userId ? { userId } : {};
        const rows = await Pembayaran.findAll({ where, limit: 5, order: [['id', 'DESC']] }).catch(() => []);
        if (rows.length) {
          const ringkas = rows.map((p) => `#${p.id} (${p.status})`).join(', ');
          info = `Riwayat terbaru: ${ringkas}. ${info}`;
        }
      }
      return res.json({ intent: 'pembayaran', role, reply: info });
    }

    // 5. Keluhan
    if (q.includes('keluhan') || q.includes('rusak') || q.includes('lapor')) {
      let info = 'Penghuni kirim keluhan lewat POST /api/keluhan (judul & isi); pantau & ubah status via GET/PUT /api/keluhan.';
      if (Keluhan) {
        const where = !isOwner && userId ? { userId } : {};
        const rows = await Keluhan.findAll({ where, limit: 5, order: [['id', 'DESC']] }).catch(() => []);
        if (rows.length) {
          const ringkas = rows.map((k) => `${k.judul || `#${k.id}`} [${k.status || 'Baru'}]`).join(', ');
          info = `Keluhan tercatat: ${ringkas}. ${info}`;
        }
      }
      return res.json({ intent: 'keluhan', role, reply: info });
    }

    // 6. Pengumuman (dengan filter kata kunci bila ada)
    if (q.includes('pengumuman') || q.includes('info') || q.includes('jadwal')) {
      if (Pengumuman) {
        const rows = await Pengumuman.findAll({ order: [['id', 'DESC']], limit: 10 });
        const tokens = q
          .replace(/\b(pengumuman|terbaru|info|jadwal|kos|apa|saja)\b/g, ' ')
          .trim()
          .split(/\s+/)
          .filter((t) => t.length >= 3);

        const filtered = tokens.length
          ? rows.filter((p) => {
              const hay = `${p.judul || ''} ${p.isi || ''}`.toLowerCase();
              return tokens.some((t) => hay.includes(t));
            })
          : rows;

        const chosen = (filtered.length ? filtered : rows).slice(0, 3);
        if (chosen.length) {
          return res.json({
            intent: 'pengumuman',
            role,
            reply: chosen.map((p) => `• ${p.judul}: ${p.isi}`).join('\n'),
          });
        }
      }
      return res.json({ intent: 'pengumuman', role, reply: 'Lihat pengumuman di GET /api/pengumuman.' });
    }

    // 7. Auth / Login / Token
    if (q.includes('login') || q.includes('auth') || q.includes('token') || q.includes('register') || q.includes('logout')) {
      return res.json({
        intent: 'auth',
        role,
        reply: 'Auth: POST /api/auth/register, POST /api/auth/login (ambil accessToken JWT), POST /api/auth/refresh, POST /api/auth/logout.',
      });
    }

    // 8. Bantuan / Daftar Fitur
    if (q.includes('help') || q.includes('bantuan') || q.includes('fitur') || q.includes('menu')) {
      return res.json({
        intent: 'help',
        role,
        reply:
          'Fitur yang bisa ditanya: "dashboard/ringkasan", "kamar kosong" / "kamar A-01", "penghuni", "pembayaran/tagihan", "keluhan", "pengumuman senam", dan "auth/login".',
      });
    }

    // 9. Fallback
    return res.json({
      intent: 'fallback',
      role,
      reply:
        'Pertanyaan belum dikenali. Coba: "dashboard", "kamar kosong", "kamar A-01", "penghuni", "tagihan saya", "keluhan saya", "pengumuman senam", atau "bantuan".',
    });
  } catch (err) {
    return res.status(500).json({
      message: 'Gagal memproses chatbot',
      error: escapeText(err.message),
    });
  }
};