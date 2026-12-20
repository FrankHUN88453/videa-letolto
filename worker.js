// Cloudflare Worker: kis proxy, ami CSAK a videa.hu lejátszó-oldalait engedi át,
// és a böngésző számára olvashatóvá teszi az x-videa-xs fejlécet.
// Telepítés: dash.cloudflare.com → Workers & Pages → Create → "Hello World" worker →
// Edit code → ide másold ezt a fájlt → Deploy. A kapott *.workers.dev címet írd be az oldalon.
const ALLOWED = /^https:\/\/videa\.hu\/(player(\/xml)?\?|videok\/)/;

export default {
  async fetch(request) {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Expose-Headers': 'x-videa-xs',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    const target = new URL(request.url).searchParams.get('url') || '';
    if (!ALLOWED.test(target)) {
      return new Response('Csak videa.hu player URL engedélyezett', { status: 400, headers: cors });
    }
    const res = await fetch(target, {
      headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': 'https://videa.hu/' },
    });
    const headers = new Headers(cors);
    headers.set('Content-Type', res.headers.get('Content-Type') || 'text/plain');
    const xs = res.headers.get('x-videa-xs');
    if (xs) headers.set('x-videa-xs', xs);
    return new Response(await res.text(), { status: res.status, headers });
  },
};
