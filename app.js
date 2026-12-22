/* ============================================================
   PARRILLA SUN VILLAGE · KIOSKO DE PEDIDOS
   app.js
   ------------------------------------------------------------
   👉 PARA CAMBIAR PRECIOS, PRODUCTOS O DESCRIPCIONES:
      edita únicamente el objeto CONFIG que está justo debajo.
   ============================================================ */

const CONFIG = {
  brand: {
    name: 'Parrilla Sun Village',
    tagline: 'Sabor que se comparte'
  },

  whatsapp: {
    number: '573161819316',      // número con indicativo, sin espacios ni +
    display: '316\u00a0181\u00a09316'      // como se muestra en pantalla (espacios indivisibles)
  },

  prepTime: {
    min: 30,
    max: 45,
    note: 'como máximo según pedidos pendientes'
  },

  currency: 'COP',

  // ---------- COMIDA (Paso 1) ----------
  food: [
    {
      id: 'hamburguesas',
      title: 'Hamburguesas',
      emoji: '🍔',
      items: [
        {
          id: 'h1',
          name: 'Hamburguesa Artesanal',
          desc: 'Carne premium, queso fundido, pan brioche sellado, cebolla caramelizada, lechuga y tomate fresco.',
          price: 18000,
          emoji: '🍔',
          image: 'img/burger-artesanal.jpg',
          tag: 'La clásica'
        },
        {
          id: 'h2',
          name: 'Hamburguesa con Tocineta',
          desc: 'Carne premium, tocineta crujiente, cebolla caramelizada y pan brioche sellado.',
          price: 20000,
          emoji: '🍔',
          image: 'img/burger-tocineta.jpg',
          tag: 'Más pedida'
        },
        {
          id: 'h3',
          name: 'Hamburguesa Doble Carne',
          desc: 'Dos carnes premium, doble queso, tocineta, cebolla caramelizada, lechuga y tomate en pan brioche.',
          price: 28000,
          emoji: '🍔',
          image: 'img/burger-doble-carne.jpg',
          tag: 'Doble proteína'
        },
        {
          id: 'h4',
          name: 'Hamburguesa Americana',
          desc: 'Carne jugosa en pan brioche, queso americano, tocineta crujiente y Doritos.',
          price: 26000,
          emoji: '🍔',
          image: 'img/burger-americana.jpg',
          tag: 'Con Doritos'
        }
      ],
      note: {
        emoji: '🍟',
        text: 'Todas las hamburguesas incluyen su porción de papas a la francesa.'
      }
    },
    {
      id: 'salchipapas',
      title: 'Salchipapas',
      emoji: '🍟',
      items: [
        {
          id: 's1',
          name: 'Salchipapa Personal',
          desc: 'Salchicha americana, papas mixtas (criollas y a la francesa) y queso fundido.',
          price: 12000,
          emoji: '🍟',
          image: 'img/salchipapa-personal.jpg',
          tag: 'Tu antojo',
          // Selectores de cantidad de adiciones dentro de la tarjeta (0, 1 o 2)
          addons: [
            {
              id: 'bacon',
              label: 'Adición de tocineta',
              short: 'tocineta',
              price: 3000,
              max: 2
            },
            {
              id: 'meat',
              label: 'Adición de carne',
              short: 'carne',
              price: 8000,
              max: 2
            }
          ]
        },
        {
          id: 's2',
          name: 'Salchipapa Especial (Para 2)',
          desc: 'Para compartir: salchicha americana, papas mixtas (criollas y a la francesa), queso y tocineta.',
          price: 22000,
          emoji: '🍟',
          image: 'img/salchipapa-especial.jpg',
          tag: 'Para compartir',
          addons: [
            {
              id: 'meat',
              label: 'Adición de carne',
              short: 'carne',
              price: 8000,
              max: 2
            }
          ]
        }
      ]
    }
  ],

  // ---------- BEBIDAS (Paso 2) ----------
  drinkGroups: [
    {
      title: 'Bebidas premium',
      price: 5000,
      items: [
        { id: 'd-coca', name: 'Coca-Cola', emoji: '🥤' },
        { id: 'd-sprite', name: 'Sprite', emoji: '🍋' }
      ]
    },
    {
      title: 'Bebidas clásicas',
      price: 4000,
      items: [
        { id: 'd-pepsi', name: 'Pepsi', emoji: '🥤' },
        { id: 'd-colombiana', name: 'Colombiana', emoji: '🍹' },
        { id: 'd-manzana', name: 'Manzana', emoji: '🍎' },
        { id: 'd-uva', name: 'Uva', emoji: '🍇' }
      ]
    }
  ],

  // ---------- SALSA DE LA CASA ADICIONAL (Paso 3) ----------
  houseSauce: {
    name: 'Salsa de la casa',
    price: 2500,
    max: 99
  }
};

/* ============================================================
   ÍNDICE DE PRODUCTOS (no editar)
   ============================================================ */
const PRODUCTS = new Map();

CONFIG.food.forEach(section => {
  section.items.forEach(product => PRODUCTS.set(product.id, product));
});

CONFIG.drinkGroups.forEach(group => {
  group.items.forEach(product => {
    PRODUCTS.set(product.id, { ...product, price: group.price, isDrink: true });
  });
});

/* ============================================================
   ESTADO
   ============================================================ */
const STORAGE_KEY = 'sun-village-kiosk-v1';

const SAUCES = ['Tomate', 'Mayonesa', 'Mostaza', 'Piña', 'BBQ', 'Leña', 'Ajo'];

