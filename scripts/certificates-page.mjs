// Builds the certificates page (docs/certificados/, served by GitHub Pages)
// from certificates.json, with the profile's own palette, frame art and
// pixel font from scripts/pixel/kit.mjs. It writes index.html and
// tokens.css; style.css, script.js and img/ are kept by hand next to them.
//
//   node scripts/certificates-page.mjs
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ICON_ART } from './pixel/hero.mjs';
import { C, SANS, THEME, U, escapeXml as esc, frame, notched, pixelText, pixelWidth } from './pixel/kit.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PAGE_DIR = path.join(ROOT, 'docs', 'certificados');
export const IMAGE_MAX = { side: 1600, bytes: 300_000 };

// Honest labels: a certificate is called one only when the document is one.
export const LABELS = { certificado: 'Certificado de reconhecimento', declaracao: 'Declaração de participação' };
export const kindOf = (d) => (d.type === 'certificado' && d.placement ? `${LABELS.certificado} · ${d.placement}` : LABELS[d.type]);

// ── Checks ──────────────────────────────────────────────────────────────────
const fail = (msg) => { throw new Error(`certificates.json: ${msg}`); };
const need = (value, field) => (typeof value === 'string' && value.trim() ? value : fail(`${field} is required (text)`));
const https = (value, field) => (/^https:\/\/\S+$/.test(value ?? '') ? value : fail(`${field} must be an https URL (got ${JSON.stringify(value)})`));

