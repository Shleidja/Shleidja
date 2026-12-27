// Draws header.svg and activity.svg from live GitHub data. No dependencies.
// Usage: GITHUB_TOKEN=... node activity.mjs [login]   |   node activity.mjs --check
import { writeFileSync } from 'node:fs';
import assert from 'node:assert';

// One line per level of activity, from asleep to possessed. Add as many as you like.
const COMMENTS = [
  ['404: focus not found', 'beauty sleep', 'on a side quest', 'brain in airplane mode', 'focus spotted, it ran away'],
  ['booting, with glitter', 'shiny thing misplaced', '"just a quick look"', 'hair up, warming up', 'opened the editor, closed it'],
  ['ooh, shiny!', 'it was not a quick look', 'one tiny refactor', 'suspiciously productive', 'plans are for other people'],
  ['okay, one more feature', 'cute AND it compiles', 'sleep moved to the backlog', 'it works, touch nothing', 'just fixing one thing'],
  ['"last commit, I promise"', 'send help, or snacks', 'possessed, but cute', 'what day is it?', 'sleep is deprecated'],
];
const PEAK = 'FINAL FORM UNLOCKED';
const tier = (n, max) => { const r = n / max; return r < .025 ? 0 : r < .1 ? 1 : r < .3 ? 2 : r < .6 ? 3 : 4; };

export function months(days, now) {
  const rows = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    rows.push({ key: d.toISOString().slice(0, 7), name: d.toLocaleString('en', { month: 'short', timeZone: 'UTC' }), n: 0 });
  }
  for (const d of days) { const r = rows.find(r => r.key === d.date.slice(0, 7)); if (r) r.n += d.contributionCount; }
  const max = Math.max(1, ...rows.map(r => r.n)), used = new Set();
  rows.forEach(r => {
    r.ratio = r.n / max;
    r.peak = r.n === max; // max is at least 1, so an empty year has no peak
    const pool = COMMENTS[tier(r.n, max)];
    const [y, m] = r.key.split('-').map(Number); let k = y * 12 + m;
    let t = 0; while (used.has(pool[k % pool.length]) && t++ < pool.length) k++;
    r.text = r.peak ? PEAK : pool[k % pool.length];
    used.add(r.text);
  });
  rows[11].now = true;
  return rows;
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const T = (x, y, s, a = '') => `<text x="${x}" y="${y}" ${a}>${esc(s)}</text>`;
const svg = (w, h, label, css, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}"><style>${css}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>${body}</svg>`;
const label = rows => 'Contributions per month: ' + rows.map(r => `${r.name} ${r.n}`).join(', ');
const heart = (x, y, f, k = 1, a = '') => `<path transform="translate(${x} ${y}) scale(${k})" d="M8 15C-5 6.5 2-1.5 8 4 14-1.5 21 6.5 8 15Z" fill="${f}" ${a}/>`;
const hearts = (x, y, n, tot, f) => Array.from({ length: tot }, (_, i) => heart(x + i * 19, y, i < n ? f : '#f3dcec')).join('');
const spark = (x, y, k, f, d = 0) => `<g transform="translate(${x} ${y}) scale(${k})"><path class="tw" style="animation-delay:${d}s" d="M0-10Q1.5-1.5 10 0 1.5 1.5 0 10-1.5 1.5-10 0-1.5-1.5 0-10Z" fill="${f}"/></g>`;
const bow = (x, y, k, f = '#ff5fa8') => `<g transform="translate(${x} ${y}) scale(${k})" stroke="#5a2a5e" stroke-width="3" stroke-linejoin="round" fill="${f}"><path d="M-3 3L-15 25-7 23-3 30 3 6ZM3 3L15 25 7 23 3 30-3 6Z"/><path d="M0 0C-10-18-32-17-29 0-32 17-10 16 0 0ZM0 0C10-18 32-17 29 0 32 17 10 16 0 0Z"/><circle r="6.5" fill="#ffd0e6"/></g>`;
const CSS = `text{font-family:'Trebuchet MS','Segoe UI',Verdana,sans-serif;fill:#5a2a5e}.m{fill:#854a80}.b{font-weight:bold}.tw{animation:tw 2.4s ease-in-out infinite}.bob{animation:bob 3s ease-in-out infinite}.eye{animation:eye 4.5s infinite;transform-box:fill-box;transform-origin:center}@keyframes tw{50%{opacity:.25;transform:scale(.6)}}@keyframes bob{50%{transform:translateY(-6px)}}@keyframes eye{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}`;
const win = (h, title, right) => `<defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#ffd3e8"/><stop offset=".55" stop-color="#ead9ff"/><stop offset="1" stop-color="#d3ecff"/></linearGradient><linearGradient id="bar"><stop stop-color="#ff8dc3"/><stop offset="1" stop-color="#c3a3fb"/></linearGradient><pattern id="dots" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="2.2" fill="#fff" opacity=".65"/><circle cx="19" cy="19" r="2.2" fill="#fff" opacity=".65"/></pattern><clipPath id="w"><rect x="3" y="3" width="844" height="${h - 6}" rx="22"/></clipPath></defs><g clip-path="url(#w)"><rect width="850" height="${h}" fill="url(#bg)"/><rect width="850" height="${h}" fill="url(#dots)"/><rect width="850" height="44" fill="url(#bar)"/><path d="M0 44H850" stroke="#5a2a5e" stroke-width="3"/></g><rect x="3" y="3" width="844" height="${h - 6}" rx="22" fill="none" stroke="#5a2a5e" stroke-width="3"/>` + heart(22, 15, '#fff') + T(48, 30, title, 'font-size="17" class="b"') + right;
const card = (x, y, w, h, f = '#fffafd') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${f}" stroke="#5a2a5e" stroke-width="2.5"/>`;