const state = {
  step: 1,
  cart: {},                               // { idProducto: { qty, bacon?, meat? } } · cantidades de adiciones
  options: { s1: { bacon: 0, meat: 0 }, s2: { meat: 0 } }, // adiciones elegidas antes de agregar el producto
  fields: { house: '', otherCondo: '', otherCondoEnabled: false, notes: '' },
  allSauces: true,
  selectedSauces: [...SAUCES],
  houseSauceQty: 0
};

function houseSauceSubtotal() {
  return Math.max(0, Number(state.houseSauceQty) || 0) * CONFIG.houseSauce.price;
}

function selectedSauceList() {
  return SAUCES.filter(name => state.selectedSauces.includes(name));
}

function isOtherCondo() {
  return Boolean(state.fields.otherCondoEnabled || String(state.fields.otherCondo || '').trim());
}

function sauceTicketInfo() {
  if (state.allSauces) {
    return {
      mode: 'all',
      label: 'Salsas:',
      value: `TODAS (${SAUCES.join(', ')})`,
      whatsapp: `*Salsas:* TODAS (${SAUCES.join(', ')})`
    };
  }
  const picked = selectedSauceList();
  if (picked.length) {
    return {
      mode: 'custom',
      label: `Salsas elegidas (${picked.length}):`,
      value: picked.join(', '),
      whatsapp: `*Salsas elegidas (${picked.length}):* ${picked.join(', ')}`
    };
  }
  return {
    mode: 'none',
    label: 'Salsas:',
    value: 'SIN SALSAS',
    whatsapp: '*Salsas:* SIN SALSAS'
  };
}

/* ============================================================
   UTILIDADES
   ============================================================ */
const money = value => '$' + Math.round(Number(value) || 0).toLocaleString('es-CO');

const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
));

function totalUnits() {
  return Object.values(state.cart).reduce((sum, line) => sum + (line.qty || 0), 0);
}

function normalizeAddonCount(value, max = 1) {
  if (value === true) return Math.min(1, max);
  if (value === false || value === null || value === undefined || value === '') return 0;
  const count = Math.floor(Number(value));
  if (!Number.isFinite(count) || count <= 0) return 0;
  return Math.min(count, Math.max(0, max));
}

function getAddons(product) {
  if (!product) return [];
  if (Array.isArray(product.addons)) return product.addons;
  return product.addon ? [product.addon] : [];
}

function getAddonDef(product, addonId) {
  return getAddons(product).find(addon => addon.id === addonId) || null;
}

function normalizeAddonOptions(product, raw) {
  const result = {};
  const addons = getAddons(product);
  addons.forEach(addon => {
    const max = addon.max ?? 1;
    let value = 0;
    if (raw && typeof raw === 'object') {
      value = raw[addon.id];
    } else if (raw !== undefined && addon === addons[0]) {
      // Compatibilidad con el formato anterior: un número equivalía a las adiciones del primer modificador.
      value = raw;
    }
    result[addon.id] = normalizeAddonCount(value, max);
  });
  return result;
}

function getAddonCount(id, addonId) {
  const product = PRODUCTS.get(id);
  const addon = getAddonDef(product, addonId);
  if (!addon) return 0;
  const line = state.cart[id];
  const source = line || state.options[id];
  const raw = source && typeof source === 'object' ? source[addon.id] : 0;
  return normalizeAddonCount(raw, addon.max ?? 1);
}

function addonSummaryParts(product, line) {
  return getAddons(product).reduce((parts, addon) => {
    const count = normalizeAddonCount(line ? line[addon.id] : 0, addon.max ?? 1);
    if (count > 0) parts.push(`+${count} ${addon.short}`);
    return parts;
  }, []);
}

function addonSummaryText(product, line) {
  return addonSummaryParts(product, line).join(', ');
}

function unitPrice(id) {
  const product = PRODUCTS.get(id);
  const line = state.cart[id];
  if (!product) return 0;
  const addonsPrice = line
    ? getAddons(product).reduce((sum, addon) => {
        const count = normalizeAddonCount(line[addon.id], addon.max ?? 1);
        return sum + count * addon.price;
      }, 0)
    : 0;
  return product.price + addonsPrice;
}

function cartTotal() {
  const itemsTotal = Object.keys(state.cart).reduce((sum, id) => sum + unitPrice(id) * state.cart[id].qty, 0);
  return itemsTotal + houseSauceSubtotal();
}

function cartEntries() {
  return Object.keys(state.cart)
    .map(id => {
      const product = PRODUCTS.get(id);
      const line = state.cart[id];
      if (!product || !line || line.qty <= 0) return null;
      const unit = unitPrice(id);
      return { id, product, line, qty: line.qty, unit, subtotal: unit * line.qty };
    })
    .filter(Boolean);
}

/* ---------- Persistencia en sessionStorage ---------- */
function persist() {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
      step: state.step,
      cart: state.cart,
      options: state.options,
      fields: state.fields,
      allSauces: state.allSauces,
      selectedSauces: state.selectedSauces,
      houseSauceQty: state.houseSauceQty
    }));
  } catch (error) {
    /* sessionStorage puede estar bloqueado (modo privado). La app sigue funcionando en memoria. */
  }
}

