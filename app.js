const conceptImages = {
  territorio: 'assets/territorio.webp',
  presencia: 'assets/presencia.webp',
  pulso: 'assets/pulso.webp'
};
const menu = document.getElementById('menu-movil');
const menuButton = document.querySelector('.menu-toggle');
const conceptDialog = document.getElementById('concept-dialog');
const briefDialog = document.getElementById('brief-dialog');
const form = document.getElementById('brief-form');
const fields = [...form.querySelectorAll('input, select, textarea')];
let language = 'es';
let currentConcept = null;
let preparedBrief = null;
const t = key => COPY[language][key];

function renderCount() {
  const count = [...document.querySelectorAll('.work-card')].filter(card => !card.hidden).length;
  document.getElementById('resultados').textContent = `${count} ${t(count === 1 ? 'results.one' : 'results.many')}`;
}

function renderConcept() {
  if (!currentConcept) return;
  for (const property of ['title', 'category', 'description', 'direction', 'language']) {
    document.getElementById('concept-' + property).textContent = t(`concept.${currentConcept}.${property}`);
  }
  const image = document.getElementById('concept-image');
  image.src = conceptImages[currentConcept];
  image.alt = t(`concept.${currentConcept}.alt`);
}

function renderBrief() {
  if (!preparedBrief) return;
  const summary = document.getElementById('brief-summary');
  summary.replaceChildren();
  for (const key of ['name', 'email', 'type', 'idea']) {
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = t('brief.field.' + key);
    dd.textContent = key === 'type' ? t('type.' + preparedBrief.type) : preparedBrief[key];
    summary.append(dt, dd);
  }
}

function setLanguage(next, persist = true) {
  if (next !== 'es' && next !== 'en') return;
  language = next;
  document.documentElement.lang = language;
  document.querySelectorAll('[data-i18n]').forEach(element => {
    element.textContent = t(element.getAttribute('data-i18n'));
  });
  for (const attribute of ['aria-label', 'alt', 'placeholder', 'content']) {
    document.querySelectorAll(`[data-i18n-${attribute}]`).forEach(element => {
      element.setAttribute(attribute, t(element.getAttribute(`data-i18n-${attribute}`)));
    });
  }
  // These HTML fragments come only from the two authored translation catalogs.
  document.querySelectorAll('[data-i18n-html]').forEach(element => {
    element.innerHTML = t(element.getAttribute('data-i18n-html'));
  });
  document.title = t('meta.title');
  document.querySelector('meta[property="og:locale"]').content = language === 'en' ? 'en_US' : 'es_EC';
  document.querySelectorAll('.language-switch').forEach(button => {
    button.dataset.language = language;
    button.setAttribute('aria-checked', String(language === 'en'));
    button.setAttribute('aria-label', t(language === 'es' ? 'language.toEnglish' : 'language.toSpanish'));
  });
  fields.forEach(field => {
    field.setCustomValidity('');
    field.removeAttribute('aria-invalid');
  });
  renderCount();
  renderConcept();
  renderBrief();
  if (persist) {
    try { localStorage.setItem('now-films-language', language); } catch { /* Language switching also works when storage is unavailable. */ }
    const url = new URL(location.href);
    url.searchParams.set('lang', language);
    history.replaceState(null, '', url);
    document.getElementById('language-announcement').textContent = t('language.changed');
  }
}

function initialLanguage() {
  const query = new URLSearchParams(location.search).get('lang');
  if (query === 'es' || query === 'en') return query;
  try {
    const stored = localStorage.getItem('now-films-language');
    if (stored === 'es' || stored === 'en') return stored;
  } catch { /* Fall back to the browser's language preference. */ }
  return navigator.language.toLowerCase().startsWith('en') ? 'en' : 'es';
}

document.querySelectorAll('.language-switch').forEach(button => {
  button.addEventListener('click', () => setLanguage(language === 'es' ? 'en' : 'es'));
});
window.addEventListener('storage', event => {
  if (event.key === 'now-films-language' && (event.newValue === 'es' || event.newValue === 'en')) setLanguage(event.newValue, false);
});

function openDialog(dialog) {
  dialog.showModal();
  dialog.scrollTop = 0;
  document.body.classList.add('modal-open');
}
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.addEventListener('close', () => {
    document.body.classList.remove('modal-open');
    if (dialog === menu) menuButton.setAttribute('aria-expanded', 'false');
  });
  dialog.addEventListener('click', event => {
    const r = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)) dialog.close();
  });
});
menuButton.addEventListener('click', () => {
  openDialog(menu);
  menuButton.setAttribute('aria-expanded', 'true');
});
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => document.getElementById(button.dataset.close).close()));
menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => menu.close()));

document.querySelectorAll('.filter').forEach(button => {
  button.addEventListener('click', () => {
    const category = button.dataset.filter;
    document.querySelectorAll('.filter').forEach(filter => {
      const active = filter === button;
      filter.classList.toggle('active', active);
      filter.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('.work-card').forEach(card => {
      card.hidden = category !== 'all' && card.dataset.category !== category;
    });
    renderCount();
  });
});
document.querySelectorAll('[data-concept]').forEach(button => {
  button.addEventListener('click', () => {
    currentConcept = button.dataset.concept;
    renderConcept();
    openDialog(conceptDialog);
  });
});
document.getElementById('concept-contact').addEventListener('click', () => conceptDialog.close());

form.addEventListener('invalid', event => {
  const field = event.target;
  field.setCustomValidity('');
  field.setCustomValidity(fieldError(field.name, field.value, field.validity, language));
  field.setAttribute('aria-invalid', 'true');
}, true);
form.addEventListener('input', event => {
  event.target.setCustomValidity?.('');
  event.target.removeAttribute('aria-invalid');
});
form.addEventListener('submit', event => {
  event.preventDefault();
  fields.forEach(field => {
    field.setCustomValidity('');
    field.setCustomValidity(fieldError(field.name, field.value, field.validity, language));
  });
  if (!form.reportValidity()) return;
  preparedBrief = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, String(value).trim()]));
  renderBrief();
  openDialog(briefDialog);
});
document.getElementById('download-brief').addEventListener('click', () => {
  if (!preparedBrief) return;
  const url = URL.createObjectURL(new Blob([briefText(preparedBrief, language)], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = language === 'en' ? 'my-now-films-brief.txt' : 'mi-brief-now-films.txt';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

setLanguage(initialLanguage(), false);
