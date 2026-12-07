'use strict';

/* ===== Pengaturan =====
   WEBHOOK (opsional): URL Google Apps Script yang menyimpan skor ke Google Sheets,
   supaya papan peringkat dipakai bersama satu kelas. Kosongkan jika tidak dipakai. */
const WEBHOOK = 'https://script.google.com/macros/s/AKfycbzcN5RQAjPD-SpqeCdNh5hLWy_viF1fnJe1VbTZ3Au69uuIAEECpr9Cj0qbW-2aL-ep/exec';
const KEY = 'warna-warni-quest-v1';

const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ===== Penyimpanan ===== */
const fresh = () => ({ name: '', best: {}, stars: {}, board: [], mute: false });
let S = (() => { try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY))); } catch { return fresh(); } })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* abaikan */ } };

/* ===== Ikon (SVG) ===== */
const I = {
  sound: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  mute: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 5 6m0-6-5 6"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  back: '<path d="M19 12H5m6-6-6 6 6 6"/>',
  replay: '<path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2s0-2.5 1.5-2.5H18a3 3 0 0 0 3-3C21 7 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/>',
  contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor"/>',
  type: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>'
};
const ico = (n, s = 22) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

/* ===== Suara ===== */
let ac;
function beep(ok) {
  if (S.mute) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const t = ac.currentTime;
    (ok ? [660, 880] : [220]).forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.15, t + i * 0.1);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.1 + 0.18);
      o.connect(g).connect(ac.destination);
      o.start(t + i * 0.1); o.stop(t + i * 0.1 + 0.2);
    });
  } catch { /* abaikan */ }
}
const soundBtn = $('#sound');
function paintSound() {
  soundBtn.innerHTML = ico(S.mute ? 'mute' : 'sound');
  soundBtn.setAttribute('aria-pressed', String(!S.mute));
  soundBtn.setAttribute('aria-label', S.mute ? 'Nyalakan suara' : 'Matikan suara');
  soundBtn.title = S.mute ? 'Suara mati' : 'Suara nyala';
}
soundBtn.onclick = () => { S.mute = !S.mute; save(); paintSound(); };
paintSound();

/* ===== Kontras warna (rumus WCAG) ===== */
const lum = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

/* ===== Data misi ===== */
const PALET = [
  { client: 'Kafe Senja', brief: 'ingin poster yang terasa hangat dan ramah.', a: 0,
    p: [['#E07A2F', '#F4B860', '#8C4A2F', '#FFF1DC'], ['#1B3A5C', '#2E6F95', '#9FD3E6', '#EAF6FB'], ['#111111', '#39FF14', '#FF00E5', '#00F0FF']],
    why: 'Oranye, kuning, dan cokelat adalah warna hangat yang memberi kesan akrab.' },
  { client: 'Aplikasi Tenang', brief: 'butuh tampilan aplikasi meditasi yang menenangkan.', a: 1,
    p: [['#E63946', '#FF006E', '#FFBE0B', '#222222'], ['#A8C5B5', '#DDE8E1', '#7D9C93', '#F1F6F4'], ['#8B0000', '#000000', '#FF4500', '#FFD700']],
    why: 'Hijau lembut dengan saturasi rendah terasa damai dan tidak melelahkan mata.' },
  { client: 'Rock Fest', brief: 'membuat poster konser rock yang energik dan berani.', a: 1,
    p: [['#CDE7E0', '#F5E6EE', '#E7EEF9', '#FFFFFF'], ['#111111', '#E10600', '#FFD400', '#FFFFFF'], ['#BFD7C9', '#8FB3A3', '#E6EFEA', '#5C7F72']],
    why: 'Merah, kuning, dan hitam punya kontras tinggi sehingga terasa kuat dan agresif.' },
  { client: 'Si Mungil', brief: 'memproduksi perlengkapan bayi yang lembut dan aman.', a: 0,
    p: [['#FFD6E0', '#CDEAF7', '#FFF3C4', '#FFFFFF'], ['#000000', '#B30000', '#4B0082', '#222222'], ['#FF5F00', '#00FF85', '#FF00A8', '#0033FF']],
    why: 'Warna pastel memberi kesan lembut, bersih, dan menenangkan.' },
  { client: 'Bank Nusa', brief: 'meluncurkan bank digital yang tepercaya dan profesional.', a: 0,
    p: [['#12326B', '#1F5FBF', '#E8EEF9', '#FFFFFF'], ['#FF6EC7', '#FFE600', '#7CFC00', '#FF4500'], ['#2B0A3D', '#FFB6C1', '#FFD700', '#00FFFF']],
    why: 'Biru tua identik dengan rasa aman dan stabil, jadi cocok untuk layanan keuangan.' }
];