function restoreState() {
  let raw = null;

  try {
    raw = sessionStorage.getItem(STORAGE_KEY);
  } catch (error) {
    return;
  }

  if (!raw) return;

  try {
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return;

    if (saved.cart && typeof saved.cart === 'object') {
      Object.keys(saved.cart).forEach(id => {
        const item = saved.cart[id];
        const product = PRODUCTS.get(id);
        if (!product || !item || !Number.isFinite(Number(item.qty))) return;
        const qty = Math.max(1, Math.min(99, Math.floor(Number(item.qty))));
        // Normaliza también el formato anterior (true/false o número) a cantidades de adiciones.
        state.cart[id] = {
          qty,
          ...normalizeAddonOptions(product, item)
        };
      });
    }

    if (saved.options && typeof saved.options === 'object') {
      Object.keys(saved.options).forEach(id => {
        const product = PRODUCTS.get(id);
        if (!product) return;
        state.options[id] = normalizeAddonOptions(product, saved.options[id]);
      });
    }

    if (saved.fields && typeof saved.fields === 'object') {
      // "tower" era el nombre anterior del campo; se migra a "house" (Casa).
      const legacyHouse = saved.fields.house !== undefined ? saved.fields.house : saved.fields.tower;
      state.fields.house = String(legacyHouse || '').slice(0, 40);
      state.fields.otherCondo = String(saved.fields.otherCondo || '').slice(0, 80);
      // Si hay texto de otro condominio, la opción queda marcada (incluye datos guardados antes).
      state.fields.otherCondoEnabled = Boolean(saved.fields.otherCondoEnabled) || Boolean(state.fields.otherCondo.trim());
      state.fields.notes = String(saved.fields.notes || '').slice(0, 240);
    }

    if (typeof saved.allSauces === 'boolean') {
      state.allSauces = saved.allSauces;
    } else if (saved.fields && saved.fields.sauces) {
      // Compatibilidad con el formato anterior: "con todas las salsas".
      state.allSauces = true;
    }

    if (Array.isArray(saved.selectedSauces)) {
      state.selectedSauces = SAUCES.filter(name => saved.selectedSauces.includes(name));
    } else if (state.allSauces) {
      state.selectedSauces = [...SAUCES];
    }

    if (state.allSauces) {
      state.selectedSauces = [...SAUCES];
    }

    const savedHouseSauceQty = Math.floor(Number(saved.houseSauceQty));
    if (Number.isFinite(savedHouseSauceQty) && savedHouseSauceQty > 0) {
      state.houseSauceQty = Math.min(CONFIG.houseSauce.max, savedHouseSauceQty);
    }

    const savedStep = Number(saved.step);
    if ([1, 2, 3].includes(savedStep)) state.step = savedStep;

    // Si no quedan productos en el carrito, la salsa adicional vuelve a 0.
    if (totalUnits() === 0) state.houseSauceQty = 0;
  } catch (error) {
    /* Datos corruptos: empezamos de cero. */
  }
}

/* ---------- Toast ---------- */
let toastTimer = null;

function showToast(message, duration = 2000) {
  const toast = document.getElementById('toast');
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add('is-visible');

  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('is-visible');
  }, duration);
}

function bumpTotal() {
  const total = document.getElementById('barTotal');
  if (!total) return;

  total.classList.remove('is-bump');
  void total.offsetWidth;
  total.classList.add('is-bump');
}

/* ============================================================
   RENDER DEL MENÚ
   ============================================================ */
function qtyHTML(id, variant = '') {
  const product = PRODUCTS.get(id);
  const qty = state.cart[id] ? state.cart[id].qty : 0;
  const isMini = variant === 'mini';
  const name = escapeHTML(product ? product.name : 'producto');

  if (!qty) {
    if (isMini) {
      return `<button type="button" class="add-btn mini" data-add="${id}" aria-label="Agregar ${name}"><span aria-hidden="true">+</span></button>`;
    }
    return `<button type="button" class="add-btn" data-add="${id}" aria-label="Agregar ${name}"><span class="plus" aria-hidden="true">+</span><span>Agregar</span></button>`;
  }

  return `<div class="stepper${isMini ? ' mini' : ''}">
    <button type="button" class="step-btn${isMini ? ' mini' : ''}" data-dec="${id}" aria-label="Quitar uno de ${name}">−</button>
    <span class="step-qty${isMini ? ' mini' : ''}">${qty}</span>
    <button type="button" class="step-btn${isMini ? ' mini' : ''}" data-inc="${id}" aria-label="Agregar uno de ${name}">+</button>
  </div>`;
}

function addonSelectorHTML(product) {
  const { id } = product;
  const addons = getAddons(product);
  if (!addons.length) return '';

  return `<div class="addon-list">
    ${addons.map(addon => {
      const max = addon.max ?? 1;
      const short = escapeHTML(addon.short || addon.label);
      const labelId = `addon-label-${id}-${addon.id}`;
      return `<div class="addon-box" data-addon-box="${id}" data-addon-id="${addon.id}">
        <span class="addon-label" id="${labelId}">${escapeHTML(addon.label)} <b>(+${money(addon.price)} c/u, máx. ${max})</b></span>
        <div class="addon-stepper" role="group" aria-labelledby="${labelId}">
          <button type="button" class="addon-btn" data-addon-dec="${id}" data-addon-id="${addon.id}" aria-label="Quitar una adición de ${short}">−</button>
          <span class="addon-count" data-addon-count="${id}" data-addon-id="${addon.id}">0</span>
          <button type="button" class="addon-btn addon-btn-plus" data-addon-inc="${id}" data-addon-id="${addon.id}" aria-label="Agregar una adición de ${short}">+</button>
        </div>
      </div>`;
    }).join('')}
  </div>`;
}

