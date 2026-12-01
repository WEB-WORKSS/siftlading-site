// Static site builder for the Siftlanding website. No dependencies: `node build.mjs`.
// Reads src/pages/*.html (each starts with a <!--meta {...}--> JSON line), wraps them in the
// shared layout, and writes dist/<route>/index.html plus 404.html, robots.txt and sitemap.xml.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const cfg = JSON.parse(readFileSync(join(root, 'site.config.json'), 'utf8'));
const dist = join(root, 'dist');
const siteUrl = cfg.domain ? `https://www.${cfg.domain.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}` : '';

const NAV = [
  ['product', 'Product', '/product/'],
  ['how', 'How it works', '/how-it-works/'],
  ['solutions', 'Solutions', '/solutions/'],
  ['technology', 'Technology', '/technology/'],
  ['security', 'Security', '/security/'],
  ['pricing', 'Pricing', '/pricing/'],
  ['about', 'About', '/about/'],
  ...(cfg.team.length ? [['team', 'Team', '/about/#team']] : []),
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const mark = `<svg class="logo-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><rect width="32" height="32" rx="7" fill="var(--ink)"/><path d="M8 9.5h16" stroke="var(--paper)" stroke-width="2.2" stroke-linecap="round"/><path d="M8 16h8.5" stroke="var(--signal)" stroke-width="2.2" stroke-linecap="round"/><circle cx="22.5" cy="16" r="2.4" fill="var(--signal)"/><path d="M8 22.5h12" stroke="var(--paper)" stroke-width="2.2" stroke-linecap="round" opacity=".55"/></svg>`;
const linkedinIcon = `<svg class="social-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="currentColor"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>`;
const logo = `<a class="logo" href="/" aria-label="${esc(cfg.name)} home">${mark}<span class="logo-word">Sift<span>landing</span></span></a>`;

function header(active) {
  const links = NAV.map(([k, label, href]) =>
    `<li><a href="${href}"${k === active ? ' aria-current="page"' : ''}>${label}</a></li>`).join('');
  const linkedinHeader = cfg.linkedin
    ? `<a class="header-social" href="${esc(cfg.linkedin)}" target="_blank" rel="noopener" aria-label="${esc(cfg.name)} on LinkedIn" title="${esc(cfg.linkedin)}">${linkedinIcon}<span>LinkedIn</span></a>`
    : '';
  const linkedinMobile = cfg.linkedin
    ? `<li class="nav-social-mobile"><a href="${esc(cfg.linkedin)}" target="_blank" rel="noopener">${linkedinIcon}<span>Follow ${esc(cfg.name)} on LinkedIn ↗</span></a></li>`
    : '';
  return `<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header" data-header>
  <div class="container header-inner">
    ${logo}
    <nav class="primary-nav" aria-label="Primary">
      <ul id="nav-list" class="nav-list" data-nav>${links}
        <li class="nav-demo"><a href="/demo/"${active === 'demo' ? ' aria-current="page"' : ''}><span class="live-dot" aria-hidden="true"></span>Live demo</a></li>
        ${linkedinMobile}
        <li class="nav-cta-mobile"><a class="btn btn-primary" href="/contact/">Request pilot access</a></li>
      </ul>
    </nav>
    <div class="header-actions">
      ${linkedinHeader}
      <a class="btn btn-primary btn-sm header-cta" href="/contact/">Request pilot access</a>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="nav-list" data-menu-toggle>
        <span class="sr-only">Open menu</span><span class="menu-bars" aria-hidden="true"></span>
      </button>
    </div>
  </div>
</header>`;
}

function footer() {
  const contactLine = cfg.email
    ? `<a href="mailto:${esc(cfg.email)}">${esc(cfg.email)}</a>`
    : `<a href="/contact/">Contact form</a>`;
  const linkedinPath = cfg.linkedin ? cfg.linkedin.replace(/^https?:\/\/(www\.)?/, '') : '';
  return `<footer class="site-footer">
  <div class="container footer-grid">
    <div class="footer-brand">
      ${logo}
      <p>${esc(cfg.tagline)}</p>
      <p class="footer-status"><span class="pill pill-dev">${esc(cfg.stage)}</span></p>
      ${cfg.linkedin ? `<p class="footer-social"><a class="social-pill" href="${esc(cfg.linkedin)}" target="_blank" rel="noopener">${linkedinIcon}<span>${esc(linkedinPath)}</span><span aria-hidden="true">↗</span></a></p>` : ''}
    </div>
    <nav aria-label="Product">
      <h2>Product</h2>
      <ul><li><a href="/product/">Platform</a></li><li><a href="/how-it-works/">How it works</a></li><li><a href="/demo/">Live demo</a></li><li><a href="/pricing/">Pricing</a></li></ul>
    </nav>
    <nav aria-label="Company">
      <h2>Company</h2>
      <ul><li><a href="/about/">About</a></li>${cfg.team.length ? '<li><a href="/about/#team">Team</a></li>' : ''}<li><a href="/solutions/">Solutions</a></li><li><a href="/technology/">Technology</a></li><li><a href="/security/">Security</a></li></ul>
    </nav>
    <nav aria-label="Contact and legal">
      <h2>Contact</h2>
      <ul><li>${contactLine}</li>${cfg.linkedin ? `<li><a href="${esc(cfg.linkedin)}" target="_blank" rel="noopener">LinkedIn ↗</a></li>` : ''}<li><a href="/privacy/">Privacy Policy</a></li><li><a href="/terms/">Terms of Service</a></li></ul>
    </nav>
  </div>
  <div class="container footer-base">
    <p>&copy; ${cfg.foundingYear} ${esc(cfg.legalName || cfg.name)}. Privately held &middot; Founded ${cfg.foundingYear}.</p>
    <p>Product screens on this site use sample data. ${esc(cfg.name)} is not affiliated with or endorsed by Amazon Web Services.</p>
  </div>
</footer>`;
}

function jsonLd() {
  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: cfg.name,
    description: cfg.description,
    foundingDate: String(cfg.foundingYear),
    slogan: cfg.tagline,
  };
  if (cfg.legalName) org.legalName = cfg.legalName;
  if (cfg.team.length) org.founder = cfg.team.map((p) => ({ '@type': 'Person', name: p.name, jobTitle: p.title, ...(p.email ? { email: p.email } : {}), ...(p.linkedin ? { sameAs: p.linkedin } : {}) }));
  if (siteUrl) { org.url = siteUrl + '/'; org.logo = siteUrl + '/assets/img/logo.svg'; }
  if (cfg.email) org.email = cfg.email;
  if (cfg.linkedin) org.sameAs = [cfg.linkedin];
  return `<script type="application/ld+json">${JSON.stringify(org)}</script>`;
}

