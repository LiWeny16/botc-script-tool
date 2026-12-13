// All navigation works with ordinary links. Search only reads this locale's embedded index.
const menu = document.querySelector('#menu');
const nav = document.querySelector('#nav');
const languages = document.querySelector('.languages');
const dialog = document.querySelector('dialog');
const input = dialog.querySelector('input');
const results = document.querySelector('#results');
const index = JSON.parse(document.querySelector('#index').textContent);
const normalize = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

// Measure explicit actions on public guides. Never include search queries or clipboard content.
function trackAction(action) {
  window.gtag?.('event', 'docs_action', {
    action, language: document.documentElement.lang, guide: location.pathname,
  });
}

document.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link || link.origin !== location.origin) return;
  if (link.hasAttribute('download')) trackAction('sample_' + link.pathname.split('.').pop());
  else if (link.hash.startsWith('#/repo/preview')) trackAction('sample_preview');
  else if (link.pathname === '/' && !link.hash) trackAction('open_editor');
  else if (link.type === 'text/markdown') trackAction('open_markdown');
});

function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}

menu.onclick = () => toggleMenu(!nav.classList.contains('open'));
document.addEventListener('click', event => {
  if (!languages.contains(event.target)) languages.open = false;
  if (!menu.contains(event.target) && !nav.contains(event.target)) toggleMenu(false);
});

function search() {
  const terms = normalize(input.value).trim().split(/\s+/);
  const hits = index.map(item => {
    const headline = normalize(item.title + ' ' + item.heading);
    const body = normalize(item.text);
    const score = terms.map(t => headline.includes(t) ? 2 : body.includes(t) ? 1 : 0);
    return { ...item, score: score.includes(0) ? 0 : score.reduce((a, b) => a + b) };
  }).filter(item => item.score).sort((a, b) => b.score - a.score);
  results.replaceChildren();
  for (const item of hits) {
    const link = document.createElement('a');
    const topic = document.createElement('small');
    topic.textContent = item.title;
    link.append(topic, item.heading);
    link.href = item.href;
    link.onclick = () => dialog.close();
    results.append(link);
  }
  if (!hits.length) results.textContent = results.dataset.empty;
}

function openSearch() {
  languages.open = false;
  toggleMenu(false);
  input.value = '';
  search();
  results.scrollTop = 0;
  dialog.showModal();
  input.focus();
}
document.querySelector('#find').onclick = openSearch;
dialog.querySelector('button').onclick = () => dialog.close();
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
input.oninput = search;
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (!dialog.open) openSearch();
  }
  if (event.key === 'Escape') {
    toggleMenu(false);
    languages.open = false;
  }
  if (!dialog.open) return;
  const active = document.activeElement;
  if (event.key === 'Enter' && active === input) results.firstElementChild?.click();
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (event.key === 'ArrowDown') (active === input ? results.firstElementChild : active.nextElementSibling)?.focus();
    else (active.previousElementSibling || input).focus();
  }
});

for (const pre of document.querySelectorAll('pre')) {
  const button = document.querySelector('#copy').content.firstElementChild.cloneNode(true);
  const label = button.lastChild;
  const original = label.textContent;
  const code = pre.querySelector('code');
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      label.textContent = button.dataset.done;
      trackAction('copy_sample');
    } catch {
      window.getSelection().selectAllChildren(code);
      label.textContent = button.dataset.failed;
    }
    setTimeout(() => { label.textContent = original; }, 2000);
  };
  pre.prepend(button);
}

const headings = [...document.querySelectorAll('article h2')];
if (headings.length) {
  const toc = document.querySelectorAll('aside a');
  const update = () => {
    const current = headings.findLastIndex(h => h.getBoundingClientRect().top < 140);
    toc.forEach((a, i) => {
      if (i === Math.max(current, 0)) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  };
  window.addEventListener('scroll', update, { passive: true });
  update();
}