const KONTRAS = [
  { client: 'Warung Promo', brief: 'tulisan putih di poster kuning ini susah dibaca. Pilih warna teks yang lebih jelas.', bg: '#FFD100', c: ['#FFFFFF', '#FFF3A3', '#17163A', '#D6006F', '#00A9E0', '#F5F5F5'] },
  { client: 'Malam Musik', brief: 'latar gelap ini butuh teks yang terbaca jelas dari jauh.', bg: '#17163A', c: ['#2A2960', '#FFFFFF', '#555588', '#FFD100', '#6B3FA0', '#222244'] },
  { client: 'Toko Biru', brief: 'teks putih di latar biru muda ini terasa pudar. Cari yang lebih tajam.', bg: '#00A9E0', c: ['#FFFFFF', '#17163A', '#0077A8', '#BFEFFF', '#FFD100', '#E6007E'] },
  { client: 'Butik Pink', brief: 'poster pink ini harus terbaca oleh semua orang, termasuk yang penglihatannya kurang.', bg: '#FF4FA3', c: ['#FFFFFF', '#FFD100', '#17163A', '#FF9AC8', '#B0004F', '#00A9E0'] }
];

const F = { pf: ['Playfair Display', 'serif'], bb: ['Bebas Neue', 'sans-serif'], fr: ['Fredoka', 'sans-serif'], pa: ['Pacifico', 'cursive'], dm: ['DM Sans', 'sans-serif'] };
const FONT = [
  { client: 'Butik Anggun', brief: 'butik gaun pengantin yang ingin terkesan elegan dan klasik.', o: ['pf', 'bb', 'fr', 'pa'], a: 'pf', why: 'Huruf serif dengan kontras tebal-tipis memberi kesan mewah dan klasik.' },
  { client: 'Bakso Gaspol', brief: 'warung makan kekinian yang butuh judul diskon besar dan tegas.', o: ['pa', 'bb', 'pf', 'dm'], a: 'bb', why: 'Huruf tebal yang ramping dan tinggi mudah terbaca dari jauh, cocok untuk judul promo.' },
  { client: 'Tumbuh Ceria', brief: 'toko mainan anak yang ingin tampil ramah dan menyenangkan.', o: ['fr', 'pf', 'bb', 'dm'], a: 'fr', why: 'Ujung huruf yang membulat terasa lembut dan bersahabat untuk anak-anak.' },
  { client: 'Kopi Nenek', brief: 'kedai kopi rumahan yang ingin terasa personal, seperti tulisan tangan.', o: ['bb', 'pa', 'dm', 'pf'], a: 'pa', why: 'Huruf script meniru tulisan tangan sehingga terasa hangat dan personal.' },
  { client: 'Finlytics', brief: 'startup data keuangan yang butuh tampilan bersih, modern, dan mudah dibaca.', o: ['pa', 'fr', 'dm', 'bb'], a: 'dm', why: 'Sans-serif yang netral cocok untuk teks panjang dan angka, serta terkesan modern.' }
];

/* ===== Cara menggambar tiap jenis misi =====
   draw(ronde, elemen, jawab): jawab(benar) mengembalikan 'retry' atau 'done' */
function drawPalet(r, el, answer) {
  el.innerHTML = '<div class="opts pals">' + r.p.map((pal, k) => `<button class="pal" data-k="${k}" aria-label="Palet ${k + 1}">${pal.map((c) => `<i style="background:${c}"></i>`).join('')}</button>`).join('') + '</div>';
  const bs = [...el.querySelectorAll('.pal')];
  bs.forEach((b) => (b.onclick = () => {
    const k = +b.dataset.k, right = k === r.a, st = answer(right);
    if (!right) { b.classList.add('x'); b.disabled = true; }
    if (st === 'done') { bs.forEach((x) => (x.disabled = true)); bs[r.a].classList.add('ok'); }
  }));
}

