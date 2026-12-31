// 作品の選択。いまの作品は URL の # に入れる（共有・ブラウザの「戻る」に対応）
interface Track {
  id: string;
  name: string;
  label: string;
  cover: { src: string | null; text: string; color: string; ink: string };
  play: string | null;
  hint: 'start' | 'site' | 'github' | 'none';
  github: string | null;
}

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const tracks: Track[] = JSON.parse($('#player-data').textContent!);
const root = document.documentElement;
const player = $('.player');
const seek = $<HTMLInputElement>('[data-seek]');
const play = $<HTMLAnchorElement>('[data-play]');
const github = $<HTMLAnchorElement>('[data-github]');
const cursor = $('.cursor');
const list = $('.tracks');
const steps = [...document.querySelectorAll<HTMLButtonElement>('[data-step]')];
const small = matchMedia('(max-width: 800px)');

let current = tracks[0];
let filter = 'all';
const link = (id: string) => $<HTMLAnchorElement>(`.track[data-select="${CSS.escape(id)}"]`);
/** 絞り込み中に選べる作品。先頭は常にプロフィール */
const visible = () => tracks.filter((t, i) => i === 0 || filter === 'all' || t.label === filter);
const fromHash = () => {
  let id = location.hash.slice(1);
  try { id = decodeURIComponent(id); } catch { /* そのまま使う */ }
  return tracks.find((t) => t.id === id);
};

/** 名前が1行に収まるまで文字を小さくする。それでも長ければ2行にする */
function fitName(a: HTMLElement) {
  const name = a.querySelector<HTMLElement>('.name')!;
  name.style.fontSize = '';
  name.classList.remove('wrap');
  let size = parseFloat(getComputedStyle(name).fontSize);
  while (name.scrollWidth > name.clientWidth && size > 17) name.style.fontSize = `${--size}px`;
  name.classList.toggle('wrap', name.scrollWidth > name.clientWidth);
}

function placeCursor() {
  const row = link(current.id).parentElement!;
  cursor.style.transform = `translateY(${row.offsetTop}px)`;
  cursor.style.height = `${row.offsetHeight}px`;
}

function renderBar() {
  const v = visible();
  const i = v.indexOf(current);
  seek.max = String(v.length - 1);
  seek.value = String(i);
  seek.setAttribute('aria-valuetext', current.name);
  seek.style.setProperty('--p', String(v.length > 1 ? i / (v.length - 1) : 0));
  $('[data-pos]').textContent = String(i);
  $('[data-count]').textContent = String(v.length - 1);
  steps[0].disabled = i <= 0;
  steps[1].disabled = i >= v.length - 1;

  player.dataset.hint = current.hint;
  const href = current.hint === 'start' ? v[1] && `#${v[1].id}` : current.play;
  if (href) play.href = href;
  else play.removeAttribute('href');
  play.setAttribute('aria-disabled', String(!href));
  github.hidden = !current.github;
  if (current.github) github.href = current.github;

  $('[data-now-name]').textContent = current.name;
  $<HTMLAnchorElement>('[data-now]').href = `#${current.id}`;
  const cover = player.querySelector<HTMLElement>('.cover')!;
  if (current.cover.src) {
    const img = cover.querySelector('img') ?? new Image(56, 56);
    img.alt = '';
    img.src = current.cover.src;
    cover.replaceChildren(img);
  } else cover.textContent = current.cover.text;
  cover.style.background = current.cover.color;
  cover.style.color = current.cover.ink;
}

function show(t: Track) {
  const old = link(current.id);
  old.removeAttribute('aria-current');
  const oldName = old.querySelector<HTMLElement>('.name')!;
  oldName.style.fontSize = '';
  oldName.classList.remove('wrap');
  document.querySelector('.panel[data-active]')?.removeAttribute('data-active');
  current = t;

  const panel = document.getElementById(t.id)!;
  panel.setAttribute('data-active', '');
  panel.scrollTop = 0;
  document.body.style.cssText = panel.style.cssText;
  const a = link(t.id);
  a.setAttribute('aria-current', 'true');
  fitName(a);
  placeCursor();
  if (!small.matches) a.scrollIntoView({ block: 'nearest' });
  renderBar();
}

/** URL に合わせて表示する。スマホでは # があれば再生画面、なければ一覧 */
function sync() {
  const t = fromHash();
  const wasOpen = root.dataset.view === 'panel';
  root.dataset.view = t ? 'panel' : 'list';
  if (t && filter !== 'all' && !visible().includes(t)) setFilter('all');
  if (t) show(t);
  else if (!small.matches) show(tracks[0]);
  else show(current);
  if (small.matches && t && !wasOpen) scrollTo(0, 0);
  if (small.matches && t && !wasOpen) document.getElementById(t.id)!.focus({ preventScroll: true });
  if (small.matches && !t && wasOpen) link(current.id).focus(); // 一覧では、見ていた作品の位置に戻る
}

function select(t: Track | undefined, how: 'push' | 'replace') {
  if (!t) return;
  const url = `#${t.id}`;
  // 一覧のまま前後へ動かしたときは、一覧にとどまる
  if (small.matches && root.dataset.view === 'list' && how === 'replace') return show(t);
  if (location.hash !== url) {
    const state = how === 'push' ? { opened: true } : history.state;
    history[how === 'push' ? 'pushState' : 'replaceState'](state, '', url);
  }
  sync();
}

const step = (d: number) => {
  const v = visible();
  select(v[v.indexOf(current) + d], 'replace');
};

function setFilter(f: string) {
  filter = f;
  document.querySelectorAll<HTMLElement>('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === f)));
  document.querySelectorAll<HTMLElement>('.tracks li').forEach((li, i) => { li.hidden = i > 0 && f !== 'all' && li.dataset.label !== f; });
}

document.addEventListener('click', (e) => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const el = e.target as Element;
  const a = el.closest<HTMLAnchorElement>('a');
  if (a?.matches('[data-back]')) {
    e.preventDefault();
    if (history.state?.opened) history.back();
    else {
      history.replaceState(null, '', location.pathname + location.search);
      sync();
    }
  } else if (a?.getAttribute('href')?.startsWith('#')) {
    e.preventDefault();
    const id = a.getAttribute('href')!.slice(1);
    select(tracks.find((t) => t.id === id), 'push');
  }
  const f = el.closest<HTMLElement>('[data-filter]');
  if (f) {
    setFilter(f.dataset.filter!);
    const v = visible();
    if (!v.includes(current)) select(v[1], 'replace');
    placeCursor();
    renderBar();
  }
});
steps.forEach((b) => b.addEventListener('click', () => step(Number(b.dataset.step))));
seek.addEventListener('input', () => select(visible()[Number(seek.value)], 'replace'));
document.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  if (small.matches || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (e.target as Element).matches('input')) return;
  e.preventDefault();
  const onTrack = (e.target as Element).matches('.track');
  step(e.key === 'ArrowDown' ? 1 : -1);
  if (onTrack) link(current.id).focus({ preventScroll: true });
});
addEventListener('popstate', sync);
addEventListener('hashchange', sync);
const relayout = () => { fitName(link(current.id)); placeCursor(); };
new ResizeObserver(relayout).observe(list);
document.fonts.ready.then(relayout);
// # 付きで開くと、読み込み後にブラウザがその位置へスクロールするので先頭に戻す
addEventListener('load', () => { if (root.dataset.view === 'panel') requestAnimationFrame(() => scrollTo(0, 0)); });

history.scrollRestoration = 'manual';
sync();
// 最初の表示では動かさず、そのあとの切り替えから動かす
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')));