function teamCards() {
  return cfg.team.map((p) => `<article class="leader-card">
    ${portrait(p)}
    <div class="leader-copy">
      <p class="leader-role">${esc(p.title)}</p>
      <h3 class="leader-name">${esc(p.name)}</h3>
      <p class="leader-bio">${esc(firstName(p))} founded ${esc(cfg.name)} in ${cfg.foundingYear} and leads the company${/ceo|chief executive/i.test(p.title) ? ' as Chief Executive Officer' : ''}.</p>
      <div class="btn-row">
        ${p.email ? `<a class="btn btn-ghost btn-sm" href="mailto:${esc(p.email)}">${esc(p.email)}</a>` : ''}
        ${p.linkedin ? `<a class="btn btn-ghost btn-sm" href="${esc(p.linkedin)}" target="_blank" rel="noopener">LinkedIn profile ↗</a>` : ''}
        ${cfg.linkedin ? `<a class="btn btn-ghost btn-sm" href="${esc(cfg.linkedin)}" target="_blank" rel="noopener">${linkedinIcon} ${esc(cfg.name)} on LinkedIn ↗</a>` : ''}
        <a class="btn btn-primary btn-sm" href="/contact/">Contact ${esc(cfg.name)}</a>
      </div>
    </div>
  </article>`).join('');
}

