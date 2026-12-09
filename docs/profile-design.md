# Perfil briandevbr — design pixel art

> Substitui o design do terminal CRT verde. Descreve como o perfil é montado e
> serve de manual para editar conteúdo, cores e animações.

## 1. Objetivo

Um perfil profissional com tema de **pixel art**: quem abre vê um dev full-stack
caprichoso, não um perfil infantil ou poluído. Tudo o que é visual é imagem no
mesmo estilo (nada de Markdown solto quebrando o visual), e cada imagem traz o
texto completo no `alt` e no `aria-label`.

Critérios:

- Legível no celular: nenhum texto importante abaixo de ~10 px com o painel
  mostrado a 390 px de largura.
- Bonito nos dois temas do GitHub: cada painel tem fundo e moldura próprios,
  como uma janela de jogo.
- Nenhum serviço de terceiro desenha imagem; tudo sai do workflow deste repo.
- Todo commit, inclusive os automáticos, é de `briandevbr`.
- Só números reais (API do GitHub). Certificados só quando existirem.

## 2. Estrutura do README

O README tem três blocos gerados, entre marcadores. O resto do arquivo é livre.

```text
<!-- profile:start -->
  [ nav: ABOUT | EDUCATION | PROJECTS | STATS | CONTACT ]   5 imagens, 20% cada, cada uma com link
  [ hero ]            rótulo, "Hi, I'm Brian", cargo digitado, frase, avatar com órbita de símbolos
  [ LINKEDIN ] [ EMAIL ] [ DOWNLOAD CV ]                    botões; o de CV só com o PDF no repo
  [ stack ]           4 blocos de terminal: BACKEND, WEB, TOOLING, NEXT UP
  #about      [ about ]       texto, cena do setup, 3 números reais, processos, missão, estudando
  #education  [ education ]   caminho de fases com a Sarah + cards
              [ 🏆 CERTIFICATES & EVENTS ↗ ]  um botão para a página de certificados (links.certificates)
  #certificates [ certificates ]  só se profile.json tiver certificados
<!-- profile:end -->
<!-- showcase:start -->
  #projects   [ LIVE PROJECTS ] + galeria, 2 sites por linha, cada um com [ LIVE SITE ↗ ] [ SOURCE ↗ ]
<!-- showcase:end -->
<!-- footer:start -->
  #stats      [ stats ]       linguagens + rosca de contribuições
              [ snake ]       cobrinha do Platane/snk aninhada na moldura
  #contact    [ contact ]     + botões LINKEDIN / EMAIL
<!-- footer:end -->
```

Regras do README:

- A nav é escrita **sem espaço** entre os links e cada item tem `width="20%"`:
  a linha nunca quebra no celular. Cada item leva a uma âncora `<a id="…">`
  que existe mais abaixo (o GitHub prefixa `user-content-`; o link `#about`
  funciona assim mesmo).
- Botões: 32% de largura (31% com três), cada um sua própria imagem dentro do
  seu próprio link. Nada parece botão sem ser.
- Live Projects é uma galeria: dois cards por linha a 50% e, embaixo, o
  LIVE SITE e o SOURCE de cada um a 25% (210×72, rótulo + seta), tudo sem
  espaço entre as imagens, como a nav. O card (420 de largura) é uma janela
  de terminal: barra com `> NOME` e três quadradinhos, print do site ao vivo
  (1280×800, 16:10, JPEG embutido), linguagens e status; a descrição fica no
  `<title>`/`alt`.
- O botão de certificados fica logo abaixo da Educação, a 63% (mesma escala
  dos botões de 300 a 32%). Nada dos certificados entra no perfil: ficam na
  página `docs/certificados/` (seção 12).
- Painéis: `width="100%"`. Todos têm a mesma largura (840), a mesma moldura e o
  mesmo espaçamento interno (`PAD = 44`); só o card de projeto tem a metade.
- `alt` de cada imagem = o `<title>` do SVG, extraído pelo gerador.

## 3. Arquivos

