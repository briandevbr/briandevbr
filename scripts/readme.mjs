// The README blocks the workflow owns. Everything visual is an image from the
// output branch; each image's alt is the full text of its <title>.
import { BUTTON_SIZE, buttonWidth } from './pixel/hero.mjs';
import { escapeXml } from './pixel/kit.mjs';

// Navigation: one image per section, 20% wide and written without spaces
// between them, so the row never wraps; each links to an anchor below.
export const NAV = [
  { id: 'about', label: 'ABOUT' },
  { id: 'education', label: 'EDUCATION' },
  { id: 'projects', label: 'PROJECTS' },
  { id: 'stats', label: 'STATS' },
  { id: 'contact', label: 'CONTACT' },
];

const img = (assets, titles, file, width) => `<img src="${assets}/${file}" width="${width}" alt="${escapeXml(titles[file] ?? '')}" />`;
const panel = (assets, titles, file) => `<p align="center">${img(assets, titles, file, '100%')}</p>`;

// A row of link buttons, each its own image inside its own link.
function buttons(assets, titles, list) {
  const width = list.length > 2 ? '31%' : '32%';
  return `<p align="center">${list.map(({ href, file }) => `<a href="${escapeXml(href)}">${img(assets, titles, file, width)}</a>`).join(' ')}</p>`;
}

export function contactButtons(profile, { hasCv = false } = {}) {
  const list = [
    { href: profile.links.linkedin, file: 'button-linkedin.svg' },
    { href: `mailto:${profile.links.email}`, file: 'button-email.svg' },
  ];
  if (hasCv) list.push({ href: profile.links.cv, file: 'button-cv.svg' });
  return list;
}

export function renderProfileBlock(profile, assets, titles, { hasCv = false } = {}) {
  const nav = `<p align="center">${NAV.map(({ id }) => `<a href="#${id}">${img(assets, titles, `nav-${id}.svg`, '20%')}</a>`).join('')}</p>`;
  const parts = [
    nav,
    panel(assets, titles, 'hero.svg'),
    buttons(assets, titles, contactButtons(profile, { hasCv })),
    panel(assets, titles, 'stack.svg'),
    '<a id="about"></a>',
    panel(assets, titles, 'about.svg'),
    '<a id="education"></a>',
    panel(assets, titles, 'education.svg'),
  ];
  // One button under Education leads to the certificates page, drawn at the
  // same scale as the 300-wide buttons at 32%.
  if (profile.links.certificates) {
    const width = `${Math.round((buttonWidth('certificates') / BUTTON_SIZE.width) * 32)}%`;
    parts.push(`<p align="center"><a href="${escapeXml(profile.links.certificates)}">${img(assets, titles, 'button-certificates.svg', width)}</a></p>`);
  }
  if (profile.certificates?.length) parts.push('<a id="certificates"></a>', panel(assets, titles, 'certificates.svg'));
  return parts.join('\n\n');
}

// Live sites as a gallery, two per row: each card at 50% links to its site;
// below them, each card's LIVE SITE and SOURCE at 25%. Like the nav, the
// images are written without spaces between them, so a row never wraps.
export function renderShowcaseSection(projects, assets, titles) {
  const link = (href, file, width, alt) => `<a href="${escapeXml(href)}">${img(assets, { [file]: alt }, file, width)}</a>`;
  const rows = [];
  for (let i = 0; i < projects.length; i += 2) {
    const pair = projects.slice(i, i + 2);
    const cards = pair.map((p) => link(p.site, `showcase-${p.slug}.svg`, '50%', titles[`showcase-${p.slug}.svg`] ?? '')).join('');
    const actions = pair.map((p) => link(p.site, 'button-site.svg', '25%', `Open the ${p.name} live site`)
      + link(p.url, 'button-repo.svg', '25%', `${p.name} source code on GitHub`)).join('');
    rows.push(`<p align="center">${cards}<br>${actions}</p>`);
  }
  return ['<a id="projects"></a>', panel(assets, titles, 'projects.svg'), ...rows].join('\n\n');
}

export function renderFooterBlock(profile, assets, titles, { hasCv = false } = {}) {
  return [
    '<a id="stats"></a>',
    panel(assets, titles, 'stats.svg'),
    panel(assets, titles, 'snake.svg'),
    '<a id="contact"></a>',
    panel(assets, titles, 'contact.svg'),
    buttons(assets, titles, contactButtons(profile, { hasCv })),
  ].join('\n\n');
}

export function replaceBetweenMarkers(readme, name, content) {
  const start = `<!-- ${name}:start -->`;
  const end = `<!-- ${name}:end -->`;
  const from = readme.indexOf(start);
  const to = readme.indexOf(end);
  if (from === -1 || to === -1) throw new Error(`README is missing the ${name} markers`);
  return `${readme.slice(0, from + start.length)}\n${content}\n${readme.slice(to)}`;
}
