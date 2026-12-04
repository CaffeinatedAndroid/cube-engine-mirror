const groups = [
  ['Getting started', [
    ['Install_Guide', 'Installation'],
    ['Beginners_Guide', 'Beginner’s guide'],
    ['FAQ', 'Frequently asked questions'],
    ['Performance_Guide', 'Performance'],
  ]],
  ['Gameplay', [
    ['Singleplayer_Guide', 'Single-player'],
    ['Multiplayer_Guide', 'Multiplayer'],
    ['Videos', 'Community videos'],
  ]],
  ['Mapping and scripting', [
    ['Mapping_and_Editing', 'Mapping and editing'],
    ['Cooperative_Editing', 'Cooperative editing'],
    ['Distributing_Maps', 'Distributing maps'],
    ['Scripting_Guide', 'Scripting'],
  ]],
  ['Models and animation', [
    ['MD3_Export_From_Blender_Tutorial', 'Export static MD3 models'],
    ['Blender_Animated_Md3_Export', 'Export animated MD3 models'],
    ['Blender_to_MD5_to_Sauerbraten', 'Export MD5 models'],
    ['Hudguns_with_Hands', 'HUD weapons with hands'],
    ['Mr_Fixit', 'Mr. Fixit'],
    ['Importing_md2_and_md3_files', 'Import MD2 and MD3 models'],
    ['Creating_Ragdolls', 'Creating ragdolls'],
    ['Eisenstern_Modelling', 'Eisenstern modelling'],
  ]],
  ['Modding and wiki', [
    ['Modding_Guide', 'Modding guide'],
    ['Wiki_Guidelines', 'Wiki guidelines'],
  ]],
];

function wikiLinks(route) {
  const item = (label, path) => `<li><a href="${path}"${route === path ? ' aria-current="page"' : ''}>${label}</a></li>`;
  const sections = groups.map(([title, links]) => `<section>
        <h2>${title}</h2>
        <ul>${links.map(([name, label]) => item(label, `/wiki/${name}.html`)).join('')}</ul>
      </section>`);
  return `<nav class="wiki-nav" aria-label="Wiki topics">
      <ul>${item('Wiki home', '/wiki/')}</ul>
      ${sections.join('\n      ')}
    </nav>`;
}

export function addWikiLayout(main, route) {
  const links = wikiLinks(route);
  const contentStart = main.indexOf('>') + 1;
  return `${main.slice(0, contentStart)}
      <div class="wiki-layout">
        <aside class="wiki-sidebar">
          <div class="wiki-sidebar-desktop">
            <p class="wiki-sidebar-title">Wiki topics</p>
            ${links}
          </div>
          <details class="wiki-sidebar-mobile">
            <summary>Wiki topics</summary>
            ${links}
          </details>
        </aside>
        <div class="wiki-page">${main.slice(contentStart, -'</main>'.length)}</div>
      </div>
    </main>`;
}
