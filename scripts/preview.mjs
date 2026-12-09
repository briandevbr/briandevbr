// Builds _preview/: the whole profile in every theme, drawn by the real
// generator from sample data (no token, no network), inside a page that
// imitates a GitHub profile in light and dark, at desktop and phone widths.
//
//   node scripts/preview.mjs        then open _preview/index.html
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderAll, updateReadme } from './generate-cards.mjs';
import { THEME, THEMES, useTheme } from './pixel/kit.mjs';
import { AVATAR, spriteSvg } from './pixel/sprite.mjs';
import { validateProfile } from './profile.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '_preview');
const at = (...p) => path.join(ROOT, ...p);

// Sample numbers standing in for the GitHub API.
export const SAMPLE_USER = {
  publicRepos: { totalCount: 12 },
  repositories: { nodes: [
    { languages: { edges: [{ size: 52000, node: { name: 'JavaScript' } }, { size: 21000, node: { name: 'CSS' } }, { size: 16000, node: { name: 'HTML' } }] } },
    { languages: { edges: [{ size: 30000, node: { name: 'Shell' } }, { size: 9000, node: { name: 'PowerShell' } }] } },
    { languages: { edges: [{ size: 12000, node: { name: 'TypeScript' } }, { size: 4000, node: { name: 'HTML' } }] } },
  ] },
  contributionsCollection: {
    totalCommitContributions: 318, totalPullRequestContributions: 14, totalIssueContributions: 6,
    contributionCalendar: { totalContributions: 352 },
  },
};
export const SAMPLE_LANGS = { OrganizeMe: ['HTML', 'CSS', 'JavaScript'], fatosOnline: ['HTML', 'CSS', 'JavaScript'], 'editorial-da-mentira': ['JavaScript', 'HTML', 'CSS'], Ecotech: ['JavaScript', 'CSS', 'HTML'] };

// A stand-in for the Platane/snk output: a contribution grid in the theme's
// levels and a snake gliding over it (the real one comes from the workflow).
export function sampleSnake(theme) {
  const { levels, snake } = theme.snake;
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const cells = [];
  for (let x = 0; x < 53; x++) {
    for (let y = 0; y < 7; y++) {
      const r = rnd();
      const level = r < 0.42 ? 0 : r < 0.66 ? 1 : r < 0.83 ? 2 : r < 0.94 ? 3 : 4;
      cells.push(`<rect x="${x * 16 + 2}" y="${y * 16 + 2}" width="12" height="12" rx="2" fill="${levels[level]}"/>`);
    }
  }
  const body = [0, 1, 2, 3].map((i) => `<rect x="${-i * 16 + 2}" y="${3 * 16 + 2}" width="12" height="12" rx="3" fill="${snake}" opacity="${1 - i * 0.18}"/>`).join('');
  return `<svg viewBox="-16 -32 880 192" width="880" height="192" xmlns="http://www.w3.org/2000/svg"><desc>Sample snake for the preview</desc><style>@keyframes go{from{transform:translateX(-80px)}to{transform:translateX(900px)}}</style>${cells.join('')}<g style="animation:go 14s linear infinite">${body}</g></svg>`;
}

const README_TEMPLATE = '<!-- profile:start -->\n<!-- profile:end -->\n\n<!-- showcase:start -->\n<!-- showcase:end -->\n\n<!-- footer:start -->\n<!-- footer:end -->\n';

