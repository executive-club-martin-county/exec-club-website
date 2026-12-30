// Reusable pieces. Each takes plain data plus the page's URL helper `u`.
import { esc, initials, callName } from '../lib/html.mjs';
import { icon } from './icons.mjs';

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// Shows the member's photo when members.json has a "photo" (a path under src/assets, e.g. img/members/<slug>.jpg); otherwise their initials.
export const porthole = (member, group, size = '', u = null) =>
  member.photo && u
    ? `<span class="porthole has-photo ${size} c-${group?.color || 'navy'}"><img src="${u('/assets/' + member.photo)}" width="400" height="400" alt="${esc(member.name)}" loading="lazy" decoding="async"></span>`
    : `<span class="porthole ${size} c-${group?.color || 'navy'}" aria-hidden="true">${esc(initials(member.name))}</span>`;

export function pageHero({ eyebrow, title, lede, crumbs = [], u, extra = '' }) {
  const crumbHtml = crumbs.length
    ? `<nav class="crumbs" aria-label="Breadcrumb"><ol>${crumbs
        .map((c, i) =>
          i === crumbs.length - 1 ? `<li><span aria-current="page">${esc(c.label)}</span></li>` : `<li><a href="${u(c.href)}">${esc(c.label)}</a></li>`
        )
        .join('')}</ol></nav>`
    : '';
  return `<section class="page-hero on-dark">
  <div class="wrap">
    ${crumbHtml}
    ${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}
    <h1>${title}</h1>
    ${lede ? `<p class="lede">${lede}</p>` : ''}
    ${extra}
  </div>
</section>`;
}

export function memberCard(member, group, u) {
  const facts = [cap(member.category), member.town].filter(Boolean).map((f) => `<li>${esc(f)}</li>`).join('');
  const search = [member.name, member.business, member.category, member.town, group.name, ...(member.keywords || [])].join(' ');
  const site = member.website
    ? `<a class="btn btn-secondary btn-small" href="${esc(member.website)}" rel="noopener">Visit website<span class="sr-only"> of ${esc(member.business)}</span></a>`
    : '';
  return `<li class="card member-card" data-member-card data-group="${esc(group.slug)}" data-search="${esc(search)}">
  <div class="member-top">
    ${porthole(member, group, '', u)}
    <div>
      <h3><a href="${u(`/members/${member.slug}/`)}" style="text-decoration:none;color:inherit">${esc(member.name)}</a></h3>
      <p class="member-biz">${esc(member.business)}</p>
    </div>
  </div>
  <ul class="member-facts">${facts}</ul>
  <div class="member-actions">
    <a class="btn btn-primary btn-small" href="${u(`/members/${member.slug}/`)}">View page<span class="sr-only"> for ${esc(member.name)}</span></a>
    ${site}
  </div>
</li>`;
}

export function availableCard(u, n) {
  return `<li class="card member-card is-available" data-member-card data-group="available" data-search="available open seat">
  <div class="member-top">
    <span class="porthole c-coral" aria-hidden="true">?</span>
    <div>
      <h3>Available</h3>
      <p class="member-biz">This seat is open${n ? ` (${n})` : ''}</p>
    </div>
  </div>
  <p class="mb-0 muted">Don't see your profession here? The seat could be yours.</p>
  <div class="member-actions">
    <a class="btn btn-sun btn-small" href="${u('/membership/#open-professions')}">See open professions</a>
  </div>
</li>`;
}

/** Resource center content types. A post sets `type: spotlight`; `recap: true` makes it a presentation recap. */
export const POST_TYPES = {
  article: 'Article',
  recap: 'Presentation recap',
  spotlight: 'Member spotlight',
};
export const postType = (post) => (post.type === 'spotlight' ? 'spotlight' : post.recap ? 'recap' : 'article');