| Arquivo | Papel |
|---|---|
| `profile.json` | Todo o conteúdo: hero, links, about, education, certificates, contact, stack |
| `showcase.json` | Sites no ar (repo, site, print, descrição, status) — inalterado |
| `certificates.json` | Dados da página de certificados (seção 12) |
| `assets/avatar.json` | Avatar como dados: paleta, retrato 60×60, quadro de piscar |
| `assets/sarah.json` | A Sarah (cachorra do Brian) como dados: paleta própria, 38×29, 3 quadros |
| `scripts/pixel/kit.mjs` | **Cores (uma linha)**, temas, fonte pixel 5×7, texto, moldura, `svgDoc` |
| `scripts/pixel/sprite.mjs` | Lê o avatar e a Sarah e desenha sprites: `<rect>` mesclados ou um quadrado 1×1 por pixel (retrato do hero) |
| `scripts/pixel/hero.mjs` | Hero, itens da nav, botões |
| `scripts/pixel/scenes.mjs` | Cena do setup (About) e caminho de fases (Education) |
| `scripts/pixel/sections.mjs` | Stack, About, Education, Certificates, projetos, Stats, Snake, Contact |
| `scripts/pixel/icons.mjs` | Logos da stack (veio de `crt/icons.mjs`) |
| `scripts/profile.mjs` | Valida `profile.json` com limites e mensagens claras |
| `scripts/github.mjs` | API do GitHub (GraphQL) + `aboutStats` |
| `scripts/readme.mjs` | Os três blocos do README |
| `scripts/generate-cards.mjs` | Orquestra: valida, busca, desenha em `dist/`, atualiza o README |
| `scripts/certificates-page.mjs` | Gera `docs/certificados/index.html` e `tokens.css` a partir de `certificates.json` e do kit |
| `scripts/preview.mjs` | Prévia local sem token: `node scripts/preview.mjs` → `_preview/index.html` |

## 4. Cores

Uma linha decide a paleta, em `scripts/pixel/kit.mjs`:

```js
export const THEME = 'amber';
```

Temas: `sakura` (marinho + rosa), `electric` (marinho + azul elétrico),
`amber` (escuro + âmbar), `terminal` (o verde de antes). Todos preenchem os
mesmos papéis: `bg`, `bg2`, `bg3`, `line`, `frame`, `frameHi`, `text`, `muted`,
`accent`, `accentHi`, `accentLo` e `snake` (5 níveis + cor da cobra). Os
objetos das cenas (madeira, caneca, planta…) têm cores fixas em `PROPS`.

Ao trocar o tema, a cobrinha precisa das mesmas cores no workflow (ela é
desenhada pelo Platane/snk antes do gerador). O teste `workflow.test.mjs` falha
e mostra a linha exata para colar em `.github/workflows/snake.yml`, ou:

```bash
node -e "import('./scripts/pixel/kit.mjs').then((k) => console.log(k.snkColorParams()))"
```

O teste de contraste (`kit.test.mjs`) exige texto ≥ 7:1, `muted` e `accent`
≥ 4.5:1 sobre o fundo do painel em todos os temas.

## 5. Legibilidade

- Painel: `viewBox` 840 de largura mostrado a 100%. No celular de 390 px a
  escala é ~0,46.
- Texto de leitura: fonte do sistema, **22 px** (≈ 10,2 px a 390). Nada
  importante menor que isso.
- Títulos e rótulos: fonte pixel 5×7 desenhada em `<rect>` (sem fonte
  externa). Rótulos usam `p = 2.5` (17,5 px de altura); só detalhes
  decorativos (`TOTAL`, `NEXT`) usam `p = 2`.
- Texto quebra pela largura medida (tabela de larguras da Arial + 7% de folga).
  Endereços longos quebram depois de `/`; rótulos estreitos ganham `…`.
- Campos em fonte pixel só aceitam os caracteres que a fonte tem; o validador
  diz qual caractere falta.

## 6. Animação

- Só CSS dentro do SVG; só `transform` e `opacity` (nada de `filter` em loop).
  O teste `sections.test.mjs` confere cada `@keyframes`.
- `shape-rendering="crispEdges"` em tudo: sem borrão nem tremido.
- Curvas suaves (`ease-in-out` / `cubic-bezier`).
- Entradas (deslizar + aparecer) tocam **uma vez**, em sequência, com
  `fill-mode: both`: o estado final é o estado de repouso.
