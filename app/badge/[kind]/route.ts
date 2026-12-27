import { BADGES, type BadgeKind } from '@/engine/events';
import { coreBands, depth, rhythm, roadmapProgress, slot } from '@/engine/stats';
import { addDays, duration } from '@/engine/dates';
import { loadState } from '@/server/ledger';

export const dynamic = 'force-dynamic';

const INKS = ['#c98524', '#4a88d0', '#d9614a', '#1f9e8a', '#a868ba', '#75a02f', '#d4629a', '#7184e0', '#74827e', '#b4c7c1', '#55635f'];
const W = 420;

/** Public pictures. Only totals and coloured bands leave the ledger: no titles, notes or journal text. */
export async function GET(_: Request, { params }: { params: Promise<{ kind: string }> }) {
  const kind = (await params).kind.replace(/\.svg$/, '') as BadgeKind;
  const { state: s, today } = await loadState();
  if (!BADGES.includes(kind) || !s.settings.badges[kind]) return new Response('Not found', { status: 404 });

  let title = '', value = '', body = '';
  if (kind === 'rhythm') {
    const r = rhythm(s, today);
    title = 'Rhythm'; value = r.current === 1 ? '1 study day' : `${r.current} study days in a row`;
    body = `<text x="20" y="86" class="m">Longest ${r.longest}. Active on ${r.activeDays} ${r.activeDays === 1 ? 'day' : 'days'}.</text>`;
  } else if (kind === 'depth') {
    const d = depth(s.metres);
    title = 'Depth'; value = `${d.metres} m, ${d.epoch}`;
    body = `<rect x="20" y="80" width="${W - 40}" height="6" rx="3" fill="#2d3b38"/><rect x="20" y="80" width="${((W - 40) * d.fraction).toFixed(1)}" height="6" rx="3" fill="#ff7a50"/>`;
  } else if (kind === 'progress') {
    const t = s.roadmaps.map((r) => roadmapProgress(s, r.id)).reduce((a, p) => ({ d: a.d + p.done, n: a.n + p.total }), { d: 0, n: 0 });
    title = 'Progress'; value = `${t.d} of ${t.n} tasks`;
    body = `<rect x="20" y="80" width="${W - 40}" height="6" rx="3" fill="#2d3b38"/><rect x="20" y="80" width="${(t.n ? ((W - 40) * t.d) / t.n : 0).toFixed(1)}" height="6" rx="3" fill="#1f9e8a"/>`;
  } else {
    const bands = coreBands(s, today, addDays(today, -89)), sum = bands.reduce((n, b) => n + b.minutes, 0) || 1;
    title = 'Core sample, last 90 days'; value = bands.length ? `${duration(sum)} laid down` : 'Nothing laid down yet';
    let x = 20;
    body = bands.map((b) => {
      const w = ((W - 40) * b.minutes) / sum;
      const r = `<rect x="${x.toFixed(2)}" y="72" width="${Math.max(0.5, w - (w > 3 ? 1 : 0)).toFixed(2)}" height="20" fill="${INKS[slot(s.tracks, b.track)]}" opacity="${b.strength.toFixed(2)}"/>`;
      x += w;
      return r;
    }).join('');
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="110" viewBox="0 0 ${W} 110" role="img" aria-label="${title}: ${value}"><style>text{font-family:system-ui,sans-serif;fill:#e4ebe7}.m{fill:#9aaaa5;font-size:13px}</style><rect width="${W}" height="110" rx="6" fill="#141d1c"/><text x="20" y="30" class="m">${title}</text><text x="20" y="58" font-size="22" font-weight="650">${value}</text>${body}</svg>`;
  return new Response(svg, { headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': 'public, max-age=1800', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'" } });
}