function drawFont(r, el, answer) {
  el.innerHTML = '<div class="opts">' + r.o.map((k) => `<button class="fnt" data-k="${k}" style="font-family:'${F[k][0]}',${F[k][1]}">${esc(r.client)}<small>${F[k][0]}</small></button>`).join('') + '</div>';
  const bs = [...el.querySelectorAll('.fnt')];
  bs.forEach((b) => (b.onclick = () => {
    const right = b.dataset.k === r.a, st = answer(right);
    if (!right) { b.classList.add('x'); b.disabled = true; }
    if (st === 'done') { bs.forEach((x) => (x.disabled = true)); bs.find((x) => x.dataset.k === r.a).classList.add('ok'); }
  }));
}

function drawKontras(r, el, answer) {
  let cur = r.c[0];
  el.innerHTML = `<div class="poster" id="po" style="background:${r.bg}"><h3>DISKON 50%</h3><p>Khusus siswa SMK. Berlaku 7 sampai 9 Desember.</p></div>
    <div class="meter" id="mt" aria-live="polite"></div>
    <div class="sw">${r.c.map((c) => `<button class="swatch" data-c="${c}" style="background:${c}" aria-label="Warna teks ${c}">${ico('check', 24)}</button>`).join('')}</div>
    <button class="btn" id="send">Kirim ke klien</button>`;
  const po = $('#po', el), mt = $('#mt', el), send = $('#send', el), sws = [...el.querySelectorAll('.swatch')];
  const paint = () => {
    po.style.color = cur;
    const q = ratio(cur, r.bg);
    mt.textContent = `Kontras ${q.toFixed(1)}:1 (minimal 4.5:1 agar nyaman dibaca)`;
    mt.className = 'meter ' + (q >= 4.5 ? 'good' : 'bad');
    sws.forEach((s) => s.classList.toggle('on', s.dataset.c === cur));
  };
  sws.forEach((s) => (s.onclick = () => { cur = s.dataset.c; paint(); }));
  send.onclick = () => {
    const st = answer(ratio(cur, r.bg) >= 4.5);
    if (st === 'done') {
      cur = r.c.reduce((a, b) => (ratio(b, r.bg) > ratio(a, r.bg) ? b : a));
      paint(); send.disabled = true; sws.forEach((s) => (s.disabled = true));
      sws.find((s) => s.dataset.c === cur).classList.add('ok');
    }
  };
  paint();
}

const MISSIONS = {
  palet: { title: 'Misi Palet', tone: 'var(--m)', desc: 'Pilih palet warna yang cocok dengan suasana permintaan klien.', rounds: PALET, draw: drawPalet, pts: [100, 50], badge: 'Mata Pelangi',
    why: (r) => r.why, miss: 'Belum cocok dengan suasana yang diminta.' },
  kontras: { title: 'Misi Kontras', tone: 'var(--c)', desc: 'Perbaiki poster yang tulisannya sulit dibaca dengan warna teks yang tepat.', rounds: KONTRAS, draw: drawKontras, pts: [100, 60, 30], badge: 'Detektif Kontras',
    why: () => 'Rasio kontras minimal 4.5:1 adalah patokan keterbacaan teks biasa menurut WCAG.', miss: 'Teks masih sulit dibaca.' },
  font: { title: 'Misi Font', tone: 'var(--y)', desc: 'Pasangkan jenis huruf dengan karakter brand klien.', rounds: FONT, draw: drawFont, pts: [100, 50], badge: 'Pakar Huruf',
    why: (r) => r.why, miss: 'Karakter hurufnya belum sesuai dengan brand.' }
};
const ORDER = ['palet', 'kontras', 'font'];

/* ===== Skor, bintang, lencana ===== */
const total = () => ORDER.reduce((n, id) => n + (S.best[id] || 0), 0);
const starsOf = (pct) => (pct >= 80 ? 3 : pct >= 50 ? 2 : 1);
const starHtml = (n, sz = 22) => `<span class="stars" role="img" aria-label="${n} dari 3 bintang">${[1, 2, 3].map((k) => `<span class="${k <= n ? 'on' : ''}">${ico('star', sz)}</span>`).join('')}</span>`;
const badges = () => [
  ...ORDER.map((id) => ({ n: MISSIONS[id].badge, on: S.stars[id] === 3 })),
  { n: 'Desainer Junior', on: ORDER.every((id) => S.stars[id]) }
];