const initials = (p) => { const w = p.name.split(/\s+/).filter(Boolean); return ((w[0] || '')[0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase(); };
const firstName = (p) => p.name.split(/\s+/)[0];
function portrait(p) {
  return p.photo
    ? `<div class="leader-portrait"><img src="${esc(p.photo)}" alt="Portrait of ${esc(p.name)}" width="320" height="320" loading="lazy"></div>`
    : `<div class="leader-portrait" aria-hidden="true"><span>${esc(initials(p))}</span></div>`;
}

function founderStrip() {
  return cfg.team.map((p) => `<a class="founder-strip" href="/about/#team">
      <span class="founder-mini" aria-hidden="true">${p.photo ? `<img src="${esc(p.photo)}" alt="" width="56" height="56">` : esc(initials(p))}</span>
      <span class="founder-text"><span class="founder-role">${esc(p.title)}${p.email ? ` · ${esc(p.email)}` : ''}</span><strong>${esc(p.name)}</strong></span>
      <span class="founder-go" aria-hidden="true">→</span>
    </a>`).join('');
}

function applyTokens(html) {
  const flags = { email: !!cfg.email, noemail: !cfg.email, domain: !!siteUrl, team: cfg.team.length > 0, legal: !!cfg.legalName, linkedin: !!cfg.linkedin };
  html = html.replace(/<!--if:(\w+)-->([\s\S]*?)<!--\/if:\1-->/g, (_, k, body) => (flags[k] ? body : ''));
  return html
    .replaceAll('{{name}}', esc(cfg.name))
    .replaceAll('{{entity}}', esc(cfg.legalName || cfg.name))
    .replaceAll('{{email}}', esc(cfg.email))
    .replaceAll('{{linkedin}}', esc(cfg.linkedin || ''))
    .replaceAll('{{linkedin_icon}}', linkedinIcon)
    .replaceAll('{{site_url}}', siteUrl)
    .replaceAll('{{year}}', String(cfg.foundingYear))
    .replaceAll('{{stage}}', esc(cfg.stage))
    .replaceAll('{{endpoint}}', esc(cfg.contactEndpoint))
    .replaceAll('{{team_cards}}', teamCards())
    .replaceAll('{{founder_strip}}', founderStrip());
}

function page(meta, body) {
  const canonical = siteUrl ? `<link rel="canonical" href="${siteUrl}${meta.path}">\n<meta property="og:url" content="${siteUrl}${meta.path}">` : '';
  const scripts = ['/assets/js/site.js', ...(meta.scripts || [])].map((s) => `<script src="${s}" defer></script>`).join('\n');
  const title = meta.path === '/' ? meta.title : `${meta.title} · ${cfg.name}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(meta.description)}">
${canonical}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(cfg.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#14211d">
${meta.noindex ? '<meta name="robots" content="noindex">' : ''}
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600&family=Schibsted+Grotesk:wght@500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/site.css">
${jsonLd()}
</head>
<body class="page-${meta.nav || 'none'}">
${header(meta.nav)}
<main id="main" tabindex="-1">
${applyTokens(body)}
</main>
${footer()}
${scripts}
</body>
</html>
`;
}

if (existsSync(dist)) rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(join(root, 'src', 'assets'), join(dist, 'assets'), { recursive: true });

const routes = [];
for (const file of readdirSync(join(root, 'src', 'pages')).filter((f) => f.endsWith('.html'))) {
  const src = readFileSync(join(root, 'src', 'pages', file), 'utf8');
  const m = src.match(/^<!--meta\s+([\s\S]*?)-->\s*/);
  if (!m) throw new Error(`${file}: missing <!--meta {...}--> header`);
  const meta = JSON.parse(m[1]);
  const html = page(meta, src.slice(m[0].length));
  if (meta.path === '/404') { writeFileSync(join(dist, '404.html'), html); continue; }
  const outDir = join(dist, ...meta.path.split('/').filter(Boolean));
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'index.html'), html);
  routes.push(meta.path);
}

writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n${siteUrl ? `Sitemap: ${siteUrl}/sitemap.xml\n` : ''}`);
if (siteUrl) {
  const urls = routes.sort().map((p) => `  <url><loc>${siteUrl}${p}</loc></url>`).join('\n');
  writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
}
console.log(`Built ${routes.length} pages + 404 into dist/${siteUrl ? ` for ${siteUrl}` : ' (no domain set: canonical URLs and sitemap skipped)'}`);