export function postCard(post, ctx) {
  const { u, membersBySlug, categoriesBySlug } = ctx;
  const author = membersBySlug[post.author];
  const cat = categoriesBySlug[post.category];
  return `<article class="card post-card">
  <p class="post-type">${POST_TYPES[postType(post)]}</p>
  <div class="post-tags"><a class="tag" href="${u(`/blog/category/${cat.slug}/`)}">${esc(cat.name)}</a></div>
  <h3><a href="${u(`/blog/${post.slug}/`)}">${esc(post.title)}</a></h3>
  <p>${esc(post.excerpt)}</p>
  <p class="post-byline">${porthole(author, ctx.groupOf(author), 'porthole-sm', u)}<span><strong>${esc(author.name)}</strong><br>${esc(author.business)}</span></p>
</article>`;
}

/** One post on its own: picture beside the words, with the video first when there is one. */
export function featurePost(post, ctx) {
  const { u, panels } = ctx;
  const panel = panels.find((p) => p.post === post.slug);
  const poster = (post.md.match(/poster="([^"]+)"/) || [])[1];
  const article = u(`/blog/${post.slug}/`);
  const video = panel && u(`/panels/${panel.slug}/`);
  return `<article class="feature-post">
  ${poster ? `<a class="feature-pic" href="${video || article}"><img src="${u(poster)}" width="1280" height="720" alt="${esc(post.title)}" loading="lazy" decoding="async"></a>` : ''}
  <div>
    <h3><a href="${article}">${esc(post.title)}</a></h3>
    <p>${esc(post.excerpt)}</p>
    <div class="actions">${video ? `<a class="btn btn-primary" href="${video}">Play the video</a>` : ''}<a class="btn btn-secondary" href="${article}">Read the article</a></div>
  </div>
</article>`;
}

/**
 * Shared start of every form. `form` tells /api/inquiry which fields to expect.
 * The hidden "company_url" box is a trap for bots: people never see it, so an entry that fills it is saved but not emailed.
 */
const formStart = (kind, labelledby) => `<form class="form" data-form action="/api/inquiry" method="post" aria-labelledby="${labelledby}">
  <input type="hidden" name="form" value="${kind}">
  <div class="sr-only" aria-hidden="true"><label>Leave this empty <input name="company_url" tabindex="-1" autocomplete="off"></label></div>`;

/** Hidden until site.js shows it. The first line is the good outcome; site.js replaces it if something goes wrong. */
const status = (detail) =>
  `<div class="form-status" role="status" tabindex="-1"><strong>Thank you. Your message was received.</strong><span>${detail}</span></div>`;

/** Inquiry form on a member's landing page. The club receives it and passes it to the member. */
export function inquiryForm(member) {
  const who = callName(member);
  const id = `inq-${member.slug}`;
  return `${formStart('member', `${id}-title`)}
  <input type="hidden" name="member" value="${esc(member.name)}, ${esc(member.business)}">
  <h2 id="${id}-title">Send ${esc(who)} an inquiry</h2>
  <p class="mb-0">The club passes your message to ${esc(member.name)} at ${esc(member.business.replace(/\.$/, ''))}. Please leave out private legal, medical or financial details.</p>
  <div><label for="${id}-name">Your name</label><input id="${id}-name" name="name" autocomplete="name" required></div>
  <div><label for="${id}-email">Email</label><input id="${id}-email" name="email" type="email" autocomplete="email" required></div>
  <div><label for="${id}-phone">Phone <span class="hint">(optional)</span></label><input id="${id}-phone" name="phone" type="tel" autocomplete="tel"></div>
  <div><label for="${id}-msg">How can ${esc(who)} help?</label><textarea id="${id}-msg" name="message" required></textarea></div>
  <div><label for="${id}-ref">Referred by a club member? <span class="hint">(optional)</span></label><input id="${id}-ref" name="referred_by"></div>
  <button class="btn btn-primary" type="submit">Send to ${esc(who)}</button>
  ${status(`The club will pass it to ${esc(member.name)}.`)}
</form>`;
}