function dishCardHTML(product) {
  return `<article class="dish-card" data-card="${product.id}">
    <div class="dish-art">
      ${product.tag ? `<span class="dish-tag">${escapeHTML(product.tag)}</span>` : ''}
      ${product.image ? `<img class="dish-photo" src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" loading="lazy" decoding="async" onerror="this.style.display='none'; this.nextElementSibling.hidden=false;">` : ''}
      <span class="dish-emoji" aria-hidden="true"${product.image ? ' hidden' : ''}>${product.emoji || '🍽️'}</span>
    </div>
    <div class="dish-body">
      <div class="dish-top">
        <h3 class="dish-name">${escapeHTML(product.name)}</h3>
        <span class="dish-price">${money(product.price)}</span>
      </div>
      <p class="dish-desc">${escapeHTML(product.desc)}</p>
      ${addonSelectorHTML(product)}
      <div class="dish-foot">
        <div class="qty-host" data-qty-host="${product.id}"></div>
      </div>
    </div>
  </article>`;
}

function renderFoodSections() {
  const root = document.getElementById('foodSections');
  if (!root) return;

  root.innerHTML = CONFIG.food.map(section => `
    <section class="menu-section" aria-labelledby="menu-${section.id}">
      <div class="menu-section-head">
        <h2 class="menu-title" id="menu-${section.id}">
          <span class="menu-emoji" aria-hidden="true">${section.emoji}</span>${escapeHTML(section.title)}
        </h2>
        <span class="menu-rule" aria-hidden="true"></span>
        <span class="menu-count">${section.items.length} opciones</span>
      </div>
      <div class="card-grid">
        ${section.items.map(dishCardHTML).join('')}
      </div>
      ${section.note ? `
      <p class="menu-note">
        <span class="menu-note-icon" aria-hidden="true">${section.note.emoji}</span>
        <span>${escapeHTML(section.note.text)}</span>
      </p>` : ''}
    </section>
  `).join('');
}

function renderDrinkGroups() {
  const root = document.getElementById('drinkGroups');
  if (!root) return;

  root.innerHTML = CONFIG.drinkGroups.map(group => `
    <section class="drink-group" aria-label="${escapeHTML(group.title)}">
      <div class="drink-group-head">
        <h3 class="drink-group-title">${escapeHTML(group.title)}</h3>
        <span class="drink-price-pill">${money(group.price)} c/u</span>
      </div>
      <div class="drink-grid">
        ${group.items.map(item => `
          <article class="drink-card" data-card="${item.id}">
            <span class="drink-icon" aria-hidden="true">${item.emoji || '🥤'}</span>
            <div class="drink-meta">
              <span class="drink-name">${escapeHTML(item.name)}</span>
              <span class="drink-price">${money(group.price)}</span>
            </div>
            <div class="qty-host mini" data-qty-host="${item.id}"></div>
          </article>
        `).join('')}
      </div>
    </section>
  `).join('');
}

function refreshCartUI() {
  document.querySelectorAll('[data-qty-host]').forEach(host => {
    const variant = host.classList.contains('mini') ? 'mini' : '';
    host.innerHTML = qtyHTML(host.dataset.qtyHost, variant);
  });

  document.querySelectorAll('[data-addon-box]').forEach(box => {
    const id = box.dataset.addonBox;
    const addonId = box.dataset.addonId;
    const product = PRODUCTS.get(id);
    const addon = getAddonDef(product, addonId);
    const max = addon ? addon.max ?? 1 : 1;
    const count = getAddonCount(id, addonId);

    box.classList.toggle('is-active', count > 0);
    box.querySelectorAll('[data-addon-dec]').forEach(btn => {
      btn.disabled = count <= 0;
    });
    box.querySelectorAll('[data-addon-inc]').forEach(btn => {
      btn.disabled = count >= max;
    });
    box.querySelectorAll('[data-addon-count]').forEach(el => {
      el.textContent = String(count);
    });
  });

  document.querySelectorAll('[data-card]').forEach(card => {
    const line = state.cart[card.dataset.card];
    card.classList.toggle('in-cart', Boolean(line && line.qty > 0));
  });

  renderHouseSauce();
  updateBar();
  persist();
}

/* ============================================================
   SALSA DE LA CASA ADICIONAL (PASO 3)
   ============================================================ */
function renderHouseSauce() {
  const qty = Math.max(0, Number(state.houseSauceQty) || 0);
  const subtotal = houseSauceSubtotal();

  const qtyEl = document.getElementById('houseSauceQty');
  const subtotalEl = document.getElementById('houseSauceSubtotal');
  const field = document.getElementById('houseSauceField');
  if (qtyEl) qtyEl.textContent = String(qty);
  if (subtotalEl) subtotalEl.textContent = money(subtotal);
  if (field) field.classList.toggle('is-active', qty > 0);

  document.querySelectorAll('[data-house-sauce-dec]').forEach(btn => {
    btn.disabled = qty <= 0;
  });
  document.querySelectorAll('[data-house-sauce-inc]').forEach(btn => {
    btn.disabled = qty >= CONFIG.houseSauce.max;
  });

  const ticketLine = document.getElementById('ticketHouseSauce');
  if (ticketLine) {
    ticketLine.hidden = qty <= 0;
    const label = document.getElementById('ticketHouseSauceLabel');
    const amount = document.getElementById('ticketHouseSauceAmount');
    if (label) label.textContent = `${CONFIG.houseSauce.name} adicional (x${qty}) —`;
    if (amount) amount.textContent = money(subtotal);
  }
}

function changeHouseSauce(delta) {
  const current = Math.max(0, Number(state.houseSauceQty) || 0);
  const next = Math.max(0, Math.min(CONFIG.houseSauce.max, current + delta));
  if (next === current) return;

  state.houseSauceQty = next;
  renderHouseSauce();
  updateBar();
  if (state.step === 3) renderSummary();
  persist();
  bumpTotal();
}

/* ============================================================
   SELECTOR DE SALSAS (PASO 3)
   ============================================================ */
function syncSaucesToggle() {
  const checkbox = document.getElementById('allSauces');
  if (!checkbox) return;
  checkbox.checked = Boolean(state.allSauces);
  const toggle = checkbox.closest('.sauces-toggle');
  if (toggle) toggle.classList.toggle('is-active', checkbox.checked);
}

function setSaucesPanelOpen(open) {
  const accordion = document.getElementById('saucesAccordion');
  const panel = document.getElementById('saucesPanel');
  if (!accordion || !panel) return;
  accordion.setAttribute('aria-expanded', String(Boolean(open)));
  panel.hidden = !open;
}

function renderSauces() {
  const grid = document.getElementById('saucesGrid');
  const picked = selectedSauceList();
  const field = document.querySelector('.sauces-field');
  const allCard = document.getElementById('saucesAllCard');
  const allStatus = document.getElementById('saucesAllStatus');
  const custom = document.getElementById('saucesCustom');
  const customStatus = document.getElementById('saucesStatus');

  if (grid && !grid.children.length) {
    grid.innerHTML = SAUCES.map(name => `
      <button type="button" class="sauce-chip" data-sauce="${escapeHTML(name)}" aria-pressed="false">
        <span class="sauce-chip-check" aria-hidden="true">✓</span>
        <span>${escapeHTML(name)}</span>
      </button>`).join('');
  }

  if (grid) {
    grid.querySelectorAll('.sauce-chip').forEach(chip => {
      const active = state.allSauces || state.selectedSauces.includes(chip.dataset.sauce);
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', String(active));
      chip.disabled = false;
    });
  }

  if (field) field.classList.toggle('is-custom', !state.allSauces);
  if (allCard) allCard.hidden = !state.allSauces;
  if (allStatus) {
    allStatus.textContent = `✅ Todas las salsas incluidas (${SAUCES.length}): ${SAUCES.join(', ')}`;
  }
  if (custom) {
    custom.hidden = state.allSauces;
    custom.classList.toggle('has-selection', picked.length > 0);
  }
  if (customStatus) {
    customStatus.textContent = picked.length
      ? `Salsas seleccionadas (${picked.length}): ${picked.join(', ')}`
      : '⚠️ Sin salsas seleccionadas';
    customStatus.classList.toggle('is-warning', picked.length === 0);
  }

  if (state.allSauces) setSaucesPanelOpen(false);

  const label = document.getElementById('saucesAccordionLabel');
  if (label) {
    if (state.allSauces) label.textContent = `Todas las salsas (${SAUCES.length})`;
    else label.textContent = picked.length
      ? `Salsas seleccionadas (${picked.length} de ${SAUCES.length})`
      : 'Elegir salsas manualmente';
  }
}

function renderLocation() {
  const locEl = document.getElementById('ticketLocation');
  const labelEl = document.getElementById('ticketLocationLabel');
  const valueEl = document.getElementById('ticketLocationValue');
  if (!locEl || !labelEl || !valueEl) return;

  const house = String(state.fields.house || '').trim();
  const other = String(state.fields.otherCondo || '').trim();

  locEl.classList.remove('is-external', 'is-internal');

  if (isOtherCondo()) {
    locEl.hidden = false;
    locEl.classList.add('is-external');
    labelEl.textContent = 'Ubicación:';
    valueEl.textContent = `Otro condominio cercano - ${other || '(por confirmar)'} (Costo adicional de domicilio)`;
  } else if (house) {
    locEl.hidden = false;
    locEl.classList.add('is-internal');
    labelEl.textContent = 'Ubicación:';
    valueEl.textContent = `Sun Village - ${house}`;
  } else {
    locEl.hidden = true;
    labelEl.textContent = '';
    valueEl.textContent = '';
  }
}

function renderExternalCondo() {
  const checkbox = document.getElementById('otherCondoEnabled');
  const field = document.getElementById('otherCondoField');
  const input = document.getElementById('otherCondo');
  const box = document.getElementById('externalCondoBox');
  const warning = document.getElementById('externalCondoWarning');
  const enabled = Boolean(state.fields.otherCondoEnabled);
  const hasText = Boolean(String(state.fields.otherCondo || '').trim());

  if (checkbox) checkbox.checked = enabled;
  if (field) field.hidden = !enabled;
  if (input) input.disabled = !enabled;
  if (box) box.classList.toggle('is-active', enabled);
  if (warning) warning.hidden = !(enabled || hasText);
  renderLocation();
}

/* ============================================================
   RESUMEN / TICKET
   ============================================================ */
function renderSummary() {
  const list = document.getElementById('summaryList');
  const totalEl = document.getElementById('summaryTotal');
  const dateEl = document.getElementById('summaryDate');
  const saucesEl = document.getElementById('summarySauces');
  if (!list || !totalEl) return;

  const entries = cartEntries();
  renderHouseSauce();
  renderLocation();

  if (saucesEl) {
    saucesEl.hidden = !entries.length;
    const info = sauceTicketInfo();
    const saucesLabel = saucesEl.querySelector('.ticket-sauces-label');
    const saucesValue = saucesEl.querySelector('.ticket-sauces-value');
    if (saucesLabel) saucesLabel.textContent = info.label;
    if (saucesValue) saucesValue.textContent = info.value;
    saucesEl.classList.remove('is-all', 'is-custom', 'is-none');
    saucesEl.classList.add(`is-${info.mode}`);
  }

  if (dateEl) {
    dateEl.textContent = new Date().toLocaleString('es-CO', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  if (!entries.length) {
    list.innerHTML = `<div class="empty-ticket">
      <span class="empty-emoji" aria-hidden="true">🍽️</span>
      <p>Tu ticket está vacío.<br>Vuelve al menú y agrega algo delicioso.</p>
      <button type="button" class="btn btn-ghost" data-goto="1">Ver el menú</button>
    </div>`;
    totalEl.textContent = money(0);
    return;
  }

  list.innerHTML = entries.map(entry => {
    const { id, product, line, qty, unit } = entry;
    const addonText = addonSummaryText(product, line);
    const addonTag = addonText
      ? `<span class="ticket-addon">(${escapeHTML(addonText)})</span>`
      : '';

    return `<div class="ticket-line">
      <div class="ticket-line-main">
        <p class="ticket-name">${escapeHTML(product.name)} ${addonTag}</p>
        <span class="ticket-unit">${money(unit)} c/u</span>
      </div>
      <div class="ticket-controls">
        <button type="button" data-dec="${id}" aria-label="Quitar uno de ${escapeHTML(product.name)}">−</button>
        <span>${qty}</span>
        <button type="button" data-inc="${id}" aria-label="Agregar uno de ${escapeHTML(product.name)}">+</button>
      </div>
      <span class="ticket-amount">${money(entry.subtotal)}</span>
    </div>`;
  }).join('');

  totalEl.textContent = money(cartTotal());
}

/* ============================================================
   BARRA INFERIOR Y NAVEGACIÓN
   ============================================================ */
const WHATSAPP_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.9-4.45 9.9-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm0 18.15h-.01c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.83 2.42a8.2 8.2 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.23 8.23zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.11-.22-.17-.47-.29z"/></svg>`;

function updateBar() {
  const totalEl = document.getElementById('barTotal');
  const countEl = document.getElementById('barCount');
  const cta = document.getElementById('barCta');
  const secondary = document.getElementById('barSecondary');
  if (!totalEl || !cta || !secondary) return;

  const units = totalUnits();
  totalEl.textContent = money(cartTotal());
  if (countEl) {
    countEl.textContent = units === 0
      ? 'Sin productos'
      : `${units} ${units === 1 ? 'producto' : 'productos'}`;
  }

  if (state.step === 1) {
    cta.innerHTML = 'Continuar a bebidas <span class="cta-arrow" aria-hidden="true">→</span>';
    cta.classList.remove('is-whatsapp');
    secondary.hidden = true;
    return;
  }

  if (state.step === 2) {
    cta.innerHTML = 'Ir al resumen <span aria-hidden="true">→</span>';
    cta.classList.remove('is-whatsapp');
    secondary.hidden = false;
    secondary.setAttribute('aria-label', 'Volver al paso anterior');
    secondary.innerHTML = '<span aria-hidden="true">←</span><span class="bar-secondary-label">Volver</span>';
    return;
  }

  cta.innerHTML = `${WHATSAPP_ICON}<span>Enviar por WhatsApp</span>`;
  cta.classList.add('is-whatsapp');
  secondary.hidden = false;
  secondary.setAttribute('aria-label', 'Editar pedido');
  secondary.innerHTML = '<span aria-hidden="true">←</span><span class="bar-secondary-label">Editar pedido</span>';
}

function goToStep(step, options = {}) {
  const target = Number(step);
  if (![1, 2, 3].includes(target)) return;

  if (target > 1 && totalUnits() === 0) {
    showToast('Agrega al menos un producto para continuar.', 2200);
    return;
  }

  state.step = target;

  document.querySelectorAll('[data-step-panel]').forEach(panel => {
    const active = Number(panel.dataset.stepPanel) === target;
    panel.classList.toggle('is-active', active);
    panel.setAttribute('aria-hidden', String(!active));
  });

  document.querySelectorAll('.step-chip').forEach(chip => {
    const chipStep = Number(chip.dataset.goto);
    chip.classList.toggle('is-active', chipStep === target);
    chip.classList.toggle('is-done', chipStep < target);
    if (chipStep === target) chip.setAttribute('aria-current', 'step');
    else chip.removeAttribute('aria-current');
  });

  if (target === 3) renderSummary();

  updateBar();
  persist();

  if (!options.silent) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

/* ============================================================
   CARRITO
   ============================================================ */
function addProduct(id) {
  const product = PRODUCTS.get(id);
  if (!product) return;

  const existing = state.cart[id];
  if (existing) {
    existing.qty = Math.min(99, existing.qty + 1);
  } else {
    state.cart[id] = {
      qty: 1,
      ...normalizeAddonOptions(product, state.options[id])
    };
  }

  if (getAddons(product).length) {
    state.options[id] = normalizeAddonOptions(product, state.cart[id]);
  }

  refreshCartUI();
  if (state.step === 3) renderSummary();
  bumpTotal();
  showToast(`${product.name} agregado`, 1500);
}

function changeQty(id, delta) {
  const line = state.cart[id];
  if (!line) {
    if (delta > 0) addProduct(id);
    return;
  }

  line.qty = Math.max(0, Math.min(99, line.qty + delta));

  if (line.qty === 0) {
    const product = PRODUCTS.get(id);
    state.options[id] = normalizeAddonOptions(product, line);
    delete state.cart[id];
  }

  // Si el carrito queda vacío, la salsa adicional se reinicia a 0.
  if (totalUnits() === 0) state.houseSauceQty = 0;

  refreshCartUI();
  if (state.step === 3) renderSummary();
  bumpTotal();
}

function changeAddon(id, addonId, delta) {
  const product = PRODUCTS.get(id);
  const addon = getAddonDef(product, addonId);
  if (!product || !addon) return;

  const max = addon.max ?? 1;
  const current = getAddonCount(id, addonId);
  const next = Math.max(0, Math.min(max, current + delta));
  if (next === current) return;

  if (!state.options[id] || typeof state.options[id] !== 'object') {
    state.options[id] = normalizeAddonOptions(product, state.options[id]);
  }
  state.options[id][addonId] = next;
  if (state.cart[id]) {
    state.cart[id] = {
      ...state.cart[id],
      ...normalizeAddonOptions(product, state.cart[id]),
      [addonId]: next
    };
  }

  refreshCartUI();
  if (state.step === 3) renderSummary();
  bumpTotal();

  if (next === 0) {
    showToast(`${addon.label} retirada.`, 1500);
  } else {
    showToast(`${addon.label} x${next} (+${money(next * addon.price)})`, 1600);
  }
}

/* ============================================================
   WHATSAPP
   ============================================================ */
function buildOrderMessage(entries) {
  const lines = [];
  const units = entries.reduce((sum, entry) => sum + entry.qty, 0);

  lines.push(`*${CONFIG.brand.name.toUpperCase()}*`);
  lines.push(`_${CONFIG.brand.tagline}_`);
  lines.push('');
  lines.push('*NUEVO PEDIDO*');
  lines.push('------------------------------');

  entries.forEach(entry => {
    const addonText = addonSummaryText(entry.product, entry.line);
    const extra = addonText ? ` (${addonText})` : '';
    lines.push(`• ${entry.qty} x ${entry.product.name}${extra}`);
    lines.push(`   ${money(entry.unit)} c/u  =  ${money(entry.subtotal)}`);
  });

  lines.push('------------------------------');
  lines.push(`*TOTAL: ${money(cartTotal())} ${CONFIG.currency}*`);
  lines.push(`Unidades: ${units}`);

  const house = String(state.fields.house || '').trim();
  const otherCondo = String(state.fields.otherCondo || '').trim();
  if (isOtherCondo()) {
    lines.push(`*Ubicación:* Otro condominio cercano - ${otherCondo || '(por confirmar)'} (Costo adicional de domicilio)`);
    if (house) {
      lines.push(`*Casa (Sun Village):* ${house}`);
    }
  } else if (house) {
    lines.push(`*Ubicación:* Casa (Sun Village) - ${house}`);
  } else {
    lines.push('*Ubicación:* Sun Village (casa por confirmar)');
  }

  lines.push(sauceTicketInfo().whatsapp);

  if (state.houseSauceQty > 0) {
    lines.push(`*Salsa de la casa extra:* ${CONFIG.houseSauce.name} x${state.houseSauceQty} — ${money(houseSauceSubtotal())}`);
  }

  if (state.fields.notes) {
    lines.push(`*Notas:* ${state.fields.notes}`);
  }

  lines.push('');
  lines.push(`Tiempo aprox. de preparación: ${CONFIG.prepTime.min} a ${CONFIG.prepTime.max} minutos como máximo.`);
  lines.push('¡Gracias por tu pedido! 🔥🍔');

  return lines.join('\n');
}

function sendWhatsApp() {
  const houseEl = document.getElementById('house');
  const otherCondoEl = document.getElementById('otherCondo');
  const otherCondoEnabledEl = document.getElementById('otherCondoEnabled');
  const notesEl = document.getElementById('notes');
  const saucesEl = document.getElementById('allSauces');

  state.fields.house = houseEl ? houseEl.value.trim().slice(0, 40) : state.fields.house;
  state.fields.otherCondo = otherCondoEl ? otherCondoEl.value.trim().slice(0, 80) : state.fields.otherCondo;
  if (otherCondoEnabledEl) {
    state.fields.otherCondoEnabled = Boolean(otherCondoEnabledEl.checked);
  }
  state.fields.notes = notesEl ? notesEl.value.trim().slice(0, 240) : state.fields.notes;
  if (saucesEl) {
    state.allSauces = Boolean(saucesEl.checked);
    if (state.allSauces) state.selectedSauces = [...SAUCES];
  }
  persist();

  const entries = cartEntries();

  if (!entries.length) {
    showToast('Tu pedido está vacío. Elige algo delicioso primero.', 2400);
    goToStep(1);
    return;
  }

  const url = `https://wa.me/${CONFIG.whatsapp.number}?text=${encodeURIComponent(buildOrderMessage(entries))}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  showToast('Abriendo WhatsApp con tu pedido…', 2200);
}

/* ============================================================
   EVENTOS
   ============================================================ */
function handleDocumentClick(event) {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;

  const jump = target.closest('[data-goto]');
  if (jump) {
    goToStep(jump.dataset.goto);
    return;
  }

  const houseSauceInc = target.closest('[data-house-sauce-inc]');
  if (houseSauceInc) {
    changeHouseSauce(1);
    return;
  }

  const houseSauceDec = target.closest('[data-house-sauce-dec]');
  if (houseSauceDec) {
    changeHouseSauce(-1);
    return;
  }

  const addonInc = target.closest('[data-addon-inc]');
  if (addonInc) {
    changeAddon(addonInc.dataset.addonInc, addonInc.dataset.addonId, 1);
    return;
  }

  const addonDec = target.closest('[data-addon-dec]');
  if (addonDec) {
    changeAddon(addonDec.dataset.addonDec, addonDec.dataset.addonId, -1);
    return;
  }

  const add = target.closest('[data-add]');
  if (add) {
    addProduct(add.dataset.add);
    return;
  }

  const inc = target.closest('[data-inc]');
  if (inc) {
    changeQty(inc.dataset.inc, 1);
    return;
  }

  const dec = target.closest('[data-dec]');
  if (dec) {
    changeQty(dec.dataset.dec, -1);
  }
}

function bindEvents() {
  document.addEventListener('click', handleDocumentClick);

  const barCta = document.getElementById('barCta');
  const barSecondary = document.getElementById('barSecondary');
  const sendBtn = document.getElementById('sendWhatsapp');
  const house = document.getElementById('house');
  const otherCondo = document.getElementById('otherCondo');
  const otherCondoEnabled = document.getElementById('otherCondoEnabled');
  const notes = document.getElementById('notes');
  const sauces = document.getElementById('allSauces');

  if (barCta) {
    barCta.addEventListener('click', () => {
      if (state.step === 1) goToStep(2);
      else if (state.step === 2) goToStep(3);
      else sendWhatsApp();
    });
  }

  if (barSecondary) {
    barSecondary.addEventListener('click', () => {
      if (state.step === 2) goToStep(1);
      else if (state.step === 3) goToStep(2);
    });
  }

  if (sendBtn) sendBtn.addEventListener('click', sendWhatsApp);

  if (house) {
    house.addEventListener('input', () => {
      state.fields.house = house.value.slice(0, 40);
      renderLocation();
      persist();
    });
  }

  if (otherCondoEnabled) {
    otherCondoEnabled.addEventListener('change', () => {
      state.fields.otherCondoEnabled = Boolean(otherCondoEnabled.checked);
      if (!state.fields.otherCondoEnabled) {
        state.fields.otherCondo = '';
        if (otherCondo) otherCondo.value = '';
      }
      renderExternalCondo();
      persist();
      if (state.fields.otherCondoEnabled && otherCondo) otherCondo.focus();
    });
  }

  if (otherCondo) {
    otherCondo.addEventListener('input', () => {
      state.fields.otherCondo = otherCondo.value.slice(0, 80);
      renderExternalCondo();
      persist();
    });
  }

  if (notes) {
    notes.addEventListener('input', () => {
      state.fields.notes = notes.value.slice(0, 240);
      persist();
    });
  }

  if (sauces) {
    sauces.addEventListener('change', () => {
      state.allSauces = sauces.checked;
      if (state.allSauces) {
        state.selectedSauces = [...SAUCES];
      } else {
        // Al pasar a selección manual se conservan todas marcadas para quitar las que no se quieran.
        if (!state.selectedSauces.length) state.selectedSauces = [...SAUCES];
      }
      syncSaucesToggle();
      renderSauces();
      setSaucesPanelOpen(!state.allSauces);
      persist();
      if (state.step === 3) renderSummary();
    });
  }

  const customizeSaucesBtn = document.getElementById('customizeSaucesBtn');
  if (customizeSaucesBtn) {
    customizeSaucesBtn.addEventListener('click', () => {
      state.allSauces = false;
      if (!state.selectedSauces.length) state.selectedSauces = [...SAUCES];
      syncSaucesToggle();
      renderSauces();
      setSaucesPanelOpen(true);
      persist();
      if (state.step === 3) renderSummary();
    });
  }

  const saucesAccordion = document.getElementById('saucesAccordion');
  const saucesPanel = document.getElementById('saucesPanel');
  if (saucesAccordion && saucesPanel) {
    saucesAccordion.addEventListener('click', () => {
      const expanded = saucesAccordion.getAttribute('aria-expanded') === 'true';
      setSaucesPanelOpen(!expanded);
    });
  }

  const saucesGrid = document.getElementById('saucesGrid');
  if (saucesGrid) {
    saucesGrid.addEventListener('click', event => {
      const chip = event.target instanceof Element ? event.target.closest('.sauce-chip') : null;
      if (!chip) return;
      const name = chip.dataset.sauce;
      if (!SAUCES.includes(name)) return;

      let next;
      if (state.allSauces) {
        // Al tocar un chip estando en "Todas", se pasa a selección personalizada quitando ese chip.
        next = SAUCES.filter(sauce => sauce !== name);
      } else if (state.selectedSauces.includes(name)) {
        next = state.selectedSauces.filter(sauce => sauce !== name);
      } else {
        next = SAUCES.filter(sauce => sauce === name || state.selectedSauces.includes(sauce));
      }

      state.allSauces = next.length === SAUCES.length;
      state.selectedSauces = next;

      syncSaucesToggle();
      renderSauces();
      persist();
      if (state.step === 3) renderSummary();
    });
  }
}

/* ============================================================
   INICIALIZACIÓN
   ============================================================ */
function restoreFieldValues() {
  const house = document.getElementById('house');
  const otherCondo = document.getElementById('otherCondo');
  const notes = document.getElementById('notes');
  if (house) house.value = state.fields.house;
  if (otherCondo) otherCondo.value = state.fields.otherCondo;
  if (notes) notes.value = state.fields.notes;
  renderExternalCondo();
  syncSaucesToggle();
  renderSauces();
  if (!state.allSauces) setSaucesPanelOpen(true);
  renderHouseSauce();
  renderLocation();
}

function updateContactLinks() {
  document.querySelectorAll('[data-wa-link]').forEach(link => {
    link.href = `https://wa.me/${CONFIG.whatsapp.number}?text=${encodeURIComponent('¡Hola Parrilla Sun Village! Quiero hacer un pedido 🍔🔥')}`;
  });

  document.querySelectorAll('[data-wa-number]').forEach(el => {
    el.textContent = CONFIG.whatsapp.display;
  });
}

function init() {
  restoreState();

  if (state.step > 1 && totalUnits() === 0) {
    state.step = 1;
  }

  renderFoodSections();
  renderDrinkGroups();
  restoreFieldValues();
  updateContactLinks();
  bindEvents();
  refreshCartUI();
  goToStep(state.step, { silent: true });
}

init();