function record() {
  const key = S.name.trim().toLowerCase();
  S.board = S.board.filter((e) => e.n.trim().toLowerCase() !== key);
  S.board.push({ n: S.name, s: total() });
  S.board.sort((a, b) => b.s - a.s);
  S.board = S.board.slice(0, 20);
  save();
  if (WEBHOOK) fetch(WEBHOOK, { method: 'POST', mode: 'no-cors', body: JSON.stringify({ n: S.name, s: total(), t: new Date().toISOString() }) }).catch(() => {});
}

/* ===== Layar ===== */
function show(html) { app.innerHTML = html; app.focus({ preventScroll: true }); window.scrollTo(0, 0); }
const MI = { palet: ['palette', '#fff'], kontras: ['contrast', 'var(--ink)'], font: ['type', 'var(--ink)'] };

function home() {
  if (!S.name) {
    show(`<div class="page narrow"><div class="rings" aria-hidden="true"><i class="c"></i><i class="m"></i><i class="y"></i></div>
      <h1 class="big">ChromaType</h1>
      <p class="lead">Jadi desainer junior. Selesaikan permintaan klien, kumpulkan bintang, dan buka lencana. Boleh salah, boleh coba lagi.</p>
      <form class="name-form" id="nf"><label for="nm">Nama panggilanmu</label>
        <div class="field"><input id="nm" maxlength="20" required autocomplete="nickname" placeholder="Contoh: Rani"><button class="btn">Mulai ${ico('arrow', 20)}</button></div></form></div>`);
    $('#nf').onsubmit = (e) => { e.preventDefault(); const v = $('#nm').value.trim(); if (v) { S.name = v; save(); home(); } };
    return;
  }
  show(`<div class="page">
    <div class="greet"><div><h1 class="big">Halo, ${esc(S.name)}</h1><p class="lead">Pilih misi untuk mulai.</p></div>
      <div class="chips"><span class="chip">${ico('star', 18)}<b>${total()}</b> poin</span>
        <button class="ib sm" id="rn" aria-label="Ganti nama" title="Ganti nama">${ico('edit', 18)}</button></div></div>
    <div class="tiles">${ORDER.map((id) => { const m = MISSIONS[id]; return `<button class="tile" data-id="${id}" style="--tone:${m.tone};--on:${MI[id][1]}">
      <span class="tico">${ico(MI[id][0], 30)}</span><span class="tbody"><h2>${m.title}</h2><p>${m.desc}</p></span>
      <span class="tfoot">${starHtml(S.stars[id] || 0, 22)}<span class="go">${S.best[id] ? S.best[id] + ' poin' : 'Mulai'} ${ico('arrow', 18)}</span></span></button>`; }).join('')}</div>
    <h2 class="sub">Lencana</h2>
    <div class="badges">${badges().map((b) => `<span class="badge ${b.on ? 'on' : ''}">${ico('trophy', 16)}${esc(b.n)}</span>`).join('')}</div></div>`);
  app.querySelectorAll('.tile').forEach((b) => (b.onclick = () => play(b.dataset.id)));
  $('#rn').onclick = () => { S.name = ''; save(); home(); };
}

