// Builds the website into ./site from content.json + the image folders.
// Run: node build.mjs   (Node 18+, nothing to install)
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

process.chdir(import.meta.dirname ?? '.');
const c = JSON.parse(readFileSync('content.json', 'utf8'));
const OUT = 'site', written = [], missing = [];

const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const paras = list => list.map(p => `<p>${esc(p)}</p>`).join('\n');
const icon = name => readFileSync(`assets/icons/${name.toLowerCase().replace(/\W/g, '')}.svg`, 'utf8')
  .replace(/<title>.*?<\/title>/, '').replace('<svg role="img"', '<svg aria-hidden="true"');

// A link, or the same thing unclickable while its address is still empty in content.json.
function link(name, url, cls, inner) {
  if (!url) missing.push(`${name} link`);
  return url ? `<a class="${cls}" href="${esc(url)}">${inner}</a>` : `<span class="${cls}">${inner}</span>`;
}

// Width and height let the browser reserve space, so the comic doesn't jump while pages load.
function img(file, root, alt, extra = '') {
  const b = readFileSync(file);
  let w, h;
  if (b.readUInt32BE(0) === 0x89504e47) [w, h] = [b.readUInt32BE(16), b.readUInt32BE(20)];
  else if (b.readUInt16BE(0) === 0xffd8) {
    for (let i = 2; !w && b[i] === 0xff; i += 2 + b.readUInt16BE(i + 2))
      if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(b[i + 1]))
        [w, h] = [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
  }
  if (!w) throw new Error(`${file} is not a JPG or PNG`);
  return `<img src="${root}${file}" alt="${esc(alt)}" width="${w}" height="${h}" ${extra}>`;
}

const socials = Object.entries(c.social).map(([n, url]) =>
  `<li>${link(n, url, `social ${n.toLowerCase()}`, `${icon(n)}<span class="sr">${n}</span>`)}</li>`).join('');

