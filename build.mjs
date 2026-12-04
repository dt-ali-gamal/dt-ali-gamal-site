import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, existsSync } from 'node:fs';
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
const casesDir = join(ROOT, 'content/cases');
const cases = readdirSync(casesDir).filter((f) => f.endsWith('.json'))
  .map((f) => ({ slug: f.replace(/\.json$/, ''), ...JSON.parse(rd(join(casesDir, f))) }))
  .sort((a, b) => (Number(a.order) || 9999) - (Number(b.order) || 9999) || String(a.title).localeCompare(String(b.title)));

function footerLinks(base = '') {
  const c = site.contact || {};
  const items = [];
  const push = (href, text) => { if (href) items.push(`      <li><a href="${esc(href)}" target="_blank" rel="noopener">${esc(text)}</a></li>`); };
  push(c.whatsapp_url, 'WhatsApp');
  push(c.facebook_url, 'Facebook');
  push(c.instagram_url, 'Instagram');
  push(c.tiktok_url, 'TikTok');
  items.push(`      <li><a href="${base}contact.html#email">Email</a></li>`);
  return items.join('\n');
}

function contactList() {
  const c = site.contact || {};
  const li = (id, href, name, value, external) => [
    `      <li><a class="contact-link"${id ? ` id="${id}"` : ''} href="${esc(href)}"${external ? ' target="_blank" rel="noopener"' : ''}>`,
    `        <span class="contact-name">${esc(name)}</span>`,
    `        <span class="contact-value">${esc(value)}</span>`,
    '      </a></li>',
  ];
  const lines = ['    <ul class="contact-list">'];
  if (c.whatsapp_url) lines.push(...li('', c.whatsapp_url, 'WhatsApp', c.whatsapp_label || c.whatsapp_url, true));
  if (c.facebook_url) lines.push(...li('facebook', c.facebook_url, 'Facebook', c.facebook_label || c.facebook_url, true));
  if (c.instagram_url) lines.push(...li('instagram', c.instagram_url, 'Instagram', c.instagram_label || c.instagram_url, true));
  if (c.tiktok_url) lines.push(...li('tiktok', c.tiktok_url, 'TikTok', c.tiktok_label || c.tiktok_url, true));
  if (c.email) {
    lines.push(...li('email', 'mailto:' + c.email, 'Email', c.email_label || c.email, false));
  } else {
    lines.push('      <li><a class="contact-link" id="email" href="#" data-pending>',
      '        <span class="contact-name">Email</span>',
      '        <span class="contact-value pending">Link pending</span>',
      '      </a></li>');
  }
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


const FIT_SCRIPT = `<script>
(function(){
  var CSS = '@media (max-width:700px){' +
    '.cad-sidebar,.cad-engine-build,.cad-background-icon,.cad-show-hide-seperator,.cad-main-button,.cad-list-camera-fov{display:none!important}' +
    'html:not(.ec-open) .cad-show-hide-list{display:none!important}' +
    '.cad-main-folder-button{z-index:20!important}' +
    '}';
  document.querySelectorAll('iframe[data-fit]').forEach(function(f){
    function apply(){
      try {
        var d = f.contentDocument; if (!d || !d.head) return;
        if (!d.getElementById('ec-fit')) {
          var s = d.createElement('style'); s.id = 'ec-fit'; s.textContent = CSS; d.head.appendChild(s);
          d.addEventListener('click', function(e){
            var t = e.target; if (t && t.closest && t.closest('.cad-main-folder-button')) d.documentElement.classList.toggle('ec-open');
          }, true);
        }
        f.contentWindow.dispatchEvent(new Event('resize'));
      } catch (e) {}
    }
    f.addEventListener('load', function(){ [0,400,1500,4000].forEach(function(t){ setTimeout(apply, t); }); });
    window.addEventListener('orientationchange', function(){ setTimeout(apply, 300); });
  });
})();
</script>`;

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
    `    <div class="case-interactive-frame"><iframe data-fit src="${esc(rel(hf, '../'))}" title="${esc(c.html_label || c.title)}" loading="lazy" allow="fullscreen" allowfullscreen sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock allow-modals"></iframe></div>`,
    `    <p class="case-interactive-link"><a href="${esc(rel(hf, '../'))}" target="_blank" rel="noopener">Open full screen \u2197</a></p>`,
    '  </section>',
    FIT_SCRIPT].filter(Boolean)) : '';
  s = put(s, 'CASE_INTERACTIVE', interactive);
  s = put(s, 'FOOTER_LINKS', footerLinks('../'));
  return s;
}

rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, 'cases'), { recursive: true });
for (const d of ['css', 'js', 'assets', 'admin']) if (existsSync(join(ROOT, d))) cpSync(join(ROOT, d), join(DIST, d), { recursive: true });

const aboutLines = (site.about?.paragraphs || []).filter(Boolean).map((p) => `        <p>${esc(p)}</p>`);
if (site.about?.note) aboutLines.push(`        <p class="about-note">${esc(site.about.note)}</p>`);

const home = [];
for (const [cat] of CATS) { const c = cases.find((x) => x.category === cat); if (c) home.push(c); }

const pages = {
  'index.html': { CASES_HOME: homeCards(home.slice(0, 5)), CASE_COUNT: pad(Math.min(home.length, 5)), CONTACT_LIST: contactList(), FOOTER_LINKS: footerLinks() },
  'cases.html': { CASES_ALL: categoryBlocks(), CASES_LEDE: esc(site.cases_lede || ''), FOOTER_LINKS: footerLinks() },
  'videos.html': { FOOTER_LINKS: footerLinks() },
  'about.html': { ABOUT_TEXT: block(aboutLines), FOOTER_LINKS: footerLinks() },
  'contact.html': { CONTACT_LIST: contactList(), CONTACT_LEDE: esc(site.contact?.lede || ''), FOOTER_LINKS: footerLinks() },
};
for (const [file, repl] of Object.entries(pages)) {
  let s = rd(join(ROOT, file));
  for (const [k, v] of Object.entries(repl)) s = put(s, k, v);
  if (s.includes('<!--@')) throw new Error('unreplaced marker in ' + file);
  writeFileSync(join(DIST, file), s);
}

cases.forEach((c, i) => {
  const prev = cases[(i - 1 + cases.length) % cases.length];
  const next = cases[(i + 1) % cases.length];
  writeFileSync(join(DIST, 'cases', c.slug + '.html'), casePage(c, prev, next));
});
console.log(`built ${cases.length} cases, ${Object.keys(pages).length} pages -> dist/`);
