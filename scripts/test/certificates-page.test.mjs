import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { LABELS, PAGE_DIR, buildPage, kindOf, validateCertificates } from '../certificates-page.mjs';
import { C } from '../pixel/kit.mjs';

const DATA = JSON.parse(await readFile(new URL('../../certificates.json', import.meta.url), 'utf8'));
const PAGE = buildPage();
const html = PAGE['index.html'];
const cards = Object.fromEntries([...html.matchAll(/<article class="card[^"]*" id="([^"]+)"[\s\S]*?<\/article>/g)].map((m) => [m[1], m[0]]));
const changed = (edit) => {
  const d = structuredClone(DATA);
  edit(d);
  return () => validateCertificates(d);
};

test('the committed page is what the generator writes', async () => {
  for (const [name, content] of Object.entries(PAGE)) {
    assert.equal(await readFile(path.join(PAGE_DIR, name), 'utf8'), content, `${name} is stale: run node scripts/certificates-page.mjs`);
  }
});

test('cards come in order: certificates and declarations, then presentations', () => {
  assert.deepEqual(Object.keys(cards), [...DATA.documents.map((d) => d.id), ...DATA.presentations.map((d) => d.id)]);
  assert.ok(html.indexOf('id="certificados"') < html.indexOf('id="apresentacoes"'));
});

// A declaration is never called a certificate.
test('every card carries the honest label of its document', () => {
  for (const d of DATA.documents) {
    const card = cards[d.id];
    assert.ok(card.includes(`<p class="kind">${kindOf(d)}</p>`), d.id);
    if (d.type === 'declaracao') {
      assert.doesNotMatch(card, /certificad/i, d.id);
      assert.ok(card.includes(LABELS.declaracao), d.id);
    }
  }
  assert.equal(kindOf({ type: 'certificado', placement: '1º lugar' }), 'Certificado de reconhecimento · 1º lugar');
  assert.throws(changed((d) => { d.documents[1].placement = '1º lugar'; }), /placement only goes with a certificado/);
  assert.throws(changed((d) => { d.documents[1].type = 'certificate'; }), /type must be "certificado" or "declaracao"/);
});

test('each card shows title, issuer, date, hours and both project links', () => {
  for (const d of DATA.documents) {
    const card = cards[d.id];
    for (const value of [d.title, d.issuer, d.date, d.hours]) assert.ok(card.includes(value.replace(/&/g, '&#38;')), `${d.id}: ${value}`);
    assert.ok(card.includes(`href="${d.project.repo}"`) && card.includes(`href="${d.project.site}"`), d.id);
  }
});

test('every image is local, described, lazy and opens full size', () => {
  const imgs = [...html.matchAll(/<img src="([^"]+)" alt="([^"]*)" width="(\d+)" height="(\d+)" loading="lazy" decoding="async">/g)];
  const all = [...DATA.documents.flatMap((d) => [d.document, ...d.photos]), ...DATA.presentations.flatMap((d) => d.photos)];
  assert.equal(imgs.length, all.length);
  for (const [, src, alt] of imgs) {
    assert.match(src, /^img\/[a-z0-9-]+-thumb\.webp$/);
    assert.ok(alt.length > 20, src);
  }
  assert.equal([...html.matchAll(/data-full="img\/[a-z0-9-]+\.webp"/g)].length, all.length);
});

// The photos and scans must not carry where or when they were taken.
test('images carry no metadata and stay small', async () => {
  for (const name of await readdir(path.join(PAGE_DIR, 'img'))) {
    assert.match(name, /^[a-z0-9-]+\.webp$/, name);
    const b = await readFile(path.join(PAGE_DIR, 'img', name));
    for (let at = 12; at < b.length - 8;) {
      const chunk = b.toString('ascii', at, at + 4);
      assert.ok(!['EXIF', 'XMP ', 'ICCP'].includes(chunk), `${name} has a ${chunk} chunk`);
      at += 8 + b.readUInt32LE(at + 4) + (b.readUInt32LE(at + 4) % 2);
    }
    assert.ok(b.length <= 300_000, name);
  }
  assert.throws(changed((d) => { d.documents[0].photos[0].file = 'missing-photo'; }), /missing img\/missing-photo\.webp/);
});

test('nothing is loaded from outside and the colors are the profile\'s', async () => {
  const css = `${PAGE['tokens.css']}${await readFile(path.join(PAGE_DIR, 'style.css'), 'utf8')}`;
  assert.doesNotMatch(html, /<(script|link|img)[^>]+(src|href)="https?:/);
  assert.doesNotMatch(css, /url\(["']?https?:|@import/);
  for (const role of ['bg', 'bg2', 'bg3', 'text', 'muted', 'accent', 'accentHi']) {
    assert.ok(PAGE['tokens.css'].includes(`: ${C[role]};`), role);
  }
  const styleOnly = await readFile(path.join(PAGE_DIR, 'style.css'), 'utf8');
  assert.doesNotMatch(styleOnly, /#[0-9a-f]{3,6}\b/i, 'style.css takes its colors from tokens.css');
});

test('the top leads back to GitHub and the footer to GitHub and LinkedIn', () => {
  const top = html.match(/<header[\s\S]*?<\/header>/)[0];
  assert.ok(top.includes(`href="${DATA.links.github}"`));
  const foot = html.match(/<footer[\s\S]*?<\/footer>/)[0];
  assert.ok(foot.includes(`href="${DATA.links.github}"`) && foot.includes(`href="${DATA.links.linkedin}"`));
  assert.match(html, /<dialog class="lightbox" id="lightbox"/);
});
