import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { MAX_BYTES, main, maxBytes, renderAll } from '../generate-cards.mjs';

const SNAKE = '<svg viewBox="-16 -32 880 192" width="880" height="192" xmlns="http://www.w3.org/2000/svg"><desc>Generated with https://github.com/Platane/snk</desc><style>:root{--cs:#8cffa8}</style><rect width="12" height="12"/></svg>';
const ENV = { GITHUB_USER: 'briandevbr', GITHUB_TOKEN: 't', GITHUB_REPOSITORY: 'briandevbr/briandevbr' };
const PROFILE = JSON.parse(await readFile(new URL('../../profile.json', import.meta.url), 'utf8'));
const USER = {
  publicRepos: { totalCount: 9 },
  repositories: { nodes: [{ languages: { edges: [{ size: 3, node: { name: 'Shell' } }, { size: 1, node: { name: 'CSS' } }] } }] },
  contributionsCollection: { totalCommitContributions: 151, totalPullRequestContributions: 3, totalIssueContributions: 0, contributionCalendar: { totalContributions: 162 } },
};

// Stands in for the GitHub GraphQL API.
globalThis.fetch = async (_url, init) => {
  const { query, variables } = JSON.parse(init.body);
  const data = query.includes('repository(owner')
    ? { repository: { name: variables.name, description: null, url: `https://github.com/${variables.owner}/${variables.name}`, languages: { edges: [{ node: { name: 'HTML' } }] } } }
    : { user: USER };
  return { ok: true, json: async () => ({ data }) };
};

const README = '# x\n<!-- profile:start -->\n<!-- profile:end -->\n<!-- showcase:start -->\n<!-- showcase:end -->\n<!-- footer:start -->\n<!-- footer:end -->\n';

async function fixture() {
  const dir = await mkdtemp(path.join(tmpdir(), 'profile-'));
  await writeFile(path.join(dir, 'profile.json'), JSON.stringify(PROFILE));
  await writeFile(path.join(dir, 'showcase.json'), JSON.stringify([{
    repo: 'OrganizeMe', site: 'https://briandevbr.github.io/OrganizeMe/', preview: 'assets/showcase/organizeme.jpg',
    description: 'Landing page and sign-up flow.', status: 'College group project',
  }]));
  await mkdir(path.join(dir, 'assets/showcase'), { recursive: true });
  await writeFile(path.join(dir, 'assets/showcase/organizeme.jpg'), Buffer.from([0xff, 0xd8]));
  await writeFile(path.join(dir, 'README.md'), README);
  await mkdir(path.join(dir, 'dist'));
  await writeFile(path.join(dir, 'dist/snake-raw.svg'), SNAKE);
  return dir;
}

const EXPECTED = ['about.svg', 'button-certificates.svg', 'button-email.svg', 'button-linkedin.svg', 'button-repo.svg', 'button-site.svg', 'contact.svg', 'education.svg', 'hero.svg',
  'nav-about.svg', 'nav-contact.svg', 'nav-education.svg', 'nav-projects.svg', 'nav-stats.svg', 'projects.svg', 'showcase-briandevbr-OrganizeMe.svg', 'snake.svg', 'stack.svg', 'stats.svg'];

test('main draws every panel into dist and fills the three README blocks', async () => {
  const dir = await fixture();
  await main({ cwd: dir, env: ENV });
  const files = (await readdir(path.join(dir, 'dist'))).sort();
  assert.deepEqual(files, EXPECTED);
  for (const file of files) {
    const svg = await readFile(path.join(dir, 'dist', file), 'utf8');
    for (const pattern of [/role="img"/, /<title>[^<]+<\/title>/, /prefers-reduced-motion/]) assert.match(svg, pattern, file);
    assert.ok(Buffer.byteLength(svg) <= maxBytes(file), file);
  }
  const readme = await readFile(path.join(dir, 'README.md'), 'utf8');
  for (const file of files) assert.ok(readme.includes(`https://raw.githubusercontent.com/briandevbr/briandevbr/output/${file}`), file);
  assert.match(readme, /alt="About me\. /);

  // A second run with the same data leaves the README as it was.
  await writeFile(path.join(dir, 'dist/snake-raw.svg'), SNAKE);
  await main({ cwd: dir, env: ENV });
  assert.equal(await readFile(path.join(dir, 'README.md'), 'utf8'), readme);
});

test('the About numbers come from the API', async () => {
  const dir = await fixture();
  await main({ cwd: dir, env: ENV });
  const about = await readFile(path.join(dir, 'dist/about.svg'), 'utf8');
  assert.match(about, /9 public repos, 162 contributions in 12 months, 1 live site\./);
});

test('the CV button appears once the PDF is in the repository', async () => {
  const dir = await fixture();
  await mkdir(path.join(dir, 'assets'), { recursive: true });
  await writeFile(path.join(dir, PROFILE.links.cv), '%PDF-1.4');
  await main({ cwd: dir, env: ENV });
  assert.ok((await readdir(path.join(dir, 'dist'))).includes('button-cv.svg'));
  assert.ok((await readFile(path.join(dir, 'README.md'), 'utf8')).includes(`<a href="${PROFILE.links.cv}">`));
});

test('a bad profile.json stops the run before any network call', async () => {
  const dir = await fixture();
  await writeFile(path.join(dir, 'profile.json'), JSON.stringify({ ...PROFILE, hero: { ...PROFILE.hero, roles: [] } }));
  let called = false;
  const real = globalThis.fetch;
  globalThis.fetch = async (...args) => { called = true; return real(...args); };
  try {
    await assert.rejects(main({ cwd: dir, env: ENV }), /profile\.json: hero\.roles needs at least 1 item/);
    assert.equal(called, false);
  } finally {
    globalThis.fetch = real;
  }
});

test('a missing preview stops the run and names the file', async () => {
  const dir = await fixture();
  await rm(path.join(dir, 'assets/showcase/organizeme.jpg'));
  await assert.rejects(main({ cwd: dir, env: ENV }), /Missing preview: .*organizeme\.jpg/);
});

test('a missing snake stops the run with a hint', async () => {
  const dir = await fixture();
  await rm(path.join(dir, 'dist/snake-raw.svg'));
  await assert.rejects(main({ cwd: dir, env: ENV }), /Missing dist\/snake-raw\.svg \(run Platane\/snk first\)/);
});

test('an SVG over its size limit is refused with the reason', () => {
  const big = Buffer.alloc(MAX_BYTES.showcase, 1);
  const projects = [{ slug: 'a-b', name: 'b', url: 'u', site: 'https://a.github.io/b/', description: 'd', status: 's', languages: [] }];
  assert.throws(() => renderAll({ profile: PROFILE, projects, previews: [big], user: USER, snake: SNAKE, hasCv: false }), /showcase-a-b\.svg is \d+ bytes; the limit is 400000/);
});