/**
 * Guest visit request. The preferred-date list is filled in by site.js with the next six Wednesdays;
 * without JavaScript it still offers "first available" and "flexible".
 */
export function guestForm() {
  return `${formStart('guest', 'guest-title')}
  <h2 id="guest-title">Request a guest visit</h2>
  <p class="mb-0">Tell us a little about you and pick a Wednesday. The club confirms your seat at breakfast.</p>
  <div class="two-col">
    <div><label for="g-name">Your name</label><input id="g-name" name="name" autocomplete="name" required></div>
    <div><label for="g-email">Email</label><input id="g-email" name="email" type="email" autocomplete="email" required></div>
  </div>
  <div class="two-col">
    <div><label for="g-biz">Business</label><input id="g-biz" name="business" autocomplete="organization" required></div>
    <div><label for="g-prof">Profession</label><input id="g-prof" name="profession" required></div>
  </div>
  <div><label for="g-when">Preferred Wednesday</label>
    <select id="g-when" name="preferred_wednesday" data-wednesdays>
      <option value="first-available">The first available Wednesday</option>
      <option value="flexible">I'm flexible</option>
    </select>
  </div>
  <div><label for="g-ref">Who invited you? <span class="hint">(optional)</span></label><input id="g-ref" name="invited_by" placeholder="A member's name, if someone invited you"></div>
  <div><label for="g-msg">Anything we should know? <span class="hint">(optional)</span></label><textarea id="g-msg" name="message"></textarea></div>
  <button class="btn btn-primary" type="submit">Request my guest visit</button>
  ${status('The club will reply to confirm your Wednesday.')}
</form>`;
}

export function contactForm() {
  return `${formStart('contact', 'contact-title')}
  <h2 id="contact-title">Send a message</h2>
  <div class="two-col">
    <div><label for="c-name">Your name</label><input id="c-name" name="name" autocomplete="name" required></div>
    <div><label for="c-email">Email</label><input id="c-email" name="email" type="email" autocomplete="email" required></div>
  </div>
  <div><label for="c-topic">What's this about?</label>
    <select id="c-topic" name="topic">
      <option>Membership and guest visits</option>
      <option>Presenting as a nonprofit</option>
      <option>Finding a member for a referral</option>
      <option>Something else</option>
    </select>
  </div>
  <div><label for="c-msg">Message</label><textarea id="c-msg" name="message" required></textarea></div>
  <button class="btn btn-primary" type="submit">Send message</button>
  ${status('Someone from the club will reply.')}
</form>`;
}

export function seatChecker(id = 'seat-check') {
  return `<div class="checker" data-checker>
  <h3 id="${id}-title">Is my seat open?</h3>
  <p class="muted">One member per profession. Type yours to check.</p>
  <form role="search" aria-labelledby="${id}-title">
    <label class="sr-only" for="${id}">Your profession</label>
    <div style="display:flex;gap:.5rem;flex-wrap:wrap">
      <input class="search-input" id="${id}" type="search" placeholder="e.g. florist, dentist, payroll" autocomplete="off" style="flex:1 1 14rem">
      <button class="btn btn-primary" type="submit">Check</button>
    </div>
  </form>
  <div class="checker-result" aria-live="polite"></div>
</div>`;
}

/** JSON the seat checker reads. Built from members.json and open-professions.json. */
export function seatData(ctx) {
  const { members, open, u } = ctx;
  const data = {
    taken: members.map((m) => ({
      name: m.name,
      call: callName(m),
      business: m.business,
      category: m.category.charAt(0).toUpperCase() + m.category.slice(1),
      terms: [m.category, ...(m.keywords || [])].join(' '),
      page: u(`/members/${m.slug}/`),
      href: u(`/members/${m.slug}/`) + '#inquiry',
    })),
    open: open.professions.map((p) => ({ name: p.name, terms: [p.name, ...(p.keywords || [])].join(' ') })),
    guestHref: u('/events/#guest'),
    contactHref: u('/contact/'),
  };
  return `<script type="application/json" id="seat-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

