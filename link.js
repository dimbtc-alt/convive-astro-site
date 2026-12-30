/* Данные с сайта для бота: упаковка в ссылку t.me/<бот>?start=<код>. Общий файл сайта и бота.
   Telegram разрешает в коде до 64 символов A-Z a-z 0-9 _ -, то есть 48 байт:
   версия 1, дата 2, время 2, город 2, пояс 2, контроль 1, имя до 38 (около 19 букв кириллицей). */
(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./cities.js')); else r.Link = f(r.CITIES); })(typeof self !== 'undefined' ? self : this, function (C) {
  const DAY = 864e5, T0 = Date.UTC(1900, 0, 1), NO = 0xFFFF, MAX = 38;
  const OLD = { 'Europe/Kiev': 'Europe/Kyiv', 'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Asia/Rangoon': 'Asia/Yangon', 'Asia/Katmandu': 'Asia/Kathmandu', 'America/Buenos_Aires': 'America/Argentina/Buenos_Aires' };
  // контроль включает название города и пояс: если списки городов на сайте и в боте разойдутся, код не примется
  const check = (b, i, t) => { let h = 7; const eat = x => { h = (h * 31 + x) % 65521; }; b.forEach(eat); for (const c of C.list[i][0] + (C.tz[t] || '')) eat(c.codePointAt(0)); return h % 256; };
  function short(name) { // целые слова, если влезают; иначе по буквам
    const e = new TextEncoder(), fit = s => e.encode(s).length <= MAX; let s = String(name || '').trim();
    while (!fit(s) && s.includes(' ')) s = s.slice(0, s.lastIndexOf(' ')).trim();
    let a = [...s]; while (!fit(a.join(''))) a.pop();
    return e.encode(a.join(''));
  }
  function pack(w, now) { // w: {name, date, time, lat, lng, tz}, now: пояс браузера. Не получилось: пустая строка
    try {
      const i = C.list.findIndex(c => c[3] === w.lat && c[4] === w.lng && C.tz[c[5]] === w.tz), d = Math.round((Date.parse(w.date + 'T00:00:00Z') - T0) / DAY);
      if (i < 0 || !(d >= 0 && d < NO)) return '';
      const t = w.time ? +w.time.slice(0, 2) * 60 + +w.time.slice(3, 5) : NO, z = C.tz.indexOf(OLD[now] || now), tz = z < 0 ? NO : z;
      const body = [1, d >> 8, d & 255, t >> 8, t & 255, i >> 8, i & 255, tz >> 8, tz & 255, ...short(w.name)];
      body.splice(9, 0, check(body, i, tz));
      return btoa(String.fromCharCode(...body)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch (e) { return ''; }
  }
  function unpack(code) { // {name, birth, tz} или null; tz пустой, если пояс браузера не из списка
    try {
      if (!/^[\w-]{14,64}$/.test(code)) return null;
      const b = [...atob(code.replace(/-/g, '+').replace(/_/g, '/'))].map(c => c.charCodeAt(0)), sum = b.splice(9, 1)[0], n = k => b[k] * 256 + b[k + 1];
      const d = n(1), t = n(3), i = n(5), z = n(7);
      if (b[0] !== 1 || !C.list[i] || (z !== NO && !C.tz[z]) || (t !== NO && t > 1439) || check(b, i, z) !== sum) return null;
      const at = T0 + d * DAY; if (at > Date.now() + DAY) return null;
      const c = C.get(i), p = x => String(x).padStart(2, '0');
      return { name: new TextDecoder().decode(new Uint8Array(b.slice(9))).trim(), birth: { date: new Date(at).toISOString().slice(0, 10), time: t === NO ? null : p(Math.floor(t / 60)) + ':' + p(t % 60), city: c.name, lat: c.lat, lng: c.lng, tz: c.tz }, tz: z === NO ? null : C.tz[z] };
    } catch (e) { return null; }
  }
  return { pack, unpack };
});
