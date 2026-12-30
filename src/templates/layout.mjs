// Page shell: head, header, footer. Every page goes through here, so the search setting in
// src/data/site.json reaches all of them.
import { esc } from '../lib/html.mjs';
import { icon } from './icons.mjs';

// Main navigation. Home is the logo link.
// "Visit a meeting" is the last item and is styled as the header's call to action.
export const NAV = [
  { key: 'network', label: 'The network', href: '/members/' },
  { key: 'membership', label: 'Membership', href: '/membership/' },
  { key: 'referrals', label: 'How referrals work', href: '/how-referrals-work/' },
  { key: 'resources', label: 'Resource center', href: '/blog/' },
  { key: 'about', label: 'About', href: '/about/' },
  { key: 'calendar', label: 'Events', href: '/calendar/' },
  { key: 'events', label: 'Visit a meeting', href: '/events/', cta: true },
];

/**
 * The club's logo, stored locally (src/assets/img). The empty margin around the mark
 * was trimmed from the original 2048 px file; the mark itself is unchanged.
 * size 'header' = 160 px tall file, 'large' = 480 px wide file. Aspect ratio 1456:1120.
 */
export function logoImg(u, size = 'header', cls = '', alt = '') {
  const file = size === 'large' ? 'club-logo-480.png' : 'club-logo-160.png';
  const [w, h] = size === 'large' ? [240, 185] : [73, 56];
  return `<img class="${cls}" src="${u(`/assets/img/${file}`)}" width="${w}" height="${h}" alt="${esc(alt)}" decoding="async">`;
}

// Wraps "10-minute", "W-2" and the like so they never split across two lines. Only touches text, not tags.
const keepTogether = (html) => html.replace(/\b(W-2|\d+-(?:minute|second))\b(?![^<]*>)/g, '<span class="nb">$1</span>');

export function layout(page, ctx) {
  const { club, u, site, hasPosts } = ctx;
  const url = site.address + (page.canonical || '/' + page.path.replace(/index\.html$/, ''));
  const listed = site.listedInSearch && page.path !== '404.html';
  const title = page.searchTitle || (page.title ? `${page.title} | ${club.name}` : `${club.name} | Business referrals in Stuart, FL`);
  const navItems = NAV.filter((n) => hasPosts || n.key !== 'resources').map((n) => {
    const current = page.nav === n.key ? ' aria-current="page"' : '';
    return n.cta
      ? `<li class="nav-cta"><a class="btn btn-gold btn-small" href="${u(n.href)}"${current}>${n.label}</a></li>`
      : `<li><a href="${u(n.href)}"${current}>${n.label}</a></li>`;
  }).join('');
  const m = club.meeting;

  return `<!doctype html>
<html lang="en" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${listed ? '' : '<meta name="robots" content="noindex">\n'}<title>${esc(title)}</title>
<meta name="description" content="${esc(page.description)}">
<meta name="theme-color" content="#102536">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(page.title || club.name)}">
<meta property="og:description" content="${esc(page.description)}">
${page.path === '404.html' ? '' : `<link rel="canonical" href="${esc(url)}">\n<meta property="og:url" content="${esc(url)}">`}
<meta property="og:site_name" content="${esc(club.name)}">
<meta property="og:image" content="${esc(site.address + club.shareImage)}">
<meta property="og:image:alt" content="${esc(club.shareImageAlt)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${u('/favicon.svg')}" type="image/svg+xml">
<link rel="apple-touch-icon" href="${u('/assets/img/touch-icon.png')}">
<link rel="preload" href="${u('/assets/fonts/newsreader.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${u('/assets/fonts/atkinson-next.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${u('/assets/css/site.css')}">
<script>document.documentElement.classList.remove('no-js')</script>
<script src="${u('/assets/js/site.js')}" defer></script>
${page.head || ''}
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="${u('/')}">
      ${logoImg(u, 'header')}
      <span class="brand-text"><span class="brand-name">Executive Club</span><span class="brand-sub">of Martin County</span></span>
      <span class="sr-only">, home</span>
    </a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">${icon.menu}<span class="label">Menu</span></button>
    <nav id="site-nav" class="site-nav" aria-label="Main">
      <ul>${navItems}</ul>
    </nav>
  </div>
</header>
<main id="main" tabindex="-1">
${keepTogether(page.body)}
</main>
<footer class="site-footer">
  <div class="wrap">
    <div class="footer-grid">
      <div>
        <p class="footer-mark"><span class="a">Executive Club</span><span class="b">of Martin County</span></p>
        <p>A business-referral breakfast club in Stuart, Florida. One member per profession.</p>
        <div class="social">
          ${club.social.map((s) => `<a href="${esc(s.url)}" rel="noopener">${icon[s.label.toLowerCase()]}<span class="sr-only">${esc(s.label)}</span></a>`).join('')}
        </div>
      </div>
      <div>
        <h2>Visit a meeting</h2>
        <p>Every ${esc(m.day)}, ${esc(m.time)}<br>${esc(m.venue)}<br>${esc(m.street)}<br>${esc(m.city)}, ${esc(m.state)} ${esc(m.zip)}</p>
        <a href="${esc(m.mapsUrl)}" rel="noopener">Get directions</a>
      </div>
      <div>
        <h2>Mailing address</h2>
        <address>${esc(club.mailing.line1)}<br>${esc(club.mailing.line2)}<br>${esc(club.mailing.line3)}</address>
      </div>
      <div>
        <h2>Explore</h2>
        <ul>
          <li><a href="${u('/members/')}">The Executive Network</a></li>
          <li><a href="${u('/calendar/')}">Events</a></li>
          <li><a href="${u('/membership/')}">Membership</a></li>
          <li><a href="${u('/how-referrals-work/')}">How referrals work</a></li>
          ${hasPosts ? `<li><a href="${u('/blog/')}">Resource center</a></li>` : ''}
          <li><a href="${u('/presenters/')}">Presentations</a></li>
          <li><a href="${u('/code-of-conduct/')}">Code of conduct</a></li>
          <li><a href="${u('/contact/')}">Contact the club</a></li>
          <li><a href="${u('/privacy/')}">Privacy</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <span>&copy; ${ctx.year} ${esc(club.name)}</span>
    </div>
  </div>
</footer>
</body>
</html>
`;
}