function githubPage(theme, readmeHtml) {
  const avatar = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60" shape-rendering="crispEdges">${spriteSvg(AVATAR.portrait.rows, AVATAR.palette)}</svg>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>briandevbr · ${THEMES[theme].label}</title>
<style>
:root{--bg:#ffffff;--fg:#1f2328;--muted:#59636e;--border:#d1d9e0;--header:#f6f8fa;--avatarbg:#ddf4ff}
:root[data-mode=dark]{--bg:#0d1117;--fg:#f0f6fc;--muted:#9198a1;--border:#3d444d;--header:#010409;--avatarbg:#1f2a3a}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--fg);font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans",Helvetica,Arial,sans-serif}
header{height:64px;background:var(--header);border-bottom:1px solid var(--border);display:flex;align-items:center;padding:0 32px;gap:12px;font-weight:600}
header .logo{width:32px;height:32px;border-radius:50%;background:var(--fg)}
.container{max-width:1280px;margin:0 auto;padding:24px 32px;display:flex;gap:24px}
aside{width:296px;flex:none}aside .pic{width:296px;height:296px;border-radius:50%;border:1px solid var(--border);background:var(--avatarbg);overflow:hidden;display:grid;place-items:center}
aside .pic svg{width:86%;margin-top:14%}aside h1{margin:16px 0 0;font-size:24px;line-height:1.25}aside .login{color:var(--muted);font-size:20px;font-weight:300}
main{flex:1;min-width:0}.tabs{border-bottom:1px solid var(--border);padding:8px 0;margin-bottom:16px;display:flex;gap:16px;color:var(--muted)}.tabs b{color:var(--fg);border-bottom:2px solid #fd8c73;padding-bottom:8px}
.Box{border:1px solid var(--border);border-radius:6px}.Box-title{padding:16px 24px 0;font-size:12px;color:var(--muted)}
.markdown-body{padding:24px;font-size:16px;line-height:1.5;word-wrap:break-word}
.markdown-body p{margin:0 0 16px}.markdown-body img{max-width:100%;box-sizing:content-box;vertical-align:middle}
@media (max-width:767px){header{padding:0 16px}.container{flex-direction:column;padding:16px}aside{width:auto;display:flex;gap:16px;align-items:center}aside .pic{width:72px;height:72px}aside h1{margin:0;font-size:20px}aside .login{font-size:16px}.markdown-body{padding:16px}}
</style></head><body>
<header><span class="logo"></span>briandevbr</header>
<div class="container"><aside><div class="pic">${avatar}</div><div><h1>David Brian</h1><div class="login">briandevbr</div></div></aside>
<main><div class="tabs"><b>Overview</b><span>Repositories</span><span>Projects</span><span>Packages</span><span>Stars</span></div>
<div class="Box"><div class="Box-title">briandevbr / README.md</div><article class="markdown-body">
${readmeHtml}
</article></div></main></div>
<script>const m=new URLSearchParams(location.search).get('mode');if(m)document.documentElement.dataset.mode=m;</script>
</body></html>`;
}

function indexPage(themes) {
  const btn = (group, value, label, on) => `<button data-${group}="${value}"${on ? ' class="on"' : ''}>${label}</button>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Profile preview</title>
<style>
body{margin:0;background:#1b1d23;color:#e8e8ee;font:14px/1.4 system-ui,sans-serif}
.bar{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;gap:18px;align-items:center;padding:12px 18px;background:#121318;border-bottom:1px solid #2c2f39}
.group{display:flex;gap:6px;align-items:center}.group span{color:#9aa0b0;margin-right:4px}
button{font:inherit;color:inherit;background:#262935;border:1px solid #3a3e4d;border-radius:6px;padding:6px 10px;cursor:pointer}button.on{background:#e8e8ee;color:#121318;border-color:#e8e8ee}
.stage{display:flex;justify-content:center;padding:18px}iframe{border:1px solid #2c2f39;background:#fff;height:calc(100vh - 110px);transition:width .2s}
</style></head><body>
<div class="bar">
<div class="group"><span>Palette</span>${themes.map((t, i) => btn('theme', t, THEMES[t].label, t === THEME || (!themes.includes(THEME) && i === 0))).join('')}</div>
<div class="group"><span>GitHub theme</span>${btn('mode', 'dark', 'Dark', true)}${btn('mode', 'light', 'Light', false)}</div>
<div class="group"><span>Width</span>${btn('width', '1280', 'Desktop 1280', true)}${btn('width', '390', 'Phone 390', false)}</div>
</div>
<div class="stage"><iframe id="f" title="Profile preview"></iframe></div>
<script>
const s={theme:${JSON.stringify(themes.includes(THEME) ? THEME : themes[0])},mode:'dark',width:'1280'};
const f=document.getElementById('f');
function go(){f.style.width=s.width+'px';f.src='profile-'+s.theme+'.html?mode='+s.mode;}
document.querySelectorAll('button').forEach(b=>b.onclick=()=>{const k=Object.keys(b.dataset)[0];s[k]=b.dataset[k];document.querySelectorAll('[data-'+k+']').forEach(x=>x.classList.toggle('on',x===b));go();});
go();
</script></body></html>`;
}

export async function buildPreview({ themes = Object.keys(THEMES), out = OUT } = {}) {
  const profile = validateProfile(JSON.parse(await readFile(at('profile.json'), 'utf8')));
  const showcase = JSON.parse(await readFile(at('showcase.json'), 'utf8'));
  const previews = await Promise.all(showcase.map((e) => readFile(at(e.preview))));
  const projects = showcase.map((e) => {
    const [owner, name] = e.repo.includes('/') ? e.repo.split('/') : ['briandevbr', e.repo];
    return { slug: `${owner}-${name}`, name, url: `https://github.com/${owner}/${name}`, description: e.description, status: e.status, site: e.site, languages: SAMPLE_LANGS[name] ?? ['HTML'] };
  });
  // Only what this script writes goes away; screenshots kept next to it stay.
  await Promise.all([...themes.map((t) => rm(path.join(out, t), { recursive: true, force: true }))]);
  for (const theme of themes) {
    useTheme(theme);
    const files = renderAll({ profile, projects, previews, user: SAMPLE_USER, snake: sampleSnake(THEMES[theme]), hasCv: false });
    await mkdir(path.join(out, theme), { recursive: true });
    for (const [name, svg] of Object.entries(files)) await writeFile(path.join(out, theme, name), svg);
    const readme = updateReadme(README_TEMPLATE, { profile, projects, files, assetsUrl: theme, hasCv: false }).replace(/<!--[\s\S]*?-->\n?/g, '');
    await writeFile(path.join(out, `profile-${theme}.html`), githubPage(theme, readme));
  }
  useTheme(THEME);
  await writeFile(path.join(out, 'index.html'), indexPage(themes));
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  buildPreview().then((out) => console.log(`Preview written to ${path.relative(process.cwd(), out) || '.'}/index.html`));
}
