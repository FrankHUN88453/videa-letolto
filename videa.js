// Videa.hu videó-forrás kinyerő (böngészőben és Node-ban is fut).
// A lejátszó titkosított XML-jét fejti vissza és a letölthető forrásokat adja vissza.
(function (root) {
  const SECRET = 'xHb0ZvME5q8CBcoQi6AngerDu3FGO9fkUlwPmLVY_RTzj2hJIS4NasXWKy1td7p';

  function rc4(data, key) {
    const S = Array.from({ length: 256 }, (_, i) => i);
    let j = 0;
    for (let i = 0; i < 256; i++) {
      j = (j + S[i] + key.charCodeAt(i % key.length)) % 256;
      [S[i], S[j]] = [S[j], S[i]];
    }
    const out = new Uint8Array(data.length);
    let i = 0; j = 0;
    for (let k = 0; k < data.length; k++) {
      i = (i + 1) % 256;
      j = (j + S[i]) % 256;
      [S[i], S[j]] = [S[j], S[i]];
      out[k] = data[k] ^ S[(S[i] + S[j]) % 256];
    }
    return out;
  }

  function tokenFromNonce(nonce) {
    const l = nonce.slice(0, 32), s = nonce.slice(32);
    let r = '';
    for (let i = 0; i < 32; i++) {
      let idx = i - (SECRET.indexOf(l[i]) - 31);
      if (idx < 0) idx += s.length;
      r += s[idx];
    }
    return r;
  }

  function b64ToBytes(b64) {
    const bin = atob(b64.trim());
    const a = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return a;
  }

  // Elfogad: teljes videa.hu/videok/... link, player link, vagy csak a 16 karakteres azonosító.
  // Egyes videóknál az URL-beli slug nem egyezik a lejátszó-azonosítóval,
  // ilyenkor a videó-oldal HTML-jéből olvassuk ki a valódi ID-t.
  function parseVideoId(input) {
    input = (input || '').trim();
    let m = input.match(/[?&]v=([A-Za-z0-9]{16})/);
    if (m) return m[1];
    m = input.match(/\/player\/v\/([A-Za-z0-9]{16})/);
    if (m) return m[1];
    m = input.match(/-([A-Za-z0-9]{16})(?:[?#/]|$)/);
    if (m) return m[1];
    if (/^[A-Za-z0-9]{16}$/.test(input)) return input;
    return null;
  }

  // Visszaadja a teljes videa.hu/videok/... URL-t, ha az input ilyen, egyébként null.
  function getFullVideoUrl(input) {
    input = (input || '').trim();
    const m = input.match(/(https?:\/\/videa\.hu\/videok\/[^\s?#]+)/);
    return m ? m[1] : null;
  }

  const abs = (u) => (u && u.startsWith('//') ? 'https:' + u : u);

  // fetchVia(url) -> Promise<{ text, header(name) }>  (proxyn keresztül a böngészőben)
  async function extract(input, fetchVia, parseXml) {
    let id = parseVideoId(input);

    // Ha nincs egyértelmű 16 karakteres ID, de teljes videó-link, akkor lekérjük az oldalt.
    if (!id) {
      const pageUrl = getFullVideoUrl(input);
      if (!pageUrl) throw new Error('Nem találok videa videó-azonosítót a linkben.');
      const page = await fetchVia(pageUrl);
      const pm = page.text.match(/player\/v\/([A-Za-z0-9]{16})/);
      if (!pm) throw new Error('Nem található lejátszó ezen az oldalon.');
      id = pm[1];
    }

    const player = await fetchVia('https://videa.hu/player?v=' + id);
    const m = player.text.match(/_xt\s*=\s*"([^"]+)"/);
    if (!m) throw new Error('Nem sikerült kiolvasni a lejátszó kulcsát (_xt). Lehet, hogy a videa megváltozott.');
    const token = tokenFromNonce(m[1]);
    const seed = Array.from({ length: 8 }, () =>
      'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[Math.floor(Math.random() * 62)]).join('');

    const res = await fetchVia(`https://videa.hu/player/xml?v=${id}&_s=${seed}&_t=${token.slice(0, 16)}`);
    let xmlText = res.text;
    if (!xmlText.trimStart().startsWith('<?xml')) {
      const xs = res.header('x-videa-xs');
      if (!xs) throw new Error('Hiányzik az x-videa-xs fejléc – a proxy nem engedi át (Access-Control-Expose-Headers).');
      xmlText = new TextDecoder('utf-8').decode(rc4(b64ToBytes(xmlText), token.slice(16) + seed + xs));
    }

    const doc = parseXml(xmlText);
    const err = doc.querySelector('error');
    if (err) throw new Error('Videa hiba: ' + err.textContent);
    const txt = (sel) => (doc.querySelector(sel) || {}).textContent || '';

    const sources = [];
    doc.querySelectorAll('video_sources > video_source').forEach((s) => {
      const name = s.getAttribute('name');
      let url = abs((s.textContent || '').trim());
      if (!name || !url) return;
      const hash = txt('hash_values > hash_value_' + name);
      const exp = s.getAttribute('exp');
      if (hash && exp) url += (url.includes('?') ? '&' : '?') + 'md5=' + encodeURIComponent(hash) + '&expires=' + exp;
      sources.push({
        name,
        url,
        mimetype: s.getAttribute('mimetype') || '',
        width: +s.getAttribute('width') || null,
        height: +s.getAttribute('height') || null,
        codecs: s.getAttribute('codecs') || '',
      });
    });
    sources.sort((a, b) => (b.height || 0) - (a.height || 0));

    return {
      id,
      title: txt('video > title'),
      duration: +txt('video > duration') || null,
      poster: abs(txt('video > poster_src')),
      channel: txt('video > channel'),
      sources,
    };
  }

  const api = { rc4, tokenFromNonce, parseVideoId, extract };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Videa = api;
})(this);
