import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { LIMITS, validateProfile } from '../profile.mjs';

const PROFILE = JSON.parse(await readFile(new URL('../../profile.json', import.meta.url), 'utf8'));
// A fresh copy, changed by `edit`, for each case.
const changed = (edit) => {
  const p = structuredClone(PROFILE);
  edit(p);
  return () => validateProfile(p);
};

test('the real profile.json passes', () => {
  assert.equal(validateProfile(structuredClone(PROFILE)).name, PROFILE.name);
});

test('texts over their limit name the field, the limit and the value', () => {
  assert.throws(changed((p) => { p.hero.greeting = 'HELLO, I AM **DAVID**'; }), /profile\.json: hero\.greeting is too long \(17 > 13 characters\): HELLO, I AM \*\*DAVID\*\*/);
  assert.throws(changed((p) => { p.hero.roles[0] = 'X'.repeat(LIMITS.role + 1); }), new RegExp(`hero\\.roles\\[0\\] is too long \\(${LIMITS.role + 1} > ${LIMITS.role}`));
  assert.throws(changed((p) => { p.about.intro = 'a'.repeat(LIMITS.intro + 1); }), /about\.intro is too long/);
  assert.throws(changed((p) => { p.education[0].title = 'a'.repeat(LIMITS.eduTitle + 1); }), /education\[0\]\.title is too long/);
  assert.throws(changed((p) => { p.contact.text = 'a'.repeat(LIMITS.contact + 1); }), /contact\.text is too long/);
});

test('bold markers do not count toward a limit', () => {
  assert.doesNotThrow(changed((p) => { p.hero.greeting = 'HI, I\'M **DAVID**'; }));
});

test('required fields and lists are checked', () => {
  assert.throws(changed((p) => { delete p.hero.tagline; }), /profile\.json: hero\.tagline is required \(text\)/);
  assert.throws(changed((p) => { p.hero.roles = []; }), /hero\.roles needs at least 1 item/);
  assert.throws(changed((p) => { p.hero.roles = Array(LIMITS.roles + 1).fill('DEV'); }), new RegExp(`hero\\.roles has ${LIMITS.roles + 1} items; at most ${LIMITS.roles} fit`));
  assert.throws(changed((p) => { p.about.processes = []; }), /about\.processes needs at least 1 item/);
});

test('pixel-font fields only take characters the font has', () => {
  assert.throws(changed((p) => { p.hero.label = 'DAVID · OLINDA — PE'; }), /hero\.label: "—" is not in the pixel font/);
  assert.throws(changed((p) => { p.hero.roles[1] = 'DESENVOLVEDOR SÊNIOR'; }), /hero\.roles\[1\]: "Ê" is not in the pixel font/);
  assert.throws(changed((p) => { p.stack.next = ['Nest.js~']; }), /stack item: "~" is not in the pixel font/);
});

test('links must be usable', () => {
  assert.throws(changed((p) => { p.links.linkedin = 'http://linkedin.com/in/x'; }), /links\.linkedin must be an https URL/);
  assert.throws(changed((p) => { p.links.email = 'not-an-email'; }), /links\.email must be an email address/);
  assert.throws(changed((p) => { p.links.cv = 'assets/cv.docx'; }), /links\.cv must point to a \.pdf file/);
  assert.throws(changed((p) => { p.links.certificates = 'docs/certificados/'; }), /links\.certificates must be an https URL/);
  assert.doesNotThrow(changed((p) => { delete p.links.certificates; }));
});

test('education dates, the current entry and the path size are checked', () => {
  assert.throws(changed((p) => { p.education[0].start = '02/2026'; }), /education\[0\]\.start must be YYYY or YYYY-MM \(got "02\/2026"\)/);
  assert.throws(changed((p) => { p.education[0].end = '2025'; }), /education\[0\]\.end \(2025\) is before its start/);
  assert.throws(changed((p) => { p.education[1].current = true; p.education[1].now = 'Module 2'; }), /only one education entry can be current \(got 2\)/);
  assert.throws(changed((p) => { p.education.push({ title: 'Course', short: 'Course', school: 'School', start: '2026-10', status: 'In progress' }); }), /the education path fits 5 stops \(got 6/);
  assert.throws(changed((p) => { delete p.education[0].now; }), /education\[0\]\.now is required/);
});

test('certificates are optional but checked when present', () => {
  assert.doesNotThrow(changed((p) => { delete p.certificates; }));
  assert.doesNotThrow(changed((p) => { p.certificates = [{ name: 'Responsive Web Design', issuer: 'freeCodeCamp', date: '2026-06' }]; }));
  assert.throws(changed((p) => { p.certificates = [{ name: 'X', issuer: 'Y', date: 'June' }]; }), /certificates\[0\]\.date must be YYYY or YYYY-MM/);
});

test('each stack area has a pixel title that fits its block', () => {
  assert.throws(changed((p) => { delete p.stack.groups[0].label; }), /stack\.groups\[0\]\.label is required/);
  assert.throws(changed((p) => { p.stack.nextLabel = 'NEXT STEPS TO LEARN NOW'; }), /stack\.nextLabel is too long \(23 > 18/);
  assert.throws(changed((p) => { p.stack.groups[1].label = 'WEB ~ FRONT'; }), /stack\.groups\[1\]\.label: "~" is not in the pixel font/);
  assert.doesNotThrow(changed((p) => { p.stack.nextLabel = 'PRÓXIMOS PASSOS'; }));
});

test('stack items fit their block', () => {
  assert.throws(changed((p) => { p.stack.next = ['A VERY LONG TOOL NAME, REALLY']; }), /stack item too long \(29 > 24\): A VERY LONG TOOL NAME, REALLY/);
  assert.doesNotThrow(changed((p) => { p.stack.groups[0].items = ['Python (em aprendizado)', 'HTML Semântico']; }));
});