function play(id) {
  const M = MISSIONS[id], n = M.rounds.length;
  let i = 0, score = 0;

  function next() { i++; i < n ? round() : finish(id, score, n * 100); }

  function round() {
    const r = M.rounds[i];
    let tries = 0, over = false;
    show(`<div class="page stage"><div class="top">
      <button class="ib" id="bk" aria-label="Keluar ke peta misi" title="Keluar">${ico('close')}</button>
      <div class="segs" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${i}" aria-label="Kemajuan misi">${M.rounds.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'now' : ''}"></i>`).join('')}</div>
      <span class="chip">${ico('star', 18)}<b id="sc">${score}</b></span></div>
      <div class="ask"><span class="who">${esc(r.client)}</span><p>${esc(r.brief)}</p></div><div id="play"></div></div>
      <div class="sheet" id="sh" aria-live="polite" hidden></div>`);
    $('#bk').onclick = home;
    const sh = $('#sh');
    const say = (kind, head, body, label, fn) => {
      sh.className = 'sheet ' + kind; sh.hidden = false;
      sh.innerHTML = `<div class="in"><span class="sico">${ico(kind === 'good' ? 'check' : 'close', 26)}</span><strong>${esc(head)}</strong><span>${esc(body)}</span><button class="btn">${label}</button></div>`;
      const b = $('.btn', sh); b.onclick = fn; b.focus();
    };
    M.draw(r, $('#play'), (right) => {
      if (over) return 'done';
      if (right) {
        const gain = M.pts[tries]; score += gain; over = true; beep(true);
        $('#sc').textContent = score;
        say('good', `Klien puas! +${gain} poin`, M.why(r), i + 1 < n ? 'Lanjut' : 'Lihat hasil', next);
      } else {
        tries++; beep(false);
        if (tries >= M.pts.length) {
          over = true;
          say('bad', 'Belum tepat', `${M.miss} Ini jawaban yang tepat. ${M.why(r)}`, i + 1 < n ? 'Lanjut' : 'Lihat hasil', next);
        } else {
          say('bad', M.miss, `Coba lagi, sisa ${M.pts.length - tries} kesempatan.`, 'Coba lagi', () => { sh.hidden = true; });
        }
      }
      return over ? 'done' : 'retry';
    });
  }
  round();
}

function finish(id, score, max) {
  const M = MISSIONS[id], pct = Math.round((score / max) * 100), st = starsOf(pct);
  S.best[id] = Math.max(S.best[id] || 0, score);
  S.stars[id] = Math.max(S.stars[id] || 0, st);
  record();
  const msg = pct >= 80 ? 'Klien sangat puas dengan hasilmu.' : pct >= 50 ? 'Lumayan. Klien minta sedikit revisi.' : 'Klien minta revisi besar. Coba lagi, kamu pasti bisa.';
  const done = ORDER.every((k) => S.stars[k]);
  show(`<div class="page narrow result">${starHtml(st, 56)}<p class="lead" style="margin:10px auto 0">${M.title} selesai</p>
    <div class="score"><b id="cnt">0</b><span>dari ${max} poin</span></div><p>${msg}</p>
    ${done ? `<p class="unlock">${ico('trophy', 20)}Lencana Desainer Junior terbuka</p>` : ''}
    <div class="row"><button class="btn" id="again">${ico('replay', 20)}Main lagi</button><button class="btn alt" id="hm">Peta misi</button>
      <button class="ib" id="lb" aria-label="Papan peringkat" title="Papan peringkat">${ico('trophy')}</button></div></div>`);
  $('#again').onclick = () => play(id);
  $('#hm').onclick = home;
  $('#lb').onclick = leaderboard;
  const el = $('#cnt'), t0 = performance.now();
  const tick = (t) => { const p = Math.min(1, (t - t0) / 900); el.textContent = Math.round(score * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(tick); };
  matchMedia('(prefers-reduced-motion:reduce)').matches ? (el.textContent = score) : requestAnimationFrame(tick);
}

async function leaderboard() {
  const draw = (list, note) => {
    show(`<div class="page narrow"><div class="top"><button class="ib" id="bk" aria-label="Kembali" title="Kembali">${ico('back')}</button><h2 class="ttl">Papan peringkat</h2></div>
      ${list.length ? `<ol class="board">${list.slice(0, 10).map((e, k) => `<li class="${k < 3 ? 'p' + (k + 1) : ''} ${e.n === S.name ? 'me' : ''}"><span class="rk">${k + 1}</span><span class="nm">${esc(e.n)}</span><b>${e.s}</b></li>`).join('')}</ol>`
        : `<div class="empty">${ico('trophy', 44)}<p>Belum ada skor. Selesaikan satu misi dulu.</p></div>`}
      <p class="note">${note}</p></div>`);
    $('#bk').onclick = home;
  };
  draw(S.board, WEBHOOK ? 'Memuat skor kelas...' : 'Skor tersimpan di perangkat ini. Hubungkan Google Sheets agar satu kelas berbagi papan yang sama.');
  if (!WEBHOOK) return;
  try {
    const rows = await (await fetch(WEBHOOK)).json();
    const best = new Map();
    [...rows, ...S.board].forEach((e) => { const k = String(e.n).toLowerCase(); if (!best.has(k) || best.get(k).s < e.s) best.set(k, { n: e.n, s: +e.s }); });
    draw([...best.values()].sort((a, b) => b.s - a.s), 'Skor seluruh kelas dari Google Sheets.');
  } catch { draw(S.board, 'Skor kelas belum bisa dimuat. Menampilkan skor di perangkat ini.'); }
}

$('#brand').onclick = home;
$('#hdr-lb').innerHTML = ico('trophy');
$('#hdr-lb').onclick = leaderboard;
home();
