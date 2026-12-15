const storageKey = 'school-lost-and-found-v1';
const layout = document.querySelector('.layout');
const registration = document.querySelector('#register');
const results = document.querySelector('#list');
const searchForm = document.querySelector('#search');
const queryInput = searchForm.elements.namedItem('query');
const list = document.querySelector('#items');
const count = document.querySelector('#result-count');
const empty = document.querySelector('#empty-results');
const itemTemplate = document.querySelector('#item-template');
const navigation = document.querySelectorAll('.navigation a');
const narrowScreen = window.matchMedia('(max-width: 42rem)');
const panels = [...registration.querySelectorAll('details')];
let items = loadItems();
let searchTerm = '';

function loadItems() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) return saved;
  } catch {
    // The samples are available even when browser storage cannot be read.
  }

  return [...sampleItems];
}

function makeItemCard(item) {
  const card = itemTemplate.content.cloneNode(true);
  const found = item.type === 'found';
  const badge = card.querySelector('.badge');
  badge.textContent = found ? '습득물' : '분실물';
  badge.classList.add(found ? 'badge-found' : 'badge-lost');
  card.querySelector('h3').textContent = item.name;
  const icon = card.querySelector('.item-picture .icon');
  icon.classList.add(`icon-${item.icon ?? (found ? 'box' : 'alert')}`);

  const feature = card.querySelector('.item-feature');
  if (item.feature) {
    feature.lastElementChild.textContent = `특징: ${item.feature}`;
  } else {
    feature.remove();
  }

  const placeLabel = found ? '발견 장소' : '분실 장소';
  card.querySelector('.item-place').lastElementChild.textContent = `${placeLabel}: ${item.place}`;
  const storage = card.querySelector('.item-storage');
  if (found) {
    storage.lastElementChild.textContent = `현재 보관 위치: ${item.storage}`;
  } else {
    storage.remove();
  }

  return card;
}

function renderItems() {
  const matches = items.filter((item) =>
    item.name.toLowerCase().includes(searchTerm) || item.feature.toLowerCase().includes(searchTerm),
  );
  list.replaceChildren(...matches.map(makeItemCard));
  count.textContent = `(${matches.length}건)`;
  empty.hidden = matches.length > 0;
}

function setPanelDefaults() {
  for (const panel of panels) panel.open = !narrowScreen.matches;
}

function showScreen({ moveFocus = false } = {}) {
  const requested = location.hash.slice(1);
  const screen = requested === 'register' || requested === 'list' ? requested : 'home';
  layout.dataset.view = screen;
  registration.hidden = screen === 'list';
  searchForm.hidden = screen === 'register';
  results.hidden = screen === 'register';

  for (const link of navigation) {
    if (link.hash === `#${screen}`) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  }

  if (moveFocus) {
    const target = screen === 'register' ? panels[0].querySelector('summary')
      : screen === 'list' ? results.querySelector('h2')
      : navigation[0];
    target.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function registerItem(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const feedback = form.querySelector('.feedback');
  const requiredFields = [...form.querySelectorAll('input[required]')];
  const missing = requiredFields.filter((field) => !field.value.trim());

  for (const field of requiredFields) {
    field.setAttribute('aria-invalid', String(missing.includes(field)));
  }

  if (missing.length) {
    feedback.dataset.state = 'error';
    feedback.textContent = '필수 항목을 입력해 주세요.';
    missing[0].focus();
    return;
  }

  const readField = (name) => form.elements.namedItem(name).value.trim();
  const newItem = {
    type: form.dataset.type,
    name: readField('name'),
    feature: readField('feature'),
    place: readField('place'),
  };
  if (newItem.type === 'found') newItem.storage = readField('storage');

  const updated = [...items, newItem];
  try {
    localStorage.setItem(storageKey, JSON.stringify(updated));
  } catch {
    feedback.dataset.state = 'error';
    feedback.textContent = '저장에 실패했습니다. 다시 시도해 주세요.';
    return;
  }

  items = updated;
  form.reset();
  queryInput.value = '';
  searchTerm = '';
  renderItems();
  feedback.dataset.state = 'success';
  feedback.textContent = '등록했습니다. 목록에서 확인할 수 있습니다.';
}

for (const form of registration.querySelectorAll('form')) {
  form.addEventListener('submit', registerItem);
  form.addEventListener('input', ({ target }) => {
    if (target.value.trim()) target.removeAttribute('aria-invalid');
  });
}

searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  searchTerm = queryInput.value.trim().toLowerCase();
  renderItems();
});

window.addEventListener('hashchange', () => showScreen({ moveFocus: true }));
narrowScreen.addEventListener('change', setPanelDefaults);
setPanelDefaults();
renderItems();
showScreen();
