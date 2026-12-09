// Checks profile.json before anything is drawn. Every limit keeps a text
// inside its panel; breaking one stops the run with a message that names the
// field, the limit and the value.
import { checkPixel, plain } from './pixel/kit.mjs';
import { STACK_ITEM_MAX, STACK_LABEL_MAX } from './pixel/sections.mjs';

export const LIMITS = {
  label: 26, greeting: 13, role: 22, roles: 6, tagline: 110,
  lead: 160, intro: 300, processes: 3, processLabel: 12, processText: 280, mission: 200, studying: 4, studyingItem: 90,
  education: 4, pathStops: 5, eduTitle: 46, eduShort: 14, eduSchool: 30, eduStatus: 46, eduNow: 12, eduGoal: 14,
  certificates: 6, certName: 60, certIssuer: 30, contact: 90,
};

const fail = (msg) => { throw new Error(`profile.json: ${msg}`); };

function str(value, field, max) {
  if (typeof value !== 'string' || !value.trim()) fail(`${field} is required (text)`);
  const len = plain(value).length;
  if (max && len > max) fail(`${field} is too long (${len} > ${max} characters): ${value}`);
  return value;
}

function list(value, field, min, max) {
  if (!Array.isArray(value)) fail(`${field} must be a list`);
  if (value.length < min) fail(`${field} needs at least ${min} item${min > 1 ? 's' : ''}`);
  if (value.length > max) fail(`${field} has ${value.length} items; at most ${max} fit`);
  return value;
}

const YM = /^\d{4}(-(0[1-9]|1[0-2]))?$/;
function date(value, field) {
  if (typeof value !== 'string' || !YM.test(value)) fail(`${field} must be YYYY or YYYY-MM (got ${JSON.stringify(value)})`);
  return value;
}

export function validateProfile(p) {
  if (!p || typeof p !== 'object') fail('must be an object');
  str(p.name, 'name');
  const h = p.hero ?? fail('hero is required');
  checkPixel(str(h.label, 'hero.label', LIMITS.label), 'hero.label');
  checkPixel(plain(str(h.greeting, 'hero.greeting', LIMITS.greeting)), 'hero.greeting', { keepCase: true });
  list(h.roles, 'hero.roles', 1, LIMITS.roles).forEach((r, i) => checkPixel(str(r, `hero.roles[${i}]`, LIMITS.role), `hero.roles[${i}]`));
  str(h.tagline, 'hero.tagline', LIMITS.tagline);

  const l = p.links ?? fail('links is required');
  if (!/^https:\/\/\S+$/.test(l.linkedin ?? '')) fail(`links.linkedin must be an https URL (got ${JSON.stringify(l.linkedin)})`);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(l.email ?? '')) fail(`links.email must be an email address (got ${JSON.stringify(l.email)})`);
  if (l.cv !== undefined && !/\.pdf$/i.test(l.cv)) fail(`links.cv must point to a .pdf file (got ${JSON.stringify(l.cv)})`);
  // The certificates page; its button sits under Education.
  if (l.certificates !== undefined && !/^https:\/\/\S+$/.test(l.certificates)) fail(`links.certificates must be an https URL (got ${JSON.stringify(l.certificates)})`);

  const a = p.about ?? fail('about is required');
  str(a.lead, 'about.lead', LIMITS.lead);
  str(a.intro, 'about.intro', LIMITS.intro);
  list(a.processes, 'about.processes', 1, LIMITS.processes).forEach((proc, i) => {
    checkPixel(str(proc.label, `about.processes[${i}].label`, LIMITS.processLabel), `about.processes[${i}].label`);
    str(proc.text, `about.processes[${i}].text`, LIMITS.processText);
  });
  str(a.mission, 'about.mission', LIMITS.mission);
  list(a.studying, 'about.studying', 1, LIMITS.studying).forEach((s, i) => str(s, `about.studying[${i}]`, LIMITS.studyingItem));

  const edu = list(p.education, 'education', 1, LIMITS.education);
  edu.forEach((e, i) => {
    const f = `education[${i}]`;
    str(e.title, `${f}.title`, LIMITS.eduTitle);
    str(e.short, `${f}.short`, LIMITS.eduShort);
    str(e.school, `${f}.school`, LIMITS.eduSchool);
    str(e.status, `${f}.status`, LIMITS.eduStatus);
    date(e.start, `${f}.start`);
    if (e.end !== undefined) {
      date(e.end, `${f}.end`);
      if (e.end.slice(0, 4) < e.start.slice(0, 4)) fail(`${f}.end (${e.end}) is before its start (${e.start})`);
    }
    if (e.current) {
      str(e.now, `${f}.now`, LIMITS.eduNow);
      if (e.goal !== undefined) str(e.goal, `${f}.goal`, LIMITS.eduGoal);
    }
  });
  const current = edu.filter((e) => e.current);
  if (current.length > 1) fail(`only one education entry can be current (got ${current.length})`);
  const stops = edu.length + (current.length ? 1 + (current[0].end ? 1 : 0) : 0);
  if (stops > LIMITS.pathStops) fail(`the education path fits ${LIMITS.pathStops} stops (got ${stops}: one per entry, plus "now" and the expected end)`);

  list(p.certificates ?? [], 'certificates', 0, LIMITS.certificates).forEach((c, i) => {
    str(c.name, `certificates[${i}].name`, LIMITS.certName);
    str(c.issuer, `certificates[${i}].issuer`, LIMITS.certIssuer);
    date(c.date, `certificates[${i}].date`);
  });

  str(p.contact?.text, 'contact.text', LIMITS.contact);

  const s = p.stack ?? fail('stack is required');
  list(s.groups, 'stack.groups', 1, 6);
  // Each area is a block titled in pixels: "> BACKEND", and the queue "> NEXT UP".
  const labels = [...s.groups.map((g, i) => [g.label, `stack.groups[${i}].label`]), [s.nextLabel, 'stack.nextLabel']];
  for (const [value, field] of labels) checkPixel(str(value, field, STACK_LABEL_MAX), field);
  for (const item of [...s.groups.flatMap((g) => g.items ?? []), ...(s.next ?? [])]) {
    checkPixel(item, 'stack item');
    if (item.length > STACK_ITEM_MAX) fail(`stack item too long (${item.length} > ${STACK_ITEM_MAX}): ${item}`);
  }
  return p;
}
