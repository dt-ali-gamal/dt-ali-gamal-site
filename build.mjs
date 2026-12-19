import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const DIST = join(ROOT, 'dist');
const catDir = join(ROOT, 'content/categories');
const CATS = (existsSync(catDir) ? readdirSync(catDir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(catDir, f), 'utf8'))) : [])
  .filter((c) => c && c.name)
  .sort((a, b) => (Number(a.order) || 9999) - (Number(b.order) || 9999) || String(a.name).localeCompare(String(b.name)))
  .map((c) => [c.name, c.short_label || c.name]);
const label = (v) => { const f = CATS.find((c) => c[0] === v); return f ? f[1] : v; };
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pad = (n) => String(n).padStart(2, '0');
const rd = (p) => readFileSync(p, 'utf8');
const put = (s, marker, html) => s.split('<!--@' + marker + '-->').join(html);
const trimTo = (t, n) => { if (t.length <= n) return t; const cut = t.slice(0, n); const i = cut.lastIndexOf(' '); return (i > 40 ? cut.slice(0, i) : cut) + '\u2026'; };
const plain = (md) => String(md ?? '').replace(/[#*_>`]/g, '').replace(/\s+/g, ' ').trim();
const block = (lines) => lines.join('\n');
const rel = (p, prefix = '') => (String(p || '').startsWith('/') ? prefix + String(p).slice(1) : String(p || ''));

const site = JSON.parse(rd(join(ROOT, 'content/site.json')));
const videosDir = join(ROOT, 'content/videos');
const videos = (existsSync(videosDir) ? readdirSync(videosDir).filter((f) => f.endsWith('.json')) : [])
  .map((f) => ({ slug: f.replace(/\.json$/, ''), ...JSON.parse(rd(join(videosDir, f))) }))
  .filter((v) => v && String(v.video || '').trim())
  .sort((a, b) => (Number(a.order) || 9999) - (Number(b.order) || 9999) || String(a.title).localeCompare(String(b.title)));
const casesDir = join(ROOT, 'content/cases');
const cases = readdirSync(casesDir).filter((f) => f.endsWith('.json'))
  .map((f) => ({ slug: f.replace(/\.json$/, ''), ...JSON.parse(rd(join(casesDir, f))) }))
  .sort((a, b) => (Number(a.order) || 9999) - (Number(b.order) || 9999) || String(a.title).localeCompare(String(b.title)));

function footerLinks(base = '') {
  const c = site.contact || {};
  const items = [];
  const push = (href, text) => { if (href) items.push(`      <li><a href="${esc(href)}" target="_blank" rel="noopener">${esc(text)}</a></li>`); };
  // Footer carries WhatsApp and Facebook only, matching the contact page (Ali, Dec 4).
  // Instagram, TikTok and the email address stay in content/site.json so they can be restored here.
  push(c.whatsapp_url, 'WhatsApp');
  push(c.facebook_url, 'Facebook');
  return items.join('\n');
}

const BRAND_ICONS = {
  whatsapp: { color: '#25D366', d: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z' },
  facebook: { color: '#1877F2', d: 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z' },
  instagram: { color: '#E4405F', d: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077' },
  tiktok: { color: '#25F4EE', d: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z' },
  email: { color: '#EA4335', d: 'M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z' },
};
const iconFor = (name) => {
  const ic = BRAND_ICONS[name.toLowerCase()];
  if (!ic) return '';
  return `<span class="contact-icon" style="color:${ic.color}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${ic.d}"/></svg></span>`;
};

function contactList() {
  const c = site.contact || {};
  const li = (id, href, name, value, external) => [
    `      <li><a class="contact-link"${id ? ` id="${id}"` : ''} href="${esc(href)}"${external ? ' target="_blank" rel="noopener"' : ''}>`,
    `        <span class="contact-name">${iconFor(name)}${esc(name)}</span>`,
    `        <span class="contact-value">${esc(value)}</span>`,
    '      </a></li>',
  ];
  const lines = ['    <ul class="contact-list">'];
  if (c.whatsapp_url) lines.push(...li('', c.whatsapp_url, 'WhatsApp', c.whatsapp_label || c.whatsapp_url, true));
  if (c.facebook_url) lines.push(...li('facebook', c.facebook_url, 'Facebook', c.facebook_label || c.facebook_url, true));
  // Contact page shows WhatsApp and Facebook only, at Ali's request (Dec 4).
  // Instagram, TikTok and the email address stay in content/site.json so the footer
  // links keep working and any of these rows can be restored with one line.
  lines.push('    </ul>');
  if (!c.email) lines.push('    <p class="contact-note">Email is a placeholder link — the real address goes here once it is added.</p>');
  return block(lines);
}

const frame = (c, placeholderLabel, num, prefix = '') => {
  const cover = (c.images || []).filter(Boolean)[0];
  if (cover) return `<div class="ph-img"><img src="${esc(rel(cover, prefix))}" alt="${esc(c.title)}" loading="lazy"></div>`;
  return `<div class="ph"><span class="ph-num">${pad(num)}</span><span class="ph-label">${esc(placeholderLabel)}</span></div>`;
};

function homeCards(list) {
  return block(list.flatMap((c, i) => [
    `      <a class="case-card" href="cases/${esc(c.slug)}.html">`,
    `        ${frame(c, 'Placeholder', i + 1)}`,
    `        <p class="case-name">${esc(label(c.category))}</p>`,
    '      </a>',
  ]));
}

function gridCard(c, n) {
  return [
    `        <a class="case-card" href="cases/${esc(c.slug)}.html">`,
    `          ${frame(c, 'Sample case', n)}`,
    `          <p class="case-name">${esc(c.title)}</p>`,
    `          <p class="case-meta">${esc(label(c.category))}</p>`,
    '        </a>',
  ];
}

function categoryBlocks() {
  const known = CATS.map((c) => c[0]);
  const extra = [...new Set(cases.map((c) => c.category))].filter((v) => !known.includes(v));
  const lines = [];
  for (const g of known.concat(extra)) {
    const items = cases.filter((c) => c.category === g);
    if (!items.length) continue;
    lines.push('  <section class="cat-block wrap">',
      '    <div class="cat-head">',
      `      <h2 class="cat-title">${esc(label(g))}</h2>`,
      `      <span class="cat-count">${pad(items.length)} ${items.length === 1 ? 'case' : 'cases'}</span>`,
      '    </div>',
      '    <div class="grid-cases cols-3">');
    items.forEach((c, i) => lines.push(...gridCard(c, i + 1)));
    lines.push('    </div>', '  </section>');
  }
  return block(lines);
}


// Shown until Ali adds his first video in the CMS, so the page never looks empty.
const SAMPLE_VIDEOS = [
  { title: 'Crown design walkthrough', video: 'assets/video/sample-01.mp4', cover: 'assets/video/sample-01.jpg', description: 'A short walkthrough of a single crown, from the scan to the finished design.' },
  { title: 'Full arch assembly', video: 'assets/video/sample-02.mp4', cover: 'assets/video/sample-02.jpg', description: 'How a full arch comes together on four implants, piece by piece.' },
  { title: 'exocad timelapse', video: 'assets/video/sample-03.mp4', cover: 'assets/video/sample-03.jpg', description: 'A design session sped up, start to finish.' },
];

const VIDEO_LEDE = 'Case walkthroughs and educational videos, playing right here on the site.';
const VIDEO_LEDE_SAMPLES = ' The three below are samples until the real videos are uploaded.';

function videoCard(v) {
  const cover = String(v.cover || '').trim();
  const desc = String(v.description || '').trim();
  return [
    `      <button class="video-card" data-video="${esc(rel(v.video))}" data-title="${esc(v.title)}">`,
    '        <div class="video-cover">',
    cover ? `          <img src="${esc(rel(cover))}" alt="" width="960" height="540" loading="lazy">` : '',
    '          <span class="play"><span></span></span>',
    '        </div>',
    `        <p class="video-title">${esc(v.title)}</p>`,
    desc ? `        <p class="video-desc">${esc(desc)}</p>` : '',
    '      </button>',
  ].filter(Boolean).join('\n');
}

function videoCards() {
  return block((videos.length ? videos : SAMPLE_VIDEOS).map(videoCard));
}

// Interactive viewers (exocad webviews) paint their own purple viewport and ship a
// desktop-sized UI. Both are fixed inside the file at build time, so the iframe needs
// no access to its own document from the page and can stay in a locked-down sandbox.
const VIEWER_CSS = 'body{background-color:#000!important}' +
  '@media (max-width:700px){' +
  '.cad-sidebar,.cad-engine-build,.cad-background-icon,.cad-show-hide-seperator,.cad-main-button,.cad-list-camera-fov{display:none!important}' +
  '.cad-main-folder-button{z-index:20!important}' +
  '}';


// Recolour the 3D background to the site's black and drop the mobile UI rules in.
// The uploaded file and the model are left as they are; only these values change.
function restyleViewer(html) {
  return html
    .replace(/BackgroundColor=\d+/g, 'BackgroundColor=0')
    .replace(/BackgroundColorDark=\d+/g, 'BackgroundColorDark=0')
    .replace(/DentalWebGL\.BackgroundColor\s*=\s*0x[0-9A-Fa-f]+/g, 'DentalWebGL.BackgroundColor = 0x000000')
    .replace(/USER_BACKGROUND_COLOR_ID,"0x[0-9A-Fa-f]{6}"/g, 'USER_BACKGROUND_COLOR_ID,"0x000000"')
    .replace(/<\/head>/i, `<style>${VIEWER_CSS}</style></head>`);
}

function casePage(c, prev, next) {
  let s = rd(join(ROOT, 'templates/case.html'));
  const facts = [{ label: 'Category', value: label(c.category) }].concat((c.facts || []).filter((f) => f && f.label && String(f.label).toLowerCase() !== 'category'));
  const factLines = ['    <ul class="case-facts">',
    ...facts.map((f) => `      <li>${esc(f.label)}<strong>${esc(f.value)}</strong></li>`),
    '    </ul>'];
  const imgs = (c.images || []).filter(Boolean);
  const figLines = imgs.length
    ? imgs.flatMap((src, i) => [
      '        <figure class="case-figure">',
      `          <div class="ph-img"><img src="${esc(rel(src, '../'))}" alt="${esc(c.title)} — image ${i + 1}" loading="lazy"></div>`,
      '        </figure>'])
    : ['        <figure class="case-figure">',
      '          <div class="ph"><span class="ph-num">01</span><span class="ph-label">Image coming soon</span></div>',
      '        </figure>'];
  const navLines = ['  <nav class="wrap case-nav" aria-label="Cases">',
    prev ? `    <a href="${esc(prev.slug)}.html">← ${esc(prev.title)}</a>` : '    <span></span>',
    next ? `    <a href="${esc(next.slug)}.html">${esc(next.title)} →</a>` : '    <span></span>',
    '  </nav>'];
  const paras = String(c.description || '').replace(/\r/g, '').split(/\n{2,}/).map((t) => t.trim()).filter(Boolean);
  s = put(s, 'TITLE', esc(c.title) + ' — DT. Ali Gamal');
  s = put(s, 'META_DESC', esc(trimTo(plain(c.description), 155)));
  s = put(s, 'CATEGORY', esc(label(c.category)));
  s = put(s, 'CASE_TITLE', esc(c.title));
  s = put(s, 'CASE_NOTE', c.note ? `    <p class="case-note">${esc(c.note)}</p>` : '');
  s = put(s, 'CASE_FACTS', block(factLines));
  s = put(s, 'CASE_TEXT', block(paras.map((p) => `        <p>${esc(p.replace(/\n/g, ' '))}</p>`)));
  s = put(s, 'CASE_FIGURES', block(figLines));
  s = put(s, 'CASE_NAV', block(navLines));
  const hf = String(c.html_file || '').trim();
  const interactive = hf ? block([
    '  <section class="wrap case-interactive" id="viewer">',
    c.html_label ? `    <p class="case-interactive-label">${esc(c.html_label)}</p>` : '',
    `    <div class="case-interactive-frame"><iframe data-fit src="${esc(rel(hf, '../'))}" title="${esc(c.html_label || c.title)}" loading="lazy" allow="fullscreen" allowfullscreen sandbox="allow-scripts"></iframe></div>`,
    `    <p class="case-interactive-link"><a href="${esc(rel(hf, '../'))}" target="_blank" rel="noopener">Open full screen \u2197</a></p>`,
    '  </section>'].filter(Boolean)) : '';
  s = put(s, 'CASE_INTERACTIVE', interactive);
  s = put(s, 'FOOTER_LINKS', footerLinks('../'));
  return withChat(s, '../');
}

// ---------- customer service chat ----------
// The text lives in content/chat.json (edited from the Pages CMS); the widget itself is
// plain HTML + CSS + JS with no backend and no third-party service.
const chatPath = join(ROOT, 'content/chat.json');
const chat = existsSync(chatPath) ? JSON.parse(rd(chatPath)) : {};
const chatData = {
  title: chat.title || 'خدمة العملاء',
  subtitle: chat.subtitle || 'DT. Ali Gamal',
  greeting: chat.greeting || '',
  questions: (chat.questions || []).filter((q) => q && String(q.q || '').trim() && String(q.a || '').trim()),
  whatsapp_label: chat.whatsapp_label || 'كلمني على واتساب',
  whatsapp_message: chat.whatsapp_message || '',
  whatsapp: (site.contact && site.contact.whatsapp_url) || '',
};

const CHAT_ICON = `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false">
<path d="M14 32V26a18 18 0 0 1 36 0v6" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"/>
<rect x="8.5" y="30" width="11" height="20" rx="5.5" stroke="currentColor" stroke-width="4.2"/>
<rect x="44.5" y="30" width="11" height="20" rx="5.5" stroke="currentColor" stroke-width="4.2"/>
<rect x="12" y="35.5" width="4" height="9" rx="2" fill="currentColor"/>
<rect x="48" y="35.5" width="4" height="9" rx="2" fill="currentColor"/>
<path d="M50 50v2a6 6 0 0 1-6 6h-6" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"/>
<rect x="29.5" y="55.4" width="9" height="5.2" rx="2.6" stroke="currentColor" stroke-width="3.4"/>
<path d="M22 17H38A6 6 0 0 1 44 23V27A6 6 0 0 1 38 33H30L24 39V33H22A6 6 0 0 1 16 27V23A6 6 0 0 1 22 17Z" fill="currentColor" stroke="var(--dtc-hole,#0d0d0d)" stroke-width="5" paint-order="stroke" stroke-linejoin="round"/>
<circle class="dtc-dot" cx="24" cy="25" r="1.8"/>
<circle class="dtc-dot" cx="30" cy="25" r="1.8"/>
<circle class="dtc-dot" cx="36" cy="25" r="1.8"/>
</svg>`;

const CHAT_WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';

const chatWidget = () => block([
  '<div class="dtc" data-dtc dir="rtl" lang="ar">',
  '  <div class="dtc-panel" role="dialog" aria-modal="false" aria-labelledby="dtcTitle" tabindex="-1">',
  '    <div class="dtc-head">',
  `      <span class="dtc-head-mark">${CHAT_ICON}</span>`,
  '      <div class="dtc-head-text">',
  `        <p class="dtc-title" id="dtcTitle" data-dtc-title>${esc(chatData.title)}</p>`,
  `        <p class="dtc-sub" data-dtc-sub>${esc(chatData.subtitle)}</p>`,
  '      </div>',
  '      <button class="dtc-close" type="button" aria-label="إغلاق">&times;</button>',
  '    </div>',
  '    <div class="dtc-body" data-dtc-body>',
  '      <div class="dtc-suggest" data-dtc-chips></div>',
  '    </div>',
  '    <div class="dtc-foot">',
  `      <a class="dtc-wa" data-dtc-wa href="${esc(chatData.whatsapp || '#')}" target="_blank" rel="noopener">${CHAT_WA_ICON}<span>${esc(chatData.whatsapp_label)}</span></a>`,
  '    </div>',
  '  </div>',
  `  <button class="dtc-launcher" type="button" aria-expanded="false" aria-controls="dtcPanel" aria-label="خدمة العملاء — اسأل سؤال">${CHAT_ICON}</button>`,
  '</div>',
]);

function withChat(html, prefix = '') {
  if (!html.includes('</body>')) return html;
  return html.replace('</body>', `${chatWidget()}\n<script src="${prefix}js/chat-data.js"></script>\n<script src="${prefix}js/chat.js"></script>\n</body>`);
}

rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, 'cases'), { recursive: true });
for (const d of ['css', 'js', 'assets', 'admin']) if (existsSync(join(ROOT, d))) cpSync(join(ROOT, d), join(DIST, d), { recursive: true });
// the widget's text, generated from content/chat.json so the CMS edits flow through
writeFileSync(join(DIST, 'js/chat-data.js'),
  'window.DT_CHAT = ' + JSON.stringify(chatData).replace(/</g, '\\u003c') + ';\n');

const interactiveDist = join(DIST, 'assets/interactive');
if (existsSync(interactiveDist)) {
  for (const f of readdirSync(interactiveDist)) {
    if (!/\.html$/i.test(f)) continue;
    const p = join(interactiveDist, f);
    const before = rd(p);
    const after = restyleViewer(before);
    if (after !== before) writeFileSync(p, after);
  }
}

const aboutLines = (site.about?.paragraphs || []).filter(Boolean).map((p) => `        <p>${esc(p)}</p>`);
if (site.about?.note) aboutLines.push(`        <p class="about-note">${esc(site.about.note)}</p>`);

const home = [];
for (const [cat] of CATS) { const c = cases.find((x) => x.category === cat); if (c) home.push(c); }

const pages = {
  'index.html': { CASES_HOME: homeCards(home.slice(0, 5)), CASE_COUNT: pad(Math.min(home.length, 5)), FOOTER_LINKS: footerLinks() },
  'cases.html': { CASES_ALL: categoryBlocks(), CASES_LEDE: esc(site.cases_lede || ''), FOOTER_LINKS: footerLinks() },
  'videos.html': {
    VIDEO_LEDE: esc(VIDEO_LEDE + (videos.length ? '' : VIDEO_LEDE_SAMPLES)),
    VIDEO_CARDS: videoCards(),
    FOOTER_LINKS: footerLinks(),
  },
  'about.html': { ABOUT_TEXT: block(aboutLines), FOOTER_LINKS: footerLinks() },
  'contact.html': { CONTACT_LIST: contactList(), CONTACT_LEDE: esc(site.contact?.lede || ''), FOOTER_LINKS: footerLinks() },
};
for (const [file, repl] of Object.entries(pages)) {
  let s = rd(join(ROOT, file));
  for (const [k, v] of Object.entries(repl)) s = put(s, k, v);
  if (s.includes('<!--@')) throw new Error('unreplaced marker in ' + file);
  writeFileSync(join(DIST, file), withChat(s));
}

cases.forEach((c, i) => {
  const prev = cases[(i - 1 + cases.length) % cases.length];
  const next = cases[(i + 1) % cases.length];
  writeFileSync(join(DIST, 'cases', c.slug + '.html'), casePage(c, prev, next));
});
// GitHub Pages blocks files over 100 MB and the free site holds about 1 GB, so warn early.
for (const v of videos) {
  const p = join(ROOT, String(v.video).replace(/^\//, ''));
  if (!existsSync(p)) { console.warn(`video file missing: ${v.video} (${v.title})`); continue; }
  const mb = statSync(p).size / 1048576;
  if (mb > 50) console.warn(`large video: ${v.video} is ${mb.toFixed(1)} MB — GitHub refuses files over 100 MB and the free site holds about 1 GB total.`);
}
console.log(`built ${cases.length} cases, ${videos.length} videos, ${Object.keys(pages).length} pages -> dist/`);
