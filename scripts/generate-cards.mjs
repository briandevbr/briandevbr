// Builds the profile: checks profile.json and showcase.json, fetches the live
// numbers from GitHub, draws every pixel-art panel into dist/ (which the
// workflow publishes to the output branch) and refreshes the README blocks.
import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { aboutStats, contributionBreakdown, fetchRepo, fetchUser, topLanguages } from './github.mjs';
import { BUTTONS, renderButton, renderHero, renderNavItem } from './pixel/hero.mjs';
import { renderAbout, renderCertificates, renderContact, renderEducation, renderSectionTitle, renderShowcase, renderStack, renderStats, wrapSnake } from './pixel/sections.mjs';
import { validateProfile } from './profile.mjs';
import { NAV, renderFooterBlock, renderProfileBlock, renderShowcaseSection, replaceBetweenMarkers } from './readme.mjs';

// Phones load every image of the profile: no SVG may grow past this. A
// showcase card carries its 1280×800 screenshot inside, hence its own limit.
export const MAX_BYTES = { default: 120_000, showcase: 400_000, snake: 400_000 };
export const maxBytes = (file) => (file.startsWith('showcase-') ? MAX_BYTES.showcase : file === 'snake.svg' ? MAX_BYTES.snake : MAX_BYTES.default);

export const titleOf = (svg) => svg.match(/<title>([\s\S]*?)<\/title>/)?.[1]
  .replace(/&#(\d+);/g, (_, c) => String.fromCharCode(+c)) ?? '';

// Draws every file from already-fetched data; used by main() and the preview.
export function renderAll({ profile, projects, previews, user, snake, hasCv }) {
  const files = {
    'hero.svg': renderHero(profile),
    'stack.svg': renderStack(profile.stack),
    'about.svg': renderAbout(profile.about, aboutStats(user, projects)),
    'education.svg': renderEducation(profile.education),
    'projects.svg': renderSectionTitle('ON THE AIR', 'LIVE PROJECTS', 'Click a card to open the site; the buttons lead to the site and its source.'),
    'stats.svg': renderStats(topLanguages(user.repositories.nodes), contributionBreakdown(user.contributionsCollection)),
    'snake.svg': wrapSnake(snake),
    'contact.svg': renderContact(profile.contact),
  };
  if (profile.certificates?.length) files['certificates.svg'] = renderCertificates(profile.certificates);
  for (const { id, label } of NAV) files[`nav-${id}.svg`] = renderNavItem(label);
  const wanted = { cv: hasCv, certificates: Boolean(profile.links.certificates) };
  for (const kind of Object.keys(BUTTONS)) if (wanted[kind] ?? true) files[`button-${kind}.svg`] = renderButton(kind);
  projects.forEach((project, i) => { files[`showcase-${project.slug}.svg`] = renderShowcase(project, previews[i]); });
  for (const [name, svg] of Object.entries(files)) {
    const size = Buffer.byteLength(svg);
    if (size > maxBytes(name)) throw new Error(`${name} is ${size} bytes; the limit is ${maxBytes(name)} (a smaller preview image keeps it fast on phones)`);
  }
  return files;
}

export function updateReadme(readme, { profile, projects, files, assetsUrl, hasCv }) {
  const titles = Object.fromEntries(Object.entries(files).map(([name, svg]) => [name, titleOf(svg)]));
  let out = replaceBetweenMarkers(readme, 'profile', renderProfileBlock(profile, assetsUrl, titles, { hasCv }));
  out = replaceBetweenMarkers(out, 'showcase', renderShowcaseSection(projects, assetsUrl, titles));
  return replaceBetweenMarkers(out, 'footer', renderFooterBlock(profile, assetsUrl, titles, { hasCv }));
}

export async function main({ cwd = process.cwd(), env = process.env } = {}) {
  const login = env.GITHUB_USER;
  const token = env.GITHUB_TOKEN;
  if (!login || !token) throw new Error('GITHUB_USER and GITHUB_TOKEN are required');
  const at = (...parts) => path.join(cwd, ...parts);

  // Local inputs first, so a bad file fails before any network call.
  const profile = validateProfile(JSON.parse(await readFile(at('profile.json'), 'utf8')));
  const showcaseList = JSON.parse(await readFile(at('showcase.json'), 'utf8'));
  const snakeRaw = at('dist', 'snake-raw.svg');
  const snake = await readFile(snakeRaw, 'utf8').catch(() => {
    throw new Error('Missing dist/snake-raw.svg (run Platane/snk first)');
  });
  const previews = await Promise.all(showcaseList.map((entry) => readFile(at(entry.preview)).catch(() => {
    throw new Error(`Missing preview: ${entry.preview}`);
  })));
  // The CV button only appears when the PDF is really in the repository.
  const hasCv = Boolean(profile.links.cv) && await access(at(profile.links.cv)).then(() => true, () => false);

  const user = await fetchUser(login, token);
  const projects = [];
  for (const entry of showcaseList) projects.push(await fetchRepo(entry, login, token));

  // Render everything before writing, so a bad input leaves dist/ as it was.
  const files = renderAll({ profile, projects, previews, user, snake, hasCv });
  await mkdir(at('dist'), { recursive: true });
  for (const [name, svg] of Object.entries(files)) await writeFile(at('dist', name), svg);
  await rm(snakeRaw);

  const assetsUrl = `https://raw.githubusercontent.com/${env.GITHUB_REPOSITORY ?? `${login}/${login}`}/output`;
  const readme = await readFile(at('README.md'), 'utf8');
  await writeFile(at('README.md'), updateReadme(readme, { profile, projects, files, assetsUrl, hasCv }));

  console.log(`Profile written for ${login}: ${Object.keys(files).length} SVGs, ${projects.length} live sites`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
