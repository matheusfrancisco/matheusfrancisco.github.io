const root = document.documentElement;
const button = document.querySelector('.theme-toggle');

function syncTheme() {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  if (button) {
    button.setAttribute('aria-label', `Switch to ${next} theme`);
    button.title = `Switch to ${next} theme`;
  }
}

syncTheme();
button?.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('chico-theme', root.dataset.theme); } catch { /* Storage unavailable. */ }
  syncTheme();
});

// Writing search over /writing/index.json (loads once on first keystroke).
const writeInput = document.querySelector('[data-writing-search]');
if (writeInput) {
  const defBox = document.querySelector('[data-archive-default]');
  const resBox = document.querySelector('[data-archive-results]');
  const status = document.querySelector('[data-writing-status]');
  let indexPromise;

  const loadIndex = () => {
    if (!indexPromise) indexPromise = fetch(writeInput.dataset.indexUrl).then(r => r.json());
    return indexPromise;
  };

  const renderResults = (items, query) => {
    resBox.replaceChildren();
    if (!items.length) {
      const p = document.createElement('p');
      p.className = 'quiet-note';
      p.textContent = `No notes match "${query}".`;
      resBox.append(p);
      return;
    }
    const ol = document.createElement('ol');
    ol.className = 'list';
    for (const item of items) {
      const li = document.createElement('li');
      li.className = 'row';
      const date = document.createElement('span');
      date.className = 'row-date';
      date.textContent = item.dateLabel;
      const titleWrap = document.createElement('span');
      titleWrap.className = 'row-title';
      const a = document.createElement('a');
      a.href = item.url;
      a.textContent = item.title;
      titleWrap.append(a);
      if (item.stage === 'rough') {
        const tag = document.createElement('span');
        tag.className = 'note-tag';
        tag.textContent = 'rough';
        titleWrap.append(' ', tag);
      }
      li.append(date, titleWrap);
      ol.append(li);
    }
    resBox.append(ol);
  };

  writeInput.addEventListener('input', async () => {
    const q = writeInput.value.trim();
    if (!q) {
      defBox.hidden = false;
      resBox.hidden = true;
      status.hidden = true;
      return;
    }
    const terms = q.toLowerCase().split(/\s+/);
    const all = await loadIndex();
    const hits = all.filter(item => {
      const hay = [item.title, ...(item.topics || []), ...(item.refs || []), item.stage].join(' ').toLowerCase();
      return terms.every(t => hay.includes(t));
    });
    defBox.hidden = true;
    resBox.hidden = false;
    status.hidden = false;
    status.textContent = `${hits.length} of ${all.length} notes`;
    renderResults(hits, q);
  });
}

// Backlog plain-text kind filter.
const filterBar = document.querySelector('[data-source-filter]');
if (filterBar) {
  const btns = [...filterBar.querySelectorAll('[data-area-btn]')];
  const sections = [...document.querySelectorAll('[data-filter-section]')];
  for (const b of btns) {
    b.addEventListener('click', () => {
      const val = b.dataset.areaBtn;
      for (const o of btns) o.setAttribute('aria-pressed', String(o === b));
      for (const sec of sections) {
        let count = 0;
        for (const row of sec.querySelectorAll('.row')) {
          const vis = val === 'all' || row.dataset.filterVal === val;
          row.hidden = !vis;
          if (vis) count += 1;
        }
        sec.hidden = count === 0;
        if (sec.tagName === 'DETAILS') sec.open = val !== 'all' && count > 0;
      }
    });
  }
}
