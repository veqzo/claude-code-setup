// Throwaway prototype navigation: search dialog, sidebar with filter and groups, drawer, TOC scroll spy.
const GROUPS = [
  ['Shape', ['grill-with-docs', 'grilling']],
  ['Plan', ['to-spec', 'to-tickets']],
  ['Build', ['implement-spec', 'implement', 'tdd']],
  ['Review and ship', ['review', 'pr', 'ship', 'release', 'retro']],
  ['Toolbox', ['apple-design', 'codebase-design', 'diagnosing-bugs', 'domain-modeling', 'handoff', 'impeccable',
    'improve-codebase-architecture', 'open-source', 'prototype', 'research', 'setup-matt-pocock-skills', 'triage',
    'worktree-setup', 'writing-for-agents']],
];
const GUIDES = ['Workflow', 'Paseo', 'Bash guard', 'Reference'];
const href = (name) => (name === 'implement-spec' ? 'skill.html' : '#');

let n = 0;
const SKILLS = GROUPS.flatMap(([group, names]) => names.map((name) => ({ name, group, num: String(++n).padStart(2, '0') })));
const ITEMS = [
  { name: 'Install', group: 'Start', href: 'index.html#install' },
  ...SKILLS.map((s) => ({ ...s, href: href(s.name) })),
  ...GUIDES.map((g) => ({ name: g, group: 'Guide', href: '#' })),
];

const ICON_CHEV = '<svg class="i chev" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>';

function renderSide(el) {
  const current = el.dataset.current;
  const curGroup = SKILLS.find((s) => s.name === current)?.group;
  el.innerHTML =
    `<label class="filter"><svg class="i" viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></svg>` +
    `<input type="search" placeholder="Filter skills" aria-label="Filter skills"></label>` +
    GROUPS.map(([group, names]) => {
      const open = !curGroup || group === curGroup || group !== 'Toolbox' ? ' open' : '';
      const links = names.map((name) => {
        const s = SKILLS.find((x) => x.name === name);
        const cur = name === current ? ' class="cur" aria-current="page"' : '';
        return `<a${cur} href="${href(name)}" data-name="${name}"><span class="mono">${s.num}</span>${name}</a>`;
      }).join('');
      return `<details${open}><summary>${ICON_CHEV}${group}<span class="mono cnt">${names.length}</span></summary>${links}</details>`;
    }).join('') +
    `<details open><summary>${ICON_CHEV}Guides<span class="mono cnt">${GUIDES.length}</span></summary>` +
    GUIDES.map((g) => `<a href="#" data-name="${g.toLowerCase()}">${g}</a>`).join('') + '</details>';

  const input = el.querySelector('input');
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    el.querySelectorAll('details').forEach((d) => {
      let hits = 0;
      d.querySelectorAll('a').forEach((a) => {
        const show = !q || a.dataset.name.includes(q);
        a.hidden = !show;
        hits += show ? 1 : 0;
      });
      d.hidden = hits === 0;
      if (q) d.open = true;
    });
  });
}
document.querySelectorAll('[data-side]').forEach(renderSide);

/* Search dialog */
const dlg = document.createElement('dialog');
dlg.className = 'cmd';
dlg.innerHTML =
  '<div class="cmd-in"><svg class="i" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
  '<input type="search" placeholder="Search skills, guides and install" aria-label="Search the docs"><kbd>Esc</kbd></div>' +
  '<ul class="cmd-list" role="listbox"></ul><div class="cmd-foot mono"><span>↑ ↓ move</span><span>Enter open</span></div>';
document.body.append(dlg);
const qIn = dlg.querySelector('input');
const list = dlg.querySelector('ul');
let sel = 0;
let shown = [];
function draw() {
  const q = qIn.value.trim().toLowerCase();
  shown = ITEMS.filter((i) => !q || i.name.toLowerCase().includes(q) || i.group.toLowerCase().includes(q)).slice(0, 9);
  sel = Math.min(sel, Math.max(shown.length - 1, 0));
  list.innerHTML = shown.length
    ? shown.map((i, k) => `<li role="option" aria-selected="${k === sel}"><a href="${i.href}"><span class="mono">${i.num ?? '··'}</span><b>${i.name}</b><span class="g">${i.group}</span></a></li>`).join('')
    : '<li class="none">No page matches. Try a skill name such as <code>tdd</code>.</li>';
}
function openSearch() { qIn.value = ''; sel = 0; draw(); dlg.showModal(); qIn.focus(); }
qIn.addEventListener('input', () => { sel = 0; draw(); });
qIn.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, shown.length - 1); draw(); e.preventDefault(); }
  if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); draw(); e.preventDefault(); }
  if (e.key === 'Enter' && shown[sel]) { location.href = shown[sel].href; dlg.close(); }
});
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
document.querySelectorAll('.search').forEach((b) => b.addEventListener('click', openSearch));
addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
  if (e.key === '/' && document.activeElement === document.body) { e.preventDefault(); openSearch(); }
});

/* Phone drawer */
const drawer = document.querySelector('.drawer');
document.querySelectorAll('.menu').forEach((b) => b.addEventListener('click', () => drawer?.showModal()));
drawer?.addEventListener('click', (e) => { if (e.target === drawer || e.target.closest('.drawer-close')) drawer.close(); });

/* Copy buttons */
document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  await navigator.clipboard?.writeText(b.dataset.copy).catch(() => {});
  b.textContent = 'Copied';
  setTimeout(() => { b.textContent = 'Copy'; }, 1600);
}));

/* TOC scroll spy and jump bar */
function spy(linksSel) {
  const links = [...document.querySelectorAll(linksSel)];
  if (!links.length) return;
  const targets = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const mark = links[0].parentElement.querySelector('.mark');
  const update = () => {
    let k = 0;
    targets.forEach((t, i) => { if (t.getBoundingClientRect().top < 160) k = i; });
    links.forEach((a, i) => a.classList.toggle('on', i === k));
    if (mark) { mark.style.transform = `translateY(${links[k].offsetTop}px)`; mark.style.height = `${links[k].offsetHeight}px`; }
  };
  addEventListener('scroll', update, { passive: true });
  update();
}
spy('.toc a');
spy('.jump a');

/* Review hooks for screenshots: index.html?open=search or ?open=menu, ?q=to */
const params = new URLSearchParams(location.search);
if (params.get('open') === 'search') { openSearch(); qIn.value = params.get('q') ?? ''; draw(); }
if (params.get('open') === 'menu') drawer?.showModal();
