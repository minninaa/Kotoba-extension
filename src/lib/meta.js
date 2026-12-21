// Deduce serie, temporada, capítulo y nombre a partir del título de la página.
const SITE = /\s*[-|–—·•]\s*(YouTube|Netflix|Crunchyroll|Prime Video|Amazon Prime Video|Disney\+|Max|HBO Max|Bilibili|Anime Onegai|Hulu|HIDIVE)\s*$/i;
const trim = s => (s || '').replace(/^[\s\-–—|:·,]+|[\s\-–—|:·,]+$/g, '').trim();
export function parseTitle(raw) {
  let t = trim((raw || '').replace(/^\(\d+\)\s*/, '').replace(/^(ver|watch)\s+/i, '').replace(SITE, ''));
  t = trim(t.replace(/\b(sub(titulado)?\s*(al\s*)?(español|latino)?|online|gratis|en hd|full hd|audio latino)\b.*$/i, m => /\d/.test(m) ? m : ''));
  let season = null, episode = null, a = '', b = '';
  let m = /\b[ST](\d{1,2})\s*[:.\-]?\s*E(?:p)?\.?\s*(\d{1,4})\b/i.exec(t);
  if (m) { season = +m[1]; episode = +m[2]; a = t.slice(0, m.index); b = t.slice(m.index + m[0].length); }
  else {
    const e = /(?:\b(?:episodio|episode|cap[ií]tulo|cap|ep|e)\.?\s*#?(\d{1,4})\b|第\s*(\d{1,4})\s*話|#(\d{1,4})\b)/i.exec(t);
    if (e) { episode = +(e[1] || e[2] || e[3]); a = t.slice(0, e.index); b = t.slice(e.index + e[0].length); }
    else a = t;
    const s = /(?:\b(?:temporada|season)\s*(\d{1,2})\b|\b(\d{1,2})(?:ª|a|st|nd|rd|th)?\s*(?:temporada|season)\b|第\s*(\d{1,2})\s*期)/i.exec(a);
    if (s && episode != null) { season = +(s[1] || s[2] || s[3]); a = a.replace(s[0], ''); }
  }
  a = trim(a); b = trim(b);
  if (episode == null) return { kind: 'video', series: '', season: null, episode: null, title: t };
  // «E3 - Nombre | Serie»: la serie queda detrás
  if (!a && b.includes(' | ')) { const p = b.split(' | '); b = trim(p[0]); a = trim(p[1]); }
  return { kind: 'anime', series: a || b, season: season ?? 1, episode, title: a ? b : '' };
}
/** Saca artista y canción de un título de video musical: «YOASOBI「アイドル」 Official Music Video». */
export function parseSong(raw, channel = '') {
  const noise = /[(（\[【][^)）\]】]*(official|music video|\bm\/?v\b|lyric|audio|visuali[sz]er|live|歌詞|公式|full|feat\.?|ft\.?|sub|cover|opening|ending)[^)）\]】]*[)）\]】]|\b(official|music video|lyric video|lyrics?|m\/v|mv)\b/gi;
  const t = raw.replace(noise, ' ').replace(/\s+/g, ' ').trim(), ch = channel.replace(/\s*-\s*Topic$|\s+(official|公式).*$|VEVO$/gi, '').trim();
  const q = /[「『]([^」』]+)[」』]/.exec(t);
  if (q) return { title: q[1].trim(), artist: trim(t.slice(0, q.index)).replace(/[-–—/／]\s*$/, '').trim() || ch };
  const p = t.split(/\s+[-–—]\s+|\s*[/／]\s*/).map(trim).filter(Boolean);
  if (p.length > 1) return p[1].toLowerCase() === ch.toLowerCase() ? { title: p[0], artist: p[1] } : { artist: p[0], title: p[1] };
  return { title: trim(t), artist: ch };
}
export function videoLabel(v) {
  return v.kind === 'anime'
    ? [v.series || 'Anime', v.season != null && `Temporada ${v.season}`, v.episode != null && `Capítulo ${v.episode}`, v.title].filter(Boolean).join(', ')
    : [v.kind === 'song' ? v.artist : v.kind === 'web' ? v.site : v.channel, v.title].filter(Boolean).join(', ');
}