function page(path, title, body, image = 'assets/welcome.jpg') {
  const root = path.includes('/') ? '../' : '', section = path.split(/[/.]/)[0];
  const full = path === 'index.html' ? c.title : `${title} - ${c.title}`;
  const nav = ['Home', 'Comics', 'Characters', 'About', 'Shop', 'Extras'].map(n => {
    const file = n === 'Home' ? 'index' : n.toLowerCase();
    return `<li><a href="${root}${file}.html"${file === section ? ' aria-current="page"' : ''}>${n}</a></li>`;
  }).join('');
  // No final address yet means this is a draft: keep it out of search engines.
  const share = !c.url ? '<meta name="robots" content="noindex">' : `<meta property="og:url" content="${esc(new URL(path, c.url))}">
<meta property="og:image" content="${esc(new URL(image, c.url))}">
<meta name="twitter:card" content="summary_large_image">`;
  mkdirSync(dirname(join(OUT, path)), { recursive: true });
  writeFileSync(join(OUT, path), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(c.description)}">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(c.description)}">
${share}
<link rel="icon" href="${root}assets/favicon.jpg">
<link rel="stylesheet" href="${root}assets/style.css">
</head>
<body>
<header><a href="${root}index.html">${img('assets/logo.png', root, c.title)}</a></header>
<nav class="box"><ul>${nav}</ul><ul>${socials}</ul></nav>
<main class="box">
${body}
</main>
<footer>${esc(c.copyright)}</footer>
</body>
</html>
`);
  written.push(path);
}

rmSync(OUT, { recursive: true, force: true });
for (const dir of ['assets', 'comics', 'characters', 'extras']) if (existsSync(dir)) cpSync(dir, join(OUT, dir), { recursive: true });

// Home
const support = Object.entries(c.support).map(([n, url]) =>
  link(n, url, `support ${n.toLowerCase().replace(/\W/g, '')}`, `${icon(n)}${n}`)).join('\n');
page('index.html', 'Home', `<h1>Welcome!</h1>
<div class="welcome">
${img('assets/welcome.jpg', '', 'An old envelope and a magnifying glass surrounded by postage stamps')}
<aside><h2>Support the artist</h2>
${support}</aside>
</div>`);

// Comics: images for season 1 episode 4 live in comics/s1e4, in reading order, cover first.
// comics/s1e4.jpg is its thumbnail; without one the first page is used.
const episodes = c.seasons.flatMap((titles, s) => titles.map((title, e) => {
  const id = `s${s + 1}e${e + 1}`;
  const files = readdirSync(`comics/${id}`).filter(f => !f.startsWith('.'))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).map(f => `comics/${id}/${f}`);
  return { season: s, name: `Episode ${e + 1}`, title, files, path: `comics/${id}.html`,
    thumb: existsSync(`comics/${id}.jpg`) ? `comics/${id}.jpg` : files[0] };
}));
page('comics.html', 'Comics', `<h1>Comics</h1>
<div class="seasons">${c.seasons.map((_, s) => {
  const list = episodes.filter(ep => ep.season === s);
  return `<section><h2>Season ${s + 1}</h2>${list.length ? `<ul>${list.map(ep => `<li><a href="${ep.path}">
${img(ep.thumb, '', '')}<b>${ep.name}</b>${esc(ep.title)}</a></li>`).join('')}</ul>` : '<p>Coming soon</p>'}</section>`;
}).join('\n')}</div>`);
episodes.forEach((ep, i) => {
  const step = (to, label) => to ? `<a href="../${to.path}">${label}</a>` : '<span></span>';
  page(ep.path, `${ep.name}: ${ep.title}`, `<h1>${ep.name}: ${esc(ep.title)}</h1>
<div class="reader">${ep.files.map((f, n) =>
    img(f, '../', n ? `${ep.name}, page ${n}` : `${ep.name} cover`, n > 1 ? 'loading="lazy"' : '')).join('\n')}</div>
<div class="steps">${step(episodes[i - 1], '← Previous')}<a href="../comics.html">All comics</a>${step(episodes[i + 1], 'Next →')}</div>`, ep.files[0]);
});

// Characters
page('characters.html', 'Characters', `<h1>Characters</h1>
<ul class="characters">${c.characters.map(ch => `<li><a href="characters/${ch.id}.html">
${img(`characters/${ch.id}.png`, '', '')}<b>${esc(ch.name)}</b></a></li>`).join('')}</ul>`);
for (const ch of c.characters) {
  const text = Object.entries(ch.text);
  if (!text.length) missing.push(`text for ${ch.name}`);
  page(`characters/${ch.id}.html`, ch.name, `<div class="character">
${img(`characters/${ch.id}.png`, '../', ch.name)}
<div><h1>${esc(ch.name)}</h1>
${text.map(([h, list]) => `<h2>${esc(h)}</h2>\n${paras(list)}`).join('\n') || '<p>Story coming soon.</p>'}
<p><a href="../characters.html">All characters</a></p></div>
</div>`, `characters/${ch.id}.png`);
}

// Text pages
page('about.html', 'About', `<div class="text"><h1>About</h1>\n${paras(c.about)}</div>`);
page('shop.html', 'Shop', `<div class="text centered"><h1>Shop</h1>\n${paras(c.shop.text)}
${c.shop.url ? link('Shop', c.shop.url, 'support', 'Visit the shop') : ''}</div>`);
// Each extra has a title, plus any of: text, image (a file in extras/) and link.
page('extras.html', 'Extras', `<div class="text centered"><h1>Extras</h1>\n${c.extras.map(x => `<section><h2>${esc(x.title)}</h2>
${x.image ? img(`extras/${x.image}`, '', x.title, 'loading="lazy"') : ''}
${paras(x.text ?? [])}
${x.link ? `<p><a href="${esc(x.link)}">${esc(x.linkText ?? 'Watch')}</a></p>` : ''}</section>`).join('\n')}</div>`);
if (!c.url) missing.push('url (the final web address; until it is set, search engines skip the site and shared links show no picture)');

// Check: every local link and image in every page must exist.
for (const p of written)
  for (const [, ref] of readFileSync(join(OUT, p), 'utf8').matchAll(/(?:href|src)="(?!https?:)([^"]+)"/g))
    if (!existsSync(join(OUT, dirname(p), ref))) throw new Error(`${p} points to ${ref}, which does not exist`);

console.log(`Built ${written.length} pages in ${OUT}/`);
if (missing.length) console.log(`Still missing in content.json:\n- ${missing.join('\n- ')}`);