// Width and height of a WebP file (VP8, VP8L or VP8X), read from its header.
export function webpSize(file) {
  const b = readFileSync(file);
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') throw new Error(`${file} is not a WebP image`);
  const chunk = b.toString('ascii', 12, 16);
  if (chunk === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  if (chunk === 'VP8L') { const v = b.readUInt32LE(21); return { width: (v & 0x3fff) + 1, height: ((v >> 14) & 0x3fff) + 1 }; }
  if (chunk === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
  throw new Error(`${file}: unknown WebP chunk ${chunk}`);
}

function image(img, field, dir) {
  need(img?.file, `${field}.file`);
  if (!/^[a-z0-9-]+$/.test(img.file)) fail(`${field}.file must be a name without spaces or extension (got ${JSON.stringify(img.file)})`);
  need(img.alt, `${field}.alt`);
  const sizes = {};
  for (const [key, name] of [['full', `${img.file}.webp`], ['thumb', `${img.file}-thumb.webp`]]) {
    const file = path.join(dir, 'img', name);
    if (!existsSync(file)) fail(`${field}: missing img/${name}`);
    const size = webpSize(file);
    if (Math.max(size.width, size.height) > IMAGE_MAX.side) fail(`${field}: img/${name} is ${size.width}×${size.height}; at most ${IMAGE_MAX.side} px a side`);
    if (statSync(file).size > IMAGE_MAX.bytes) fail(`${field}: img/${name} is ${statSync(file).size} bytes; at most ${IMAGE_MAX.bytes}`);
    sizes[key] = size;
  }
  return { ...img, sizes };
}

function project(p, field) {
  need(p?.name, `${field}.name`);
  https(p.repo, `${field}.repo`);
  https(p.site, `${field}.site`);
  return p;
}

export function validateCertificates(data, dir = PAGE_DIR) {
  need(data.owner, 'owner');
  need(data.title, 'title');
  https(data.links?.github, 'links.github');
  https(data.links?.linkedin, 'links.linkedin');
  const documents = (data.documents ?? []).map((d, i) => {
    const f = `documents[${i}]`;
    if (!LABELS[d.type]) fail(`${f}.type must be "certificado" or "declaracao" (got ${JSON.stringify(d.type)})`);
    if (d.placement !== undefined && d.type !== 'certificado') fail(`${f}.placement only goes with a certificado`);
    for (const k of ['id', 'title', 'issuer', 'date', 'hours', 'summary']) need(d[k], `${f}.${k}`);
    return { ...d, project: project(d.project, `${f}.project`), document: image(d.document, `${f}.document`, dir), photos: (d.photos ?? []).map((p, j) => image(p, `${f}.photos[${j}]`, dir)) };
  });
  const presentations = (data.presentations ?? []).map((d, i) => {
    const f = `presentations[${i}]`;
    for (const k of ['id', 'title', 'course', 'date', 'summary']) need(d[k], `${f}.${k}`);
    return { ...d, project: project(d.project, `${f}.project`), photos: (d.photos ?? []).map((p, j) => image(p, `${f}.photos[${j}]`, dir)) };
  });
  const ids = [...documents, ...presentations].map((d) => d.id);
  if (new Set(ids).size !== ids.length) fail('every id must be unique');
  return { ...data, documents, presentations };
}

// ── Art from the kit, as data URIs for border-image ─────────────────────────
const svgUri = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges">${body}</svg>`)}")`;
const buttonArt = (face, hi) => svgUri(48, 48, `<path d="${notched(8, 8, 40, 40, 2)}" fill="#000" fill-opacity=".28"/><path d="${notched(0, 0, 40, 40, 2)}" fill="${C.line}"/><path d="${notched(U, U, 40 - 2 * U, 40 - 2 * U, 1)}" fill="${face}"/><rect x="${2 * U}" y="${U}" width="${40 - 4 * U}" height="${U}" fill="${hi}"/><rect x="${2 * U}" y="${40 - 2 * U}" width="${40 - 4 * U}" height="${U}" fill="#000" fill-opacity=".22"/>`);

export function renderTokens() {
  const roles = ['bg', 'bg2', 'bg3', 'line', 'frame', 'frameHi', 'text', 'muted', 'accent', 'accentHi', 'accentLo'];
  return `/* Generated by scripts/certificates-page.mjs from scripts/pixel/kit.mjs (theme "${THEME}"). Do not edit by hand. */
:root {
${roles.map((k) => `  --${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}: ${C[k]};`).join('\n')}
  --sans: ${SANS};
  --window: ${svgUri(64, 64, frame(64, 64))};
  --box: ${svgUri(32, 32, `<path d="${notched(0, 0, 32, 32, 1)}" fill="${C.line}"/><rect x="${U}" y="${U}" width="${32 - 2 * U}" height="${32 - 2 * U}" fill="${C.bg2}"/><rect x="${U}" y="${U}" width="${32 - 2 * U}" height="${U}" fill="${C.frame}"/>`)};
  --button: ${buttonArt(C.accent, C.accentHi)};
  --button-hover: ${buttonArt(C.accentHi, C.accentHi)};
  --button-alt: ${buttonArt(C.bg2, C.frameHi)};
  --button-alt-hover: ${buttonArt(C.frame, C.frameHi)};
}
`;
}

// ── Pixel words, drawn in currentColor so CSS picks the color ───────────────
// Each word is its own <svg>, so a long title wraps between words on a phone.
// Every box spans 11 rows (accent, capital, cedilla) so a line stays aligned.
function pixelWords(value, { shadow = false } = {}) {
  return String(value).split(' ').map((word) => {
    const w = pixelWidth(word, 1) + (shadow ? 1 : 0);
    const h = 11 + (shadow ? 1 : 0);
    const t = pixelText(word, 0, 0, 1, 'currentColor', shadow ? { shadow: 'SHADOW' } : {});
    return `<svg class="px" viewBox="0 -2 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false">${t.svg.replace('fill="SHADOW"', 'style="fill:var(--accent-lo)"')}</svg>`;
  }).join('');
}
const ARROW = ['..xxxxx', '....xxx', '...x.xx', '..x...x', '.x.....', 'x......', '.......'];
const BACK = ['...x...', '..x....', '.xxxxxx', '..x....', '...x...', '.......', '.......'];
const squares = (rows) => rows.flatMap((r, y) => [...r].map((c, x) => (c === 'x' ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : ''))).join('');
const art = (rows) => `<svg class="px icon" viewBox="0 0 ${rows[0].length} ${rows.length}" width="${rows[0].length}" height="${rows.length}" aria-hidden="true" focusable="false"><g fill="currentColor">${squares(rows)}</g></svg>`;

const sentence = (label) => `${label[0]}${label.slice(1).toLowerCase()}`;
function button(href, label, { alt = false, icon = ARROW, before = false, cls = '', name = sentence(label) } = {}) {
  return `<a class="btn${alt ? ' alt' : ''}${cls ? ` ${cls}` : ''}" href="${esc(href)}" rel="noopener">${before ? art(icon) : ''}<span class="label">${pixelWords(label)}</span><span class="sr-only">${esc(name)}</span>${before ? '' : art(icon)}</a>`;
}

function heading(level, eyebrow, title, sr, id) {
  return `<div class="heading">
  <p class="eyebrow">${pixelWords(eyebrow)}</p>
  <h${level}${id ? ` id="${id}"` : ''} class="title"><span class="sr-only">${esc(sr)}</span><span class="words" aria-hidden="true">${pixelWords(title, { shadow: true })}</span></h${level}>
</div>`;
}

// ── Cards ───────────────────────────────────────────────────────────────────
function thumb(img, { doc = false } = {}) {
  const { full, thumb: small } = img.sizes;
  return `<button class="thumb${doc ? ' doc' : ''}" type="button" data-full="img/${img.file}.webp" data-width="${full.width}" data-height="${full.height}" aria-label="Ampliar: ${esc(img.alt)}">
      <img src="img/${img.file}-thumb.webp" alt="${esc(img.alt)}" width="${small.width}" height="${small.height}" loading="lazy" decoding="async">
    </button>`;
}

function card(d, { presentation = false } = {}) {
  const kind = presentation ? 'Apresentação na faculdade' : kindOf(d);
  const proj = `<a href="${esc(d.project.repo)}" rel="noopener">${esc(d.project.name)}</a>${d.project.role ? ` (${esc(d.project.role)})` : ''}`;
  const rows = presentation
    ? [['Disciplina', esc(d.course)], ['Data', esc(d.date)], ['Projeto', proj]]
    : [['Emissor', esc(d.issuer)], ['Data', esc(d.date)], ['Carga horária', esc(d.hours)], ['Projeto', proj]];
  const doc = d.document ? `<figure class="doc-fig">${thumb(d.document, { doc: true })}<figcaption>${esc(LABELS[d.type])}</figcaption></figure>` : '';
  const photos = d.photos.length ? `<div class="photos count-${d.photos.length}">${d.photos.map((p) => thumb(p)).join('\n    ')}</div>` : '';
  return `<article class="card${d.document ? ' has-doc' : ''}" id="${esc(d.id)}" data-gallery="${esc(d.title)}" data-kind="${esc(d.type ?? 'apresentacao')}" aria-labelledby="${esc(d.id)}-title">
  <div class="info">
    <p class="kind">${esc(kind)}</p>
    <h3 id="${esc(d.id)}-title">${esc(d.title)}</h3>
    <dl class="meta">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <p class="summary">${esc(d.summary)}</p>
    <div class="links">${button(d.project.site, 'SITE', { name: `Site do ${d.project.name}` })}${button(d.project.repo, 'REPOSITÓRIO', { alt: true, name: `Repositório do ${d.project.name}` })}</div>
  </div>
  ${doc}
  ${photos}
</article>`;
}

export function renderPage(data) {
  const favicon = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 11 11" shape-rendering="crispEdges"><rect x="-1" y="-1" width="11" height="11" fill="${C.bg3}"/><g fill="${C.accent}">${squares(ICON_ART.certificates)}</g></svg>`)}`;
  return `<!doctype html>