// The mascot: a snowflake with a bow.
const mascot = (x, y) => `<g transform="translate(${x} ${y})"><g class="bob"><g fill="none" stroke-linecap="round" stroke-linejoin="round">${[['#5a2a5e', 11], ['#a9dcff', 5.5]].map(([c, w]) => `<g stroke="${c}" stroke-width="${w}">${[0, 60, 120, 180, 240, 300].map(d => `<path transform="rotate(${d})" d="M0-30V-76M-10-74L0-64 10-74M-15-62L0-48 15-62"/>`).join('')}</g>`).join('')}</g><circle r="38" fill="#e9f7ff" stroke="#5a2a5e" stroke-width="3"/><g fill="#5a2a5e"><ellipse class="eye" cx="-14" cy="-1" rx="5" ry="7"/><ellipse class="eye" cx="14" cy="-1" rx="5" ry="7"/></g><g fill="#fff"><circle cx="-12" cy="-4" r="2"/><circle cx="16" cy="-4" r="2"/></g><ellipse cx="-24" cy="11" rx="6" ry="4" fill="#ff9ecb"/><ellipse cx="24" cy="11" rx="6" ry="4" fill="#ff9ecb"/><path d="M-6 10Q-3 15 0 10 3 15 6 10" fill="none" stroke="#5a2a5e" stroke-width="2.5" stroke-linecap="round"/>${bow(18, -36, .75)}</g></g>`;

function header() {
  const stats = [['Curiosity', 10, '#ff5fa8', 10], ['Stubbornness', 11, '#ff5fa8', 11], ['Focus', 3, '#a07bf0', 10], ['Reading docs', 1, '#a07bf0', 10], ['Sparkle', 10, '#f7b32b', 10]];
  const chips = [['Special attack', '"one more feature"'], ['Weakness', 'ooh, shiny!'], ['Loot', '47 open tabs, 1 bow']];
  return svg(850, 372, 'Character sheet. Shleidja, class: tinkerer, side job: occasional developer. Belgium. Speaks English and French. Curiosity 10 out of 10, stubbornness 11 out of 10, focus 3, reading docs 1, sparkle 10.', CSS,
    win(372, 'character_sheet.exe', spark(770, 22, .8, '#fff', .3) + spark(794, 22, 1.1, '#fff') + spark(818, 22, .8, '#fff', .9))
    + card(24, 66, 192, 206, '#ffe3f0') + mascot(120, 174) + spark(48, 92, 1, '#f7b32b') + spark(192, 250, .9, '#a07bf0', .8) + spark(46, 246, .7, '#ff5fa8', 1.4)
    + T(236, 112, 'Shleidja', 'font-size="44" class="b" style="paint-order:stroke;stroke:#fff;stroke-width:8px;stroke-linejoin:round"')
    + [['Class', 'Tinkerer'], ['Side job', 'part-time dev'], ['Spawn', 'Belgium'], ['Speaks', 'EN, FR'], ['Mood', 'see chart below']].map(([k, v], i) => T(238, 148 + i * 29, k, 'font-size="16" class="m"') + T(310, 148 + i * 29, v, 'font-size="16" class="b"')).join('')
    + card(448, 66, 378, 206) + stats.map(([k, n, f, t], i) => T(464, 99 + i * 37, k, 'font-size="16" class="b"') + hearts(582, 86 + i * 37, n, t, f)).join('')
    + chips.map(([k, v], i) => card(24 + i * 270.5, 290, 261, 58, ['#ffe3f0', '#efe5ff', '#fff3cf'][i]) + T(40 + i * 270.5, 313, k, 'font-size="14" class="m"') + T(40 + i * 270.5, 336, v, 'font-size="17" class="b"')).join(''));
}

