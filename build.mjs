// Static site builder for the SiftLading website. No dependencies: `node build.mjs`.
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
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const mark = `<svg class="logo-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><rect width="32" height="32" rx="7" fill="var(--ink)"/><path d="M8 9.5h16" stroke="var(--paper)" stroke-width="2.2" stroke-linecap="round"/><path d="M8 16h8.5" stroke="var(--signal)" stroke-width="2.2" stroke-linecap="round"/><circle cx="22.5" cy="16" r="2.4" fill="var(--signal)"/><path d="M8 22.5h12" stroke="var(--paper)" stroke-width="2.2" stroke-linecap="round" opacity=".55"/></svg>`;
const logo = `<a class="logo" href="/" aria-label="${esc(cfg.name)} home">${mark}<span class="logo-word">Sift<span>Lading</span></span></a>`;

function header(active) {
  const links = NAV.map(([k, label, href]) =>
    `<li><a href="${href}"${k === active ? ' aria-current="page"' : ''}>${label}</a></li>`).join('');
  return `<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header" data-header>
  <div class="container header-inner">
    ${logo}
    <nav class="primary-nav" aria-label="Primary">
      <ul id="nav-list" class="nav-list" data-nav>${links}
        <li class="nav-demo"><a href="/demo/"${active === 'demo' ? ' aria-current="page"' : ''}><span class="live-dot" aria-hidden="true"></span>Live demo</a></li>
        <li class="nav-cta-mobile"><a class="btn btn-primary" href="/contact/">Request pilot access</a></li>
      </ul>
    </nav>
    <div class="header-actions">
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
  return `<footer class="site-footer">
  <div class="container footer-grid">
    <div class="footer-brand">
      ${logo}
      <p>${esc(cfg.tagline)}</p>
      <p class="footer-status"><span class="pill pill-dev">${esc(cfg.stage)}</span></p>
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
      <ul><li>${contactLine}</li><li><a href="/privacy/">Privacy Policy</a></li><li><a href="/terms/">Terms of Service</a></li></ul>
    </nav>
  </div>
  <div class="container footer-base">
    <p>&copy; ${cfg.foundingYear} ${esc(cfg.legalName || cfg.name)}. Privately held &middot; Founded ${cfg.foundingYear}.</p>
    <p>Product screens on this site use sample data. SiftLading is not affiliated with or endorsed by Amazon Web Services.</p>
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
  if (cfg.team.length) org.founder = cfg.team.map((p) => ({ '@type': 'Person', name: p.name, jobTitle: p.title, ...(p.linkedin ? { sameAs: p.linkedin } : {}) }));
  if (siteUrl) { org.url = siteUrl + '/'; org.logo = siteUrl + '/assets/img/logo.svg'; }
  if (cfg.email) org.email = cfg.email;
  return `<script type="application/ld+json">${JSON.stringify(org)}</script>`;
}

function teamCards() {
  return cfg.team.map((p) => `<article class="team-card">
    ${p.photo ? `<img src="${esc(p.photo)}" alt="${esc(p.name)}" width="96" height="96" loading="lazy">` : `<span class="avatar" aria-hidden="true">${esc(p.name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase())}</span>`}
    <h3>${esc(p.name)}</h3><p>${esc(p.title)}</p>
    ${p.linkedin ? `<a href="${esc(p.linkedin)}" rel="noopener">LinkedIn profile</a>` : ''}
  </article>`).join('');
}

function applyTokens(html) {
  const flags = { email: !!cfg.email, noemail: !cfg.email, domain: !!siteUrl, team: cfg.team.length > 0, legal: !!cfg.legalName };
  html = html.replace(/<!--if:(\w+)-->([\s\S]*?)<!--\/if:\1-->/g, (_, k, body) => (flags[k] ? body : ''));
  return html
    .replaceAll('{{name}}', esc(cfg.name))
    .replaceAll('{{entity}}', esc(cfg.legalName || cfg.name))
    .replaceAll('{{email}}', esc(cfg.email))
    .replaceAll('{{site_url}}', siteUrl)
    .replaceAll('{{year}}', String(cfg.foundingYear))
    .replaceAll('{{stage}}', esc(cfg.stage))
    .replaceAll('{{endpoint}}', esc(cfg.contactEndpoint))
    .replaceAll('{{team_cards}}', teamCards());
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