- `prefers-reduced-motion: reduce` → `animation: none` em tudo: o painel
  aparece pronto e parado (o primeiro cargo inteiro, o caminho no "now", a
  barra de XP cheia).
- Hero: avatar flutua; pisca rápido a cada ~4,6 s; cargo digita, pausa,
  apaga, digita o próximo (cursor piscando suave); 10 símbolos de código
  (`</>`, `JS`, `{}`, `HTML`, `=>`, `CSS`, `[]`, `GIT`, banco, `PY`) dão uma
  volta em 36 s atrás do avatar, cada um girando ao contrário pra ficar em pé,
  e somem ao passar atrás do busto; brilhos de pixel aparecem e somem.
- Stack: os blocos entram em cascata (tudo no lugar em 0,84 s); depois só o
  cursor de cada título pisca (1,6 s). Nada desliza.
- Stats: números e textos parados desde o primeiro quadro; as barras de
  linguagem acendem bloco a bloco, a rosca enche em 16 passos no sentido
  horário e um cursor pisca depois de LANGUAGES e CONTRIBUTIONS.
- About: monitor com código digitando e rolando, vapor do café, luzes do PC,
  planta balançando de leve.
- Education: a Sarah anda de marco em marco, cada marco acende na
  chegada, a barra de XP enche até a fase atual (ADS).

Para conferir o estado final no Chromium: `emulateMedia({ reducedMotion })`
**não** chega dentro de um SVG em `<img>`; use a flag de lançamento
`--force-prefers-reduced-motion`.

## 7. Avatar

`assets/avatar.json` guarda a paleta (17 cores, chave de 1 caractere) e as
linhas de cada sprite (`.` = transparente):

- `portrait` 60×60: o retrato do hero (cabelo cacheado, contorno limpo, fundo
  transparente), simétrico em torno da coluna 30 (olhos, boca e cabelo
  espelhados; o teste confere pixel a pixel).
- `blink` 23×7 em (19, 29): só os olhos fechados, sobreposto ao retrato.

O desenho junta vizinhos da mesma cor em retângulos (`mergeRects`), o que deixa
o retrato leve. Para editar, troque caracteres nas linhas; os testes conferem
grade, paleta (16–24 cores, todas usadas) e o tamanho dos quadros.

`assets/sarah.json` é a Sarah, a cachorra do Brian (husky mestiça cinza e
branca, orelhas em pé, rabo enrolado, língua de fora), desenhada a partir de
fotos: paleta própria (12 cores) e três quadros 38×29 virados pra direita,
`idle`, `stepL` e `stepR` (trote: as patas em diagonal sobem juntas; só as
pernas mudam entre quadros).

## 8. Conteúdo (`profile.json`)

| Campo | Limite | Observação |
|---|---|---|
| `hero.label` | 26 | fonte pixel |
| `hero.greeting` | 13 | fonte pixel com minúsculas (mantém maiúsculas/minúsculas); `**palavra**` sai na cor de destaque |
| `hero.roles` | 1–6 itens, 22 cada | fonte pixel; digitados em ciclo |
| `hero.tagline` | 110 | |
| `links.linkedin` / `links.email` | https / e-mail | |
| `links.cv` | `.pdf` | o botão só aparece se o arquivo existir no repo |
| `about.lead` / `about.intro` | 160 / 300 | `**negrito**` permitido |
| `about.processes` | 1–3; rótulo 12, texto 280 | |
| `about.mission` | 200 | card "Current mission" |
| `about.studying` | 1–4 itens, 90 cada | card "Now studying" |
| `education` | 1–4 entradas | `start`/`end` como `YYYY` ou `YYYY-MM`; uma só `current` |
| `education[].current` | | pede `now` (12) e aceita `goal` (14) e `endEstimated` |
| caminho de fases | até 5 marcos | um por entrada + "now" + fim previsto |
| `certificates` | 0–6; nome 60, emissor 30, `date` | seção só aparece com pelo menos um |
| `contact.text` | 90 | |
| `links.certificates` | https | opcional; com ele, o botão de certificados aparece sob a Educação |
| `stack.groups[].label` / `stack.nextLabel` | 18 | fonte pixel; título de cada bloco (`> BACKEND`) |
| itens da `stack` | 24 | o logo vem do nome base ("CSS moderno" → CSS) |