<!-- Generated by scripts/certificates-page.mjs from certificates.json. Edit those, not this file. -->
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="${C.bg3}">
<title>${esc(data.title)} · ${esc(data.owner)}</title>
<meta name="description" content="${esc(`${data.title} de ${data.owner}: ${[...data.documents, ...data.presentations].map((d) => d.title).join(', ')}.`)}">
<link rel="icon" href="${favicon}">
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="style.css">
<script src="script.js" defer></script>
</head>
<body>
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<div class="wrap">
<header class="window top">
  ${heading(1, data.owner.toUpperCase(), data.title.toUpperCase(), `${data.owner}: ${data.title}`)}
  ${button(data.links.github, 'VOLTAR AO GITHUB', { alt: true, icon: BACK, before: true, cls: 'back', name: 'Voltar ao GitHub' })}
</header>
<main id="conteudo">
<section class="window" aria-labelledby="certificados">
  ${heading(2, 'DOCUMENTOS E FOTOS', 'CERTIFICADOS E DECLARAÇÕES', 'Certificados e declarações', 'certificados')}
  ${data.documents.map((d) => card(d)).join('\n')}
</section>
<section class="window" aria-labelledby="apresentacoes">
  ${heading(2, 'NA FACULDADE', 'APRESENTAÇÕES', 'Apresentações na faculdade', 'apresentacoes')}
  ${data.presentations.map((d) => card(d, { presentation: true })).join('\n')}
</section>
</main>
<footer class="window foot">
  ${button(data.links.github, 'GITHUB', { name: 'GitHub' })}
  ${button(data.links.linkedin, 'LINKEDIN', { alt: true, name: 'LinkedIn' })}
</footer>
</div>
<dialog class="lightbox" id="lightbox" aria-labelledby="lb-caption">
  <div class="lb-bar">
    <p class="lb-count" aria-live="polite"></p>
    <button class="lb-btn lb-close" type="button" aria-label="Fechar (Esc)">${pixelWords('X')}</button>
  </div>
  <figure class="lb-figure">
    <img class="lb-img" alt="">
    <figcaption class="lb-caption" id="lb-caption"></figcaption>
  </figure>
  <button class="lb-btn lb-prev" type="button" aria-label="Imagem anterior (seta para a esquerda)">${pixelWords('<')}</button>
  <button class="lb-btn lb-next" type="button" aria-label="Próxima imagem (seta para a direita)">${pixelWords('>')}</button>
</dialog>
</body>
</html>
`;
}

export function buildPage({ dataFile = path.join(ROOT, 'certificates.json'), dir = PAGE_DIR } = {}) {
  const data = validateCertificates(JSON.parse(readFileSync(dataFile, 'utf8')), dir);
  return { 'index.html': renderPage(data), 'tokens.css': renderTokens() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [name, content] of Object.entries(buildPage())) writeFileSync(path.join(PAGE_DIR, name), content);
  console.log(`Certificates page written to ${path.relative(process.cwd(), PAGE_DIR)}/`);
}