function activity(rows) {
  const total = rows.reduce((a, r) => a + r.n, 0).toLocaleString('en');
  return svg(850, 544, label(rows), CSS, win(544, 'xp_log.exe', T(826, 30, `${total} XP in 12 months`, 'font-size="16" class="b" text-anchor="end"')) + rows.map((r, i) => {
    const x = 24 + (i % 2) * 406, y = 64 + Math.floor(i / 2) * 77;
    return card(x, y, 396, 66, r.peak ? '#fff3cf' : '#fffafd') + T(x + 16, y + 28, r.name, 'font-size="18" class="b"') + hearts(x + 68, y + 14, r.n ? Math.max(1, Math.round(r.ratio * 10)) : 0, 10, r.peak ? '#f7b32b' : i % 4 === 0 || i % 4 === 3 ? '#ff5fa8' : '#a07bf0')
      + T(x + 380, y + 28, `${r.n} XP`, 'font-size="16" class="b" text-anchor="end"') + T(x + 16, y + 53, r.text, `font-size="16" class="${r.peak ? 'b' : 'm'}"`)
      + (r.now ? T(x + 380, y + 53, 'loading...', 'font-size="14" class="m" text-anchor="end"') : '')
      + (r.peak ? bow(x + 395, y - 1, .5) + spark(x + 330, y + 48, .9, '#f7b32b') + spark(x + 352, y + 50, .6, '#ff5fa8', .7) : '');
  }).join(''));
}

async function days(login, now) {
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1)).toISOString();
  const r = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}` },
    body: JSON.stringify({ query: 'query($l:String!,$f:DateTime!,$t:DateTime!){user(login:$l){contributionsCollection(from:$f,to:$t){contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}', variables: { l: login, f: from, t: now.toISOString() } }) });
  const j = await r.json();
  if (!r.ok || j.errors || !j.data?.user) throw new Error(`GitHub API: ${r.status} ${JSON.stringify(j.errors ?? j.message)}`);
  return j.data.user.contributionsCollection.contributionCalendar.weeks.flatMap(w => w.contributionDays);
}

const arg = process.argv[2];
if (arg === '--check') {
  const now = new Date('2027-02-10T00:00:00Z');
  const r = months([{ date: '2026-03-01', contributionCount: 5 }, { date: '2027-01-31', contributionCount: 100 }, { date: '2026-02-28', contributionCount: 999 }], now);
  assert.deepEqual([r.length, r[0].key, r[11].key, r[0].n, r[10].n, r[10].peak], [12, '2026-03', '2027-02', 5, 100, true]);
  for (const d of [r, months([], now)]) assert(!/NaN|undefined|Infinity/.test(activity(d) + header()));
  console.log('ok');
} else {
  const login = arg ?? process.env.GITHUB_REPOSITORY_OWNER; if (!login) throw new Error('usage: activity.mjs <login>');
  const now = new Date(), rows = months(await days(login, now), now);
  writeFileSync('header.svg', header()); writeFileSync('activity.svg', activity(rows));
  console.log(rows.map(r => `${r.name} ${r.n}`).join(', '));
}
