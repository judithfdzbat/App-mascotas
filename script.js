

const API = {
  dogs: {
    byBreed: (breedPath) =>
      `https://dog.ceo/api/breed/${encodeURIComponent(breedPath)}/images/random/12`,
    random: 'https://dog.ceo/api/breeds/image/random/12'
  },
  cats: {
    breeds: 'https://api.thecatapi.com/v1/breeds',
    byBreed: (breedId) =>
      `https://api.thecatapi.com/v1/images/search?limit=8&breed_ids=${breedId}`
  }
};

const DOG_ES_MAP = {
  'pastor aleman': 'germanshepherd',
  'pastor alemán': 'germanshepherd',
  'golden': 'retriever/golden',
  'golden retriever': 'retriever/golden',
  'labrador': 'labrador',
  'perro salchicha': 'dachshund',
  'salchicha': 'dachshund',
  'bulldog frances': 'bulldog/french',
  'bulldog francés': 'bulldog/french',
  'bulldog ingles': 'bulldog/english',
  'bulldog inglés': 'bulldog/english',
  'yorkshire': 'terrier/yorkshire',
  'husky': 'husky',
  'pug': 'pug',
  'chihuahua': 'chihuahua'
};

const els = {
  form: document.getElementById('searchForm'),
  species: document.getElementById('species'),
  breed: document.getElementById('breed'),
  results: document.getElementById('results'),
  tpl: document.getElementById('cardTpl'),
  modal: document.getElementById('modal'),
  closeModal: document.getElementById('closeModal'),
  modalContent: document.getElementById('modalContent'),
  themeBtn: document.getElementById('themeBtn'),
  favoritesBtn: document.getElementById('favoritesBtn')
};

const state = {
  favorites: new Set(JSON.parse(localStorage.getItem('pet_favs') || '[]'))
};

// Tema
els.themeBtn.addEventListener('click', () => {
  const dark = document.body.classList.toggle('theme-dark');
  document.body.classList.toggle('theme-light', !dark);
});

// Búsqueda
els.form.addEventListener('submit', async (e) => {
  e.preventDefault();
  renderSkeletons(8);
  const species = els.species.value;
  const breedInput = els.breed.value.trim().toLowerCase();
  if (species === 'dog') {
    await searchDogs(breedInput);
  } else {
    await searchCats(breedInput);
  }
});

els.species.addEventListener('change', () => {
  els.breed.value = '';
  els.form.requestSubmit();
});

els.favoritesBtn.addEventListener('click', () => {
  if (!state.favorites.size) return renderMessage('Aún no tienes favoritos ⭐');
  const list = [...state.favorites].map((url) => ({
    title: 'Favorito',
    url,
    species: url.includes('dog') ? 'dog' : 'cat'
  }));
  renderCards(list);
});

// Modal
els.closeModal.addEventListener('click', () => els.modal.close());
els.modal.addEventListener('click', (e) => {
  if (e.target === els.modal) els.modal.close();
});

// ─────────────────────────────
// Perros
// ─────────────────────────────
async function searchDogs(breedNorm) {
  try {
    let urls = [];
    let breedPath = '';

    if (breedNorm) {
      breedPath = DOG_ES_MAP[breedNorm] || breedNorm;
      const res = await fetch(API.dogs.byBreed(breedPath));
      const data = await res.json();
      urls = data.message || [];
    } else {
      const res = await fetch(API.dogs.random);
      const data = await res.json();
      urls = data.message || [];
    }

    const list = urls.map((u) => {
      let raza = breedPath || u.split('/')[4] || 'Perro';
      raza = raza.replace(/-/g, ' ');
      raza = raza.charAt(0).toUpperCase() + raza.slice(1);
      return { title: raza, url: u, species: 'dog' };
    });

    renderCards(list);
  } catch {
    renderMessage('No se pudieron cargar perros 🐶');
  }
}

// ─────────────────────────────
// Gatos
// ─────────────────────────────
async function searchCats(breedNorm) {
  try {
    
    const breeds = await fetch(API.cats.breeds).then((r) => r.json());

    let chosen = [];
    if (breedNorm) {
      chosen = breeds.filter((b) =>
        b.name.toLowerCase().includes(breedNorm)
      );
    }
    if (!chosen.length) {
    
      chosen = breeds.sort(() => 0.5 - Math.random()).slice(0, 3);
    }

    
    let items = [];
    for (const br of chosen) {
      const imgs = await fetch(API.cats.byBreed(br.id)).then((r) => r.json());
      items = items.concat(
        imgs.map((x) => ({
          title: br.name,
          url: x.url,
          species: 'cat'
        }))
      );
    }

    renderCards(items);
  } catch {
    renderMessage('No se pudieron cargar gatos 🐱');
  }
}

// ─────────────────────────────
// Render helpers
// ─────────────────────────────
function renderSkeletons(n = 8) {
  els.results.innerHTML = '';
  for (let i = 0; i < n; i++) {
    const node = els.tpl.content.firstElementChild.cloneNode(true);
    els.results.appendChild(node);
  }
}

function renderMessage(msg) {
  els.results.innerHTML = `<div class="empty">${msg}</div>`;
}

function renderCards(items) {
  els.results.innerHTML = '';
  if (!items.length) return renderMessage('Sin resultados.');
  for (const it of items) {
    const especie = it.species === 'dog' ? 'Perro' : 'Gato';
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = `
      <div class="thumb" style="background-image:url('${it.url}')"></div>
      <div class="card-body">
        <h3 class="title">${especie}</h3>
        <p class="muted">${it.title}</p>
        <div class="card-actions">
          <button class="btn small outline" data-url="${it.url}" data-title="${it.title}">Ver</button>
          <button class="btn small fav" data-url="${it.url}">${
      state.favorites.has(it.url) ? '⭐' : '☆'
    }</button>
        </div>
      </div>`;
    card.querySelector('.outline').addEventListener('click', () =>
      openPet(it.url, `${especie} - ${it.title}`)
    );
    card.querySelector('.fav').addEventListener('click', (e) =>
      toggleFav(e.currentTarget)
    );
    els.results.appendChild(card);
  }
}

function toggleFav(btn) {
  const url = btn.getAttribute('data-url');
  if (state.favorites.has(url)) state.favorites.delete(url);
  else state.favorites.add(url);
  localStorage.setItem('pet_favs', JSON.stringify([...state.favorites]));
  btn.textContent = state.favorites.has(url) ? '⭐' : '☆';
}

function openPet(url, titulo) {
  const especieSolo = titulo.split(' - ')[0] || titulo;
  els.modalContent.innerHTML = `
    <div class="pet-hero">
      <img class="hero-img" src="${url}" alt="${titulo}" />
      <div>
        <h2>${titulo}</h2>
        <p class="muted">Mascota adorable en adopción (demo)</p>
        <div class="columns">
          <div>
            <h4>Ficha</h4>
            <ul>
              <li>Especie: ${especieSolo}</li>
              <li>Estado: Saludable</li>
              <li>Tamaño: Mediano</li>
            </ul>
          </div>
          <div>
            <h4>Contacto</h4>
            <p>Para más información llame al 900 00 00 00</p>
          </div>
        </div>
      </div>
    </div>`;
  els.modal.showModal();
}

// Inicio
(function init() {
  document.body.classList.add('theme-light');
  renderSkeletons(8);
  const current = (els.species.value || 'dog').toLowerCase();
  if (current === 'dog' || current === 'perros') searchDogs('');
  else searchCats('');
})();
