/* Generate static project documents. Edit data/projects.json, not generated HTML. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const projects = require('../data/projects.json');
const origin = 'https://montanacontracting.com';
const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const asset = value => '/' + value.replace(/^\/+/, '');
const projectPath = p => '/projects/' + p.slug + '/';
const variants = require('../data/image-variants.json');
const published = projects.filter(p => !p.placeholder);
const phone = '(845) 398-1778';
const phoneHref = 'tel:+18453981778';
const address = '173 N. Route 9W, Congers, NY 10920';

// Search results cut descriptions near 155 characters, so trim at a sentence break.
function trimDescription(text, max = 155) {
  if (text.length <= max) return text;
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)/g) || [text];
  let out = '';
  for (const s of sentences) { if ((out + s).trim().length > max) break; out += s; }
  if (out.trim()) return out.trim();
  return text.slice(0, max - 3).replace(/\s+\S*$/, '') + '...';
}
const description = p => trimDescription(p.description?.[0] || `${p.title} is a Montana Contracting project in ${p.location}.`);

// Resized WebP copies made by scripts/optimize-images.mjs. Originals stay for sharing tags.
const variantPath = (src, w) => '/assets/web/' + src.replace(/^assets\//, '').replace(/\.[a-z]+$/i, '') + `-${w}.webp`;
function sized(src, target) {
  const v = variants[src];
  if (!v) return asset(src);
  const w = [...v.widths].sort((a,b) => a-b).find(x => x >= target) || Math.max(...v.widths);
  return variantPath(src, w);
}
function srcset(src) {
  const v = variants[src];
  return v ? [...v.widths].sort((a,b) => a-b).map(w => `${variantPath(src, w)} ${w}w`).join(', ') : '';
}
function img(src, target, sizes, attrs) {
  const set = srcset(src);
  return `<img src="${sized(src, target)}"${set ? ` srcset="${set}" sizes="${sizes}"` : ''} ${attrs}>`;
}
const largest = src => sized(src, 99999);
// Optional per-project crop for the detail-page hero, e.g. "center 10%".
const heroPos = p => {
  if (!p.heroPosition) return '';
  if (!/^[a-z0-9%. ]+$/i.test(p.heroPosition)) throw new Error('Invalid heroPosition for ' + p.slug);
  return ` style="object-position:${p.heroPosition}"`;
};

function documentHTML(title, summary, route, image, body, gallery = false, extra = '', ogType = 'website') {
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | Montana Contracting</title>
<meta name="description" content="${esc(summary)}">
<link rel="canonical" href="${origin}${route}">
${extra}<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="Montana Contracting">
<meta property="og:title" content="${esc(title)} | Montana Contracting">
<meta property="og:description" content="${esc(summary)}">
<meta property="og:url" content="${origin}${route}">
<meta property="og:image" content="${origin}${asset(image)}">
<meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)} | Montana Contracting">
<meta name="twitter:description" content="${esc(summary)}">
<meta name="twitter:image" content="${origin}${asset(image)}">
<meta name="twitter:image:alt" content="${esc(title)}">
<meta name="theme-color" content="#0028cc">
<link rel="icon" href="/favicon.svg?v=montana-m-2" type="image/svg+xml">
<link rel="stylesheet" href="/assets/project-pages.css">
${gallery ? '<script src="/assets/project-gallery.js" defer></script>' : ''}
<script src="/assets/analytics.js" defer></script>
</head><body>
<a class="skip-link" href="#main">Skip to content</a>
<div id="project-page">${body}</div>
${gallery ? `<dialog class="pd__lightbox" id="project-lightbox" aria-label="Project image viewer">
<button type="button" class="pd__lb-btn pd__lb-close" data-close aria-label="Close image viewer">&times;</button>
<button type="button" class="pd__lb-btn pd__lb-prev" data-prev aria-label="Previous image">&#8249;</button>
<img data-viewer-image alt="">
<button type="button" class="pd__lb-btn pd__lb-next" data-next aria-label="Next image">&#8250;</button>
<p class="pd__lb-count" data-count aria-live="polite" aria-atomic="true"></p>
</dialog>` : ''}
</body></html>
`;
}

function bar(index = false) {
  return `<header class="pd__bar"><a href="/" class="pd__logo"><img src="/assets/montana-logo.svg" alt="Montana Contracting home"></a><a class="back" href="${index ? '/#featured' : '/projects/'}"><i aria-hidden="true"></i>${index ? 'Back to Home' : 'Back to Projects'}</a></header>`;
}

function detail(p, next) {
  const facts = [['Category',p.category],['Location',p.location],['Type',p.type], ...(p.architect ? [['Architect',p.architect]] : [])];
  const paragraphs = p.placeholder
    ? ['This project is part of our portfolio across the Hudson Valley and northern New Jersey. A full case study with photography and detail is being prepared.', 'Reach out and one of the three principals will walk you through the work.']
    : p.description;
  const gallery = p.images.slice(1).map((src,i) => { const full = i % 3 === 0; return `<a class="pd__shot${full ? ' pd__shot--full' : ''}" href="${largest(src)}" data-gallery-image aria-label="Open ${esc(p.title)} image ${i+2}">${img(src, full ? 1600 : 800, full ? '(max-width: 1280px) 100vw, 1280px' : '(max-width: 600px) 100vw, 640px', `alt="${esc(p.title)} image ${i+2}" loading="lazy" decoding="async"`)}</a>`; }).join('\n');
  const press = p.press?.length ? `<section class="pd__press" aria-label="Press"><h2 class="pd__gallery-head"><i aria-hidden="true"></i>As featured in</h2><div class="pd__press-links">${p.press.map(pr => `<a href="${esc(pr.url)}" target="_blank" rel="noopener">${esc(pr.outlet)}</a>`).join('<span aria-hidden="true">·</span>')}</div></section>` : '';
  const hero = p.video
    ? `<video controls muted loop playsinline preload="none" poster="${sized(p.images[0], 1600)}" aria-label="${esc(p.title)} project film" data-hero-film><source src="${asset(p.video)}" type="video/mp4"><a href="${asset(p.video)}">Watch the project film</a></video><a class="pd__hero-open" href="${largest(p.images[0])}" data-gallery-image aria-label="Open ${esc(p.title)} image 1">View photograph</a>`
    : `<a class="pd__hero-photo" href="${largest(p.images[0])}" data-gallery-image aria-label="Open ${esc(p.title)} image 1">${img(p.images[0], 1600, '(max-aspect-ratio: 4/3) 130vh, 100vw', `alt="${esc(p.title)}" fetchpriority="high"${heroPos(p)}`)}</a>`;
  const ld = {'@context':'https://schema.org','@graph':[
    {'@type':'BreadcrumbList','itemListElement':[
      {'@type':'ListItem',position:1,name:'Home',item:origin + '/'},
      {'@type':'ListItem',position:2,name:'Projects',item:origin + '/projects/'},
      {'@type':'ListItem',position:3,name:p.title,item:origin + projectPath(p)}]},
    {'@type':'CreativeWork','name':p.title,'description':description(p),'url':origin + projectPath(p),
      'image':origin + asset(p.images[0]),'locationCreated':{'@type':'Place','name':p.location},
      'creator':{'@type':'GeneralContractor','@id':origin + '/#business','name':'Montana Contracting'}}]};
  const extra = (p.placeholder ? '<meta name="robots" content="noindex, follow">\n' : '') + `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,'\\u003c')}</script>\n`;
  return documentHTML(p.title, description(p), projectPath(p), p.images[0], `${bar()}
<main id="main">
<div class="pd__hero${p.video ? ' pd__hero--film' : ''}">
${hero}
<div class="pd__hero-scrim"></div><div class="pd__hero-inner"><div class="pd__tags"><span class="pd__tag">${esc(p.category)}</span><span class="pd__tag pd__tag--ghost">${esc(p.location)}</span><span class="pd__tag pd__tag--ghost">${esc(p.type)}</span></div><h1 class="pd__title">${esc(p.title)}</h1></div>
</div>
<div class="pd__body"><div class="pd__lead"><dl class="pd__facts">${facts.map(([label,value]) => `<div><dt class="pd__fact-lab">${esc(label)}</dt><dd class="pd__fact-val">${esc(value)}</dd></div>`).join('')}</dl><div class="pd__desc">${paragraphs.map(t => `<p>${esc(t)}</p>`).join('')}</div></div>
${press}
<div class="pd__precon-link"><i aria-hidden="true"></i><a href="/pre-construction/">Built with our pre-construction process.</a></div>
${gallery ? `<section class="pd__gallery" aria-labelledby="gallery-title"><h2 class="pd__gallery-head" id="gallery-title"><i aria-hidden="true"></i>Gallery</h2><div class="pd__grid">${gallery}</div></section>` : ''}
</div>
<section class="pd__cta" aria-labelledby="cta-title"><div class="pd__cta-inner"><div class="pd__cta-k"><i aria-hidden="true"></i>Start a Project</div><h2 id="cta-title">Have a project like this?</h2><p>Tell us what you're planning. One of the three principals will call you back personally.</p><div class="pd__cta-actions"><a class="pd__cta-btn pd__cta-btn--solid" href="${phoneHref}">Call ${phone}</a><a class="pd__cta-btn" href="/#start-project">Let's Connect</a></div><p class="pd__cta-addr">${address} · Since 1984 · <a href="/privacy/">Privacy</a></p></div></section>
</main>
<footer class="pd__foot"><a class="back" href="/projects/"><i aria-hidden="true"></i>Back to Projects</a><div class="pd__next"><div class="k">Next Project</div><a href="${projectPath(next)}">${esc(next.title)}</a></div></footer>`, true, extra);
}

function index() {
  const cards = published.map(p => `<a class="pcard" href="${projectPath(p)}"><div class="pcard__img">${img(p.images[0], 800, '(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 420px', `alt="${esc(p.title)}" loading="lazy" decoding="async"`)}</div><h2>${esc(p.title)}</h2><div class="pcard__meta"><span class="navy">${esc(p.category)}</span><span>${esc(p.location)}</span><span>${esc(p.type)}</span></div></a>`).join('\n');
  const summary = `Explore ${published.length} Montana Contracting projects across New York and New Jersey.`;
  return documentHTML('All Projects', summary, '/projects/', published[0].images[0], `${bar(true)}<main id="main"><div class="pall__head"><div class="pall__k"><i aria-hidden="true"></i>Selected Works</div><h1>All Projects</h1><p>${summary}</p></div><div class="pall__grid">${cards}</div></main>`);
}

// Service and county pages. Copy lives in data/landing-pages.json.
const landing = require('../data/landing-pages.json');
const bySlug = Object.fromEntries(projects.map(p => [p.slug, p]));
const servicePath = s => '/' + s.slug + '/';
const areaPath = a => '/areas/' + a.slug + '/';
function landingProject(p, full) {
  const text = full ? p.description : p.description.slice(0, 1);
  return `<article class="lp__proj"><a class="lp__proj-img" href="${projectPath(p)}" aria-label="${esc(p.title)}">${img(p.images[0], 800, '(max-width: 860px) 100vw, 560px', `alt="${esc(p.title)}" loading="lazy" decoding="async"`)}</a><div class="lp__proj-text"><div class="pcard__meta"><span class="navy">${esc(p.category)}</span><span>${esc(p.location)}</span><span>${esc(p.type)}</span></div><h2><a href="${projectPath(p)}">${esc(p.title)}</a></h2>${text.map(t => `<p>${esc(t)}</p>`).join('')}<a class="lp__proj-more" href="${projectPath(p)}">View project</a></div></article>`;
}
function landingNav(current) {
  const s = landing.services.map(x => `<a href="${servicePath(x)}"${x.slug === current ? ' aria-current="page"' : ''}>${esc(x.nav)}</a>`).concat(`<a href="/pre-construction/">Pre-Construction</a>`).join('');
  const a = landing.areas.map(x => `<a href="${areaPath(x)}"${x.slug === current ? ' aria-current="page"' : ''}>${esc(x.name)}${x.state === 'NJ' ? ', NJ' : ''}</a>`).join('');
  return `<nav class="lp__links" aria-label="Services and areas"><div><div class="lp__links-k">Services</div>${s}</div><div><div class="lp__links-k">Where we build</div>${a}</div></nav>`;
}
function landingPage({route, title, tags, h1, heroSlug, projectSlugs, full, current, service}) {
  const list = projectSlugs.map(s => { const p = bySlug[s]; if (!p || p.placeholder) throw new Error('Landing page references a missing or unfinished project: ' + s); return p; });
  const hero = bySlug[heroSlug];
  const heroImage = hero.images[1] || hero.images[0];
  // Search snippet: the page title plus as many project names as fit in about 155 characters.
  let summary = `${title}, since 1984. Projects include ${list[0].title}`;
  for (const p of list.slice(1)) { if ((summary + ', ' + p.title + '.').length > 155) break; summary += ', ' + p.title; }
  summary += '.';
  const graph = [
    {'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem',position:1,name:'Home',item:origin + '/'},{'@type':'ListItem',position:2,name:title,item:origin + route}]},
    {'@type':'Service','name':service.name,'serviceType':service.type,'url':origin + route,
      'provider':{'@type':'GeneralContractor','@id':origin + '/#business','name':'Montana Contracting'},'areaServed':service.area}];
  const extra = `<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')}</script>\n`;
  return documentHTML(title, summary, route, heroImage, `${bar(true)}
<main id="main">
<div class="pd__hero">
<div class="pd__hero-photo">${img(heroImage, 1600, '(max-aspect-ratio: 4/3) 130vh, 100vw', `alt="${esc(hero.title)}" fetchpriority="high"`)}</div>
<div class="pd__hero-scrim"></div><div class="pd__hero-inner"><div class="pd__tags">${tags.map((t, i) => `<span class="pd__tag${i ? ' pd__tag--ghost' : ''}">${esc(t)}</span>`).join('')}</div><h1 class="pd__title lp__title">${esc(h1)}</h1></div>
</div>
<div class="pd__body">
<div class="lp__projs">${list.map(p => landingProject(p, full)).join('\n')}</div>
<div class="pd__precon-link"><i aria-hidden="true"></i><a href="/pre-construction/">Built with our pre-construction process.</a></div>
${landingNav(current)}
</div>
<section class="pd__cta" aria-labelledby="cta-title"><div class="pd__cta-inner"><div class="pd__cta-k"><i aria-hidden="true"></i>Start a Project</div><h2 id="cta-title">Have a project like this?</h2><p>Tell us what you're planning. One of the three principals will call you back personally.</p><div class="pd__cta-actions"><a class="pd__cta-btn pd__cta-btn--solid" href="${phoneHref}">Call ${phone}</a><a class="pd__cta-btn" href="/#start-project">Let's Connect</a></div><p class="pd__cta-addr">${address} · Since 1984 · <a href="/privacy/">Privacy</a></p></div></section>
</main>
<footer class="pd__foot"><a class="back" href="/"><i aria-hidden="true"></i>Back to Home</a><div class="pd__next"><div class="k">All Work</div><a href="/projects/">See every project</a></div></footer>`, false, extra);
}
const countyPlace = a => ({'@type':'AdministrativeArea','name':`${a.name}, ${a.state === 'NJ' ? 'New Jersey' : 'New York'}`});
function landingOutputs(files) {
  for (const s of landing.services) {
    files.set(s.slug + '/index.html', landingPage({route:servicePath(s), title:s.title, tags:[s.nav, 'Since 1984'], h1:s.nav, heroSlug:s.hero, projectSlugs:s.projects, full:false, current:s.slug,
      service:{name:s.nav, type:s.nav === 'Commercial' ? 'Commercial construction' : 'Custom home building', area:landing.areas.map(countyPlace)}}));
  }
  for (const a of landing.areas) {
    const label = `${a.name}, ${a.state}`;
    files.set('areas/' + a.slug + '/index.html', landingPage({route:areaPath(a), title:`General Contractor in ${label}`, tags:['General Contractor', label],
      h1:`${a.name.replace(' ', '\u00a0')}'s Most\u00a0Ambitious\u00a0Work`, heroSlug:a.projects[0], projectSlugs:a.projects, full:true, current:a.slug,
      service:{name:`General contracting in ${label}`, type:'General contracting', area:countyPlace(a)}}));
  }
  return [...landing.services.map(servicePath), ...landing.areas.map(areaPath)];
}

// Blog. Metadata lives in data/articles.json, bodies in data/articles/<slug>.md.
// Each new article ships as its own pull request on its publish date, so there is no date gating.
const articles = require('../data/articles.json');
const {renderMarkdown, headingsOf} = require('./markdown.cjs');
const articlePath = a => '/blog/' + a.slug + '/';
const articleImage = 'assets/photos/piaule-catskill.jpg';
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}
const byline = a => `${esc(a.author)} · <time datetime="${esc(a.date)}">${formatDate(a.date)}</time>`;
const arrow = '<span class="art__arrow" aria-hidden="true"></span>';

// Blog pages use the homepage's main menu and Contact section. Their styles are
// mirrored from index.html into assets/site-chrome.css; change both together.
function siteNav(current = 'page') {
  const links = [['/#story','Approach'],['/core-values/','Values'],['/people/','People'],['/#featured','Work'],['/blog/','Blog'],['/#precon','Pre-Con'],['/financing/','Financing'],['/#contact','Contact']];
  return `<nav class="nav nav--solid" id="nav" aria-label="Main navigation"><a href="/" class="nav__logo"><img class="logo-dark" src="/assets/montana-logo.svg" alt="Montana Contracting home"></a><div class="nav__links" id="main-nav-links">${links.map(([href, label]) => `<a href="${href}"${label === 'Blog' ? ` aria-current="${current}"` : ''}>${label}</a>`).join('')}</div><a href="/#start-project" class="nav__cta">Start a Project</a><a href="${phoneHref}" class="nav__call" aria-label="Call Montana Contracting at ${phone}">Call</a><button type="button" class="nav__burger" aria-expanded="false" aria-controls="main-nav-links">Menu</button></nav>`;
}
function siteFooter() {
  return `<section class="sec contact" id="contact" aria-labelledby="contact-title">
<div class="contact__grid"><div><div class="sec__index"><i aria-hidden="true"></i>Contact</div><h2 id="contact-title">Start a project.</h2><a href="/#start-project" class="contact__cta">Let's Talk <i aria-hidden="true"></i></a></div>
<div class="contact__details"><div class="cdetail"><div class="cdetail__lab">Phone</div><a href="${phoneHref}">${phone}</a></div><div class="cdetail"><div class="cdetail__lab">Address</div><p>${address}</p></div><div class="cdetail"><div class="cdetail__lab">Email</div><a href="mailto:info@montanacontracting.com">info@montanacontracting.com</a></div></div></div>
<div class="contact__foot"><span>© 2026 <b>Montana Contracting</b> · The Hudson Valley's Most Ambitious Work</span><span>General contractor since 1984</span>
<nav class="contact__page-links" aria-label="Services"><a href="/custom-homes/">Custom Homes</a><a href="/commercial/">Commercial</a><a href="/pre-construction/">Pre-Construction</a></nav>
<nav class="contact__page-links" aria-label="Where we build">${landing.areas.map(x => `<a href="${areaPath(x)}">${esc(x.name.replace(/ County$/, ''))}</a>`).join(' ')}</nav>
<nav class="contact__page-links" aria-label="More about Montana"><a href="/core-values/">Our values</a><a href="/blog/">Blog</a><a href="/financing/">Financing</a><a href="/privacy/">Privacy</a><a href="https://www.linkedin.com/company/montana-contracting-corp/" rel="me noopener" target="_blank">LinkedIn</a><a href="https://www.instagram.com/montanacontracting/" rel="me noopener" target="_blank">Instagram</a></nav></div>
</section>`;
}
const chrome = (main, current) => `<div class="has-site-nav">${siteNav(current)}\n${main}\n${siteFooter()}</div>`;
const chromeHead = '<link rel="stylesheet" href="/assets/site-chrome.css">\n<script src="/assets/site-nav.js" defer></script>\n';
const jsonLd = graph => `<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')}</script>\n`;
const publisher = {'@type':'GeneralContractor','@id':origin + '/#business','name':'Montana Contracting'};

function articleIndex(page, list) {
  const [lead, ...older] = list;
  const h1 = esc(page.h1).replace(/\S+-\S+/g, word => `<span class="art__nw">${word}</span>`);
  let items = '<p class="art__empty">New articles are on the way.</p>';
  if (lead) {
    items = `<a class="art__lead" href="${articlePath(lead)}"><div><h2>${esc(lead.title)}</h2><p class="art__lead-meta">${byline(lead)}</p></div><div><p class="art__lead-dek">${esc(lead.dek || lead.description)}</p><span class="art__btn">Read article${arrow}</span></div></a>`;
    if (older.length) items += `<div class="art__grid">${older.map(a => `<a class="art__card" href="${articlePath(a)}"><h3>${esc(a.title)}</h3><p>${esc(a.dek || a.description)}</p><p class="art__meta">${byline(a)}</p><span class="art__more">Read article${arrow}</span></a>`).join('')}</div>`;
  }
  const graph = [
    {'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem',position:1,name:'Home',item:origin + '/'},{'@type':'ListItem',position:2,name:'Blog',item:origin + '/blog/'}]},
    {'@type':'Blog','name':page.title,'description':page.description,'url':origin + '/blog/','publisher':publisher}];
  return documentHTML(page.title, page.description, '/blog/', articleImage, chrome(`<main id="main"><div class="pall__head art__index-head"><div class="pall__k"><i aria-hidden="true"></i>${esc(page.eyebrow)}</div><h1>${h1}</h1><p>${esc(page.intro)}</p></div><div class="art__index">${items}</div></main>`), false, chromeHead + jsonLd(graph));
}

function articlePage(a, next, body) {
  const heads = headingsOf(body);
  const items = heads.map(h => `<li><a href="#${h.id}">${esc(h.text)}</a></li>`).join('');
  const toc = heads.length >= 2;
  const tocDesktop = toc ? `<nav class="art__toc" aria-labelledby="toc-label"><p class="art__toc-label" id="toc-label">In this article</p><ol>${items}</ol></nav>` : '';
  const tocMobile = toc ? `<details class="art__toc-m"><summary>In this article</summary><nav aria-label="In this article"><ol>${items}</ol></nav></details>` : '';
  const nextLink = next ? `<nav class="art__next" aria-label="Next article"><div class="art__next-k">Next article</div><a href="${articlePath(next)}">${esc(next.title)}</a></nav>` : '';
  const graph = [
    {'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem',position:1,name:'Home',item:origin + '/'},{'@type':'ListItem',position:2,name:'Blog',item:origin + '/blog/'},{'@type':'ListItem',position:3,name:a.title,item:origin + articlePath(a)}]},
    {'@type':'BlogPosting','headline':a.title,'description':a.description,'datePublished':a.date,'author':{'@type':'Person','name':a.author},
      'publisher':publisher,'mainEntityOfPage':origin + articlePath(a),'image':origin + asset(articleImage)}];
  const head = chromeHead + (toc ? '<script src="/assets/article-toc.js" defer></script>\n' : '') + jsonLd(graph);
  return documentHTML(a.title, a.description, articlePath(a), articleImage, chrome(`<main id="main"><article class="art"><header class="art__head"><h1 class="art__title">${esc(a.title)}</h1>${a.dek ? `<p class="art__dek">${esc(a.dek)}</p>` : ''}<p class="art__meta">By ${byline(a)}</p></header><div class="art__layout"><div class="art__body">${tocMobile}${renderMarkdown(body)}</div>${tocDesktop}</div>${nextLink}</article></main>`, 'true'), false, head, 'article');
}

function articleOutputs(files, data, readBody) {
  const slugs = new Set();
  for (const a of data.articles) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.slug) || slugs.has(a.slug)) throw new Error('Invalid or duplicate article slug: ' + a.slug);
    const d = /^\d{4}-\d{2}-\d{2}$/.test(a.date) && new Date(a.date + 'T00:00:00Z');
    if (!d || isNaN(d) || d.toISOString().slice(0, 10) !== a.date) throw new Error('Article date must be a real YYYY-MM-DD date: ' + a.slug);
    slugs.add(a.slug);
  }
  const list = [...data.articles].sort((x, y) => y.date.localeCompare(x.date));
  files.set('blog/index.html', articleIndex(data.page, list));
  list.forEach((a, i) => files.set(`blog/${a.slug}/index.html`, articlePage(a, list.length > 1 ? list[(i + 1) % list.length] : null, readBody(a.slug))));
  return ['/blog/', ...list.map(articlePath)];
}

function outputs() {
  const files = new Map([['projects/index.html', index()]]);
  const landingRoutes = landingOutputs(files);
  const articleRoutes = articleOutputs(files, articles, slug => fs.readFileSync(path.join(root, 'data/articles', slug + '.md'), 'utf8'));
  const slugs = new Set();
  projects.forEach((p,i) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug) || slugs.has(p.slug)) throw new Error('Invalid or duplicate project slug: ' + p.slug);
    slugs.add(p.slug);
    for (const value of [...p.images, ...(p.video ? [p.video] : [])]) {
      if (!value.startsWith('assets/') || value.includes('..') || !fs.existsSync(path.join(root,value))) throw new Error('Missing or invalid project asset: ' + value);
    }
    const pos = published.indexOf(p);
    const next = pos >= 0 ? published[(pos+1)%published.length] : published[0];
    files.set(`projects/${p.slug}/index.html`, detail(p, next));
  });
  files.set('assets/legacy-project-routes.js', `/* Generated from data/projects.json. */\n(function(){\n  var routes=${JSON.stringify(Object.fromEntries([['all','/projects/'],['values','/core-values/'],['people','/people/'],['financing','/financing/'], ...projects.map(p => [p.slug,projectPath(p)])]))};\n  function route(){var slug=location.hash.slice(1);if(Object.prototype.hasOwnProperty.call(routes,slug))location.replace(routes[slug]+location.search);}\n  route();window.addEventListener('hashchange',route);\n})();\n`);
  const routes = ['/', '/pre-construction/', '/core-values/', '/people/', '/financing/', '/privacy/', '/projects/', ...landingRoutes, ...articleRoutes, ...published.map(projectPath)];
  files.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.map(route => `  <url><loc>${origin}${route}</loc></url>`).join('\n')}\n</urlset>\n`);
  return files;
}

if (require.main === module) {
  for (const [file, content] of outputs()) {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), {recursive:true});
    fs.writeFileSync(target, content);
  }
  console.log(`Generated ${projects.length} project pages and their index.`);
}
module.exports = {outputs, projects, published, trimDescription, landing, articles, articleOutputs, formatDate};
