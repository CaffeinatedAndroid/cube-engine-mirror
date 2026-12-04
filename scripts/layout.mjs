import { addWikiLayout } from './wiki-layout.mjs';

const home = path => ({ path, label: 'Home', icon: 'cubeicon_home.gif' });
const files = path => ({ path, label: 'Files', icon: 'cubeicon_files.gif' });
const source = path => ({ path, label: 'Source Code', mark: 'legacy-code-mark' });
const docs = path => ({ path, label: 'Docs', icon: 'book.gif' });
const cube = { path: '/cubeengine/cube/', label: 'Cube', mark: 'legacy-cube-mark' };
const cube2 = { path: '/', label: 'Cube 2', mark: 'legacy-cube2-mark' };
const wiki = { path: '/wiki/', label: 'Wiki', icon: 'wiki.gif' };
const faq = { path: '/wiki/FAQ.html', label: 'FAQ', icon: 'questionmark.gif' };

const sauerbratenSite = {
  name: 'Cube 2: Sauerbraten',
  menu: [
    home('/'), cube, files('/files/'), source('/source/'), docs('/docs/'), wiki, faq,
    { path: '/videos/', label: 'Videos', mark: 'legacy-play' },
  ],
  section: route => route === '/README.html' || route.startsWith('/docs/') ? '/docs/' : undefined,
};

const classicSite = {
  name: 'Classic Cube',
  home: '/cubeengine/cube/',
  menu: [
    home('/cubeengine/cube/'),
    { path: '/cubeengine/', label: 'Engine', mark: 'legacy-cube-mark' },
    cube2, files('/cubeengine/cube/files/'), source('/cubeengine/cube/source/'),
    docs('/cubeengine/cube/manual/'),
    { path: '/cubeengine/cube/screenshots/', label: 'Gallery', mark: 'legacy-gallery-mark' },
    wiki,
  ],
  section: route => route.startsWith('/cubeengine/cube/manual/') ? '/cubeengine/cube/manual/' : undefined,
};

const engineSite = {
  name: 'Cube Engine Games',
  home: '/cubeengine/',
  menu: [
    home('/cubeengine/'), cube, cube2, files('/cubeengine/files/'), source('/cubeengine/source/'),
    docs('/cubeengine/docs/'), wiki, faq,
  ],
  section: route => route.startsWith('/wiki/') ? '/wiki/' : undefined,
};

function navigation(route, site) {
  const section = site.menu.some(item => item.path === route) ? route : site.section(route);
  const links = site.menu.map(({ path, label, icon, mark }) => {
    const current = path === section ? ` aria-current="${path === route ? 'page' : 'location'}"` : '';
    const graphic = icon ? `<img src="/assets/${icon}" alt="">`
      : `<span class="${mark}" aria-hidden="true"></span>`;
    return `      <a href="${path}"${current}>${graphic}${label}</a>`;
  });
  return `    <nav class="legacy-nav" aria-label="Main navigation">\n${links.join('\n')}\n    </nav>`;
}

export function renderPage(page, filePath) {
  const route = filePath.replace(/\/index\.html$/, '/');
  const body = page.match(/<body>\s*(<main\b[\s\S]*<\/main>)\s*<\/body>/);
  if (!body) throw new Error(`Expected a page body with one main element in ${filePath}`);

  const isWiki = route.startsWith('/wiki/');
  const site = route.startsWith('/cubeengine/cube/') ? classicSite
    : route.startsWith('/cubeengine/') || isWiki ? engineSite : sauerbratenSite;
  const logo = '<a href="/"><img class="game-logo" src="/assets/cube2logo_wide.png" alt="Cube 2: Sauerbraten" width="856" height="295"></a>';
  const masthead = site.home ? `<a class="engine-wordmark" href="${site.home}">${site.name}</a>`
    : route === '/' ? `<h1>${logo}</h1>` : logo;
  const main = isWiki ? addWikiLayout(body[1], route) : body[1];

  return page.replace(body[0], `<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="masthead${site.home ? ' engine-masthead' : ''}">
    <div class="masthead-lockup">
      ${masthead}
      <img class="mirror-mark" src="/assets/subtitle.png" alt="Un-official Mirror" width="761" height="86">
    </div>
  </header>
  <div class="site-layout">
${navigation(route, site)}
    ${main}
  </div>
  <footer class="site-footer">Unofficial mirror of ${site.name}</footer>
</body>`);
}