Erro de validação para a execução antes de qualquer chamada à API, com campo,
limite e valor: `profile.json: hero.greeting is too long (17 > 13 characters): …`.

Números do About (todos da API): repositórios públicos, contribuições nos
últimos 12 meses e sites no ar (`showcase.json`).

## 9. Workflow

`.github/workflows/snake.yml`, a cada 12 h, no push para `main` e manual:

1. `node --test scripts/test/*.test.mjs`
2. `mkdir -p dist` (antes do container do snk, que roda como root)
3. Platane/snk → `dist/snake-raw.svg` nas cores do tema
4. `node scripts/generate-cards.mjs` → painéis em `dist/` + README
5. Validação de XML de todos os SVGs
6. Publica `dist/` na branch `output` (autor e committer `briandevbr`)
7. Commita o README como `briandevbr` se algum bloco mudou

Limites de tamanho por SVG (o celular carrega todos): 120 KB por painel,
400 KB por card de projeto (o print 1280×800 vai embutido), 400 KB para a cobrinha.

## 10. Testes

`node --test scripts/test/*.test.mjs` (só Node, sem dependências):

- `avatar` — grade 60×60, paleta 16–24 cores, quadro de piscar, quadros da Sarah, cobertura exata dos retângulos, simetria
- `kit` — temas completos, contraste, glifos (Ó, Õ e Ç em altura cheia), quebra de linha, legibilidade a 390, `svgDoc`
- `profile` — limites e mensagens de erro do `profile.json`
- `sections` — largura/moldura, `role="img"` + `<title>`, só transform/opacity, hero e órbita, stack em blocos (≤ 1 s), About com o texto inteiro, caminho, projetos, stats (números parados), cobrinha
- `readme` — nav sem espaço, âncoras, botões, CV condicional, certificados, botão sob a Educação, marcadores
- `certificates-page` — página em dia com o gerador, rótulos honestos, imagens locais com alt e sem metadados, cores do kit
- `generate` — arquivos gerados, README idempotente, números da API, erros claros, limite de tamanho
- `github` — idiomas, contribuições, `aboutStats`, consulta de repositórios públicos
- `workflow` — cores da cobrinha = tema ativo, ordem dos passos, commits como `briandevbr`
- `preview` — prévia sem token, imagens existem, tema restaurado

## 11. Prévia local

```bash
node scripts/preview.mjs
```

Gera `_preview/` (ignorada pelo git) com o perfil inteiro em cada paleta,
desenhado pelo gerador real com dados de exemplo, numa página que imita o
GitHub: botões de paleta, tema claro/escuro e larguras 1280/390.

## 12. Página de certificados

Fora do perfil, em `docs/certificados/` (GitHub Pages a partir de `main` /
`docs`): **https://briandevbr.github.io/briandevbr/certificados/**.

- `certificates.json` → `node scripts/certificates-page.mjs` → `index.html` e
  `tokens.css` (cores, moldura, botões e fonte pixel vindos do kit; nunca
  editar à mão). `style.css` e `script.js` são escritos à mão, HTML/CSS/JS
  sem dependências; `docs/.nojekyll` desliga o Jekyll.
- Ordem: topo (Brian, Certificados e eventos, voltar ao GitHub) →
  certificados e declarações (Ideathon, Extensão, Ôxe Maker) → apresentações
  na faculdade (EcoTech primeiro) → rodapé com GitHub e LinkedIn.
- Rótulos honestos, derivados do `type`: `certificado` → "Certificado de
  reconhecimento · 1º lugar"; `declaracao` → "Declaração de participação".
  Declaração nunca é chamada de certificado (o teste confere).
- Imagens em `img/`: WebP ≤ 1600 px e ≤ 300 KB, miniatura `-thumb` de 720 px,
  sem EXIF/GPS, nomes sem espaço, `loading="lazy"` e `alt` descritivo. Listas
  manuscritas de alunos desfocadas por inteiro; rosto de aluno, desfocado.
- Lightbox em `<dialog>`: Enter abre, setas navegam no mesmo card, Tab fica
  dentro, Esc fecha e o foco volta à miniatura.
