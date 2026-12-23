// Interface de Dreep (site web, installable comme application Windows).
// Règle du projet : cette application ne se connecte JAMAIS à Vinted.
// Elle prépare le travail, l'utilisateur copie-colle lui-même.

const $ = (id) => document.getElementById(id);

// ---------- Communication avec le serveur ----------
async function post(url, payload) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Erreur ' + response.status);
  return data;
}

const api = {
  status: () => fetch('/api/status').then((r) => r.json()),
  saveKey: (key) => post('/api/key', { key }),
  analyzePhotos: (payload) => post('/api/analyze', payload),
  generateListing: (payload) => post('/api/listing', payload),
  generateReply: (payload) => post('/api/reply', payload)
};

// Petit utilitaire pour créer des éléments sans risque d'injection HTML
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') el.className = value;
    else if (key === 'text') el.textContent = value;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value);
  }
  for (const child of children) {
    if (child == null) continue;
    el.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return el;
}

function setStatus(el, message, isError = false) {
  el.textContent = message;
  el.classList.toggle('error', isError);
}

function friendlyError(error) {
  const message = String(error && error.message ? error.message : error);
  if (message.includes('NO_KEY')) {
    return 'Aucune clé d\'API. Va dans Réglages pour en ajouter une, ou utilise le modèle simple.';
  }
  // Electron préfixe les erreurs : on enlève le bruit technique
  return message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
}

// ---------- Navigation ----------
document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    btn.classList.add('active');
    $('view-' + btn.dataset.view).classList.add('active');
  });
});

// ---------- Copier ----------
document.querySelectorAll('.copy').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const text = $(btn.dataset.target).textContent;
    await navigator.clipboard.writeText(text);
    const old = btn.textContent;
    btn.textContent = 'Copié !';
    setTimeout(() => (btn.textContent = old), 1200);
  });
});

// =====================================================
// ANNONCES
// =====================================================
const MAX_PHOTOS = 5;
let photos = []; // { mediaType, data, preview }

function resizeImage(file, maxSize = 1024) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      URL.revokeObjectURL(url);
      resolve({ mediaType: 'image/jpeg', data: dataUrl.split(',')[1], preview: dataUrl });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Image illisible : ' + file.name));
    };
    img.src = url;
  });
}

function renderPreviews() {
  const box = $('previews');
  box.replaceChildren();
  photos.forEach((photo, index) => {
    box.append(
      h('div', { class: 'thumb' },
        h('img', { src: photo.preview, alt: 'photo ' + (index + 1) }),
        h('button', {
          title: 'Retirer',
          onclick: () => {
            photos.splice(index, 1);
            renderPreviews();
            scheduleAnalysis();
          }
        }, '×')
      )
    );
  });
}

async function addFiles(fileList) {
  const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
  for (const file of files) {
    if (photos.length >= MAX_PHOTOS) break;
    try {
      photos.push(await resizeImage(file));
    } catch (error) {
      setStatus($('listing-status'), error.message, true);
    }
  }
  renderPreviews();
  scheduleAnalysis();
}

const dropzone = $('dropzone');
dropzone.addEventListener('click', () => $('file-input').click());
$('file-input').addEventListener('change', (e) => {
  addFiles(e.target.files);
  e.target.value = '';
});
['dragenter', 'dragover'].forEach((type) =>
  dropzone.addEventListener(type, (e) => {
    e.preventDefault();
    dropzone.classList.add('over');
  })
);
['dragleave', 'drop'].forEach((type) =>
  dropzone.addEventListener(type, (e) => {
    e.preventDefault();
    dropzone.classList.remove('over');
  })
);
dropzone.addEventListener('drop', (e) => addFiles(e.dataTransfer.files));

// Empêche Electron d'ouvrir une photo lâchée en dehors de la zone
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => e.preventDefault());

// ---------- Formulaire d'annonce (listes de choix) ----------
const V = window.VINTED;
const form = { category: [], brand: '', size: '', color: '', color2: '', condition: 'Très bon état', material: '', notes: '' };
const suggestions = {}; // proposé par l'IA d'après les photos : { category, brand, size, colors, material, condition }

const makeOption = (value, label = value) => h('option', { value, text: label });

function fillSelect(select, values, placeholder, selected = '') {
  select.replaceChildren(makeOption('', placeholder), ...values.map((v) => makeOption(v)));
  select.value = values.includes(selected) ? selected : '';
}

// Catégorie : des listes qui s'enchaînent (Rayon, puis catégorie, puis type...)
function renderCategorySelects() {
  const box = $('cat-selects');
  box.replaceChildren();
  let node = V.CATEGORIES;
  for (let level = 0; node; level++) {
    const select = h('select', {
      'aria-label': 'Catégorie niveau ' + (level + 1),
      onchange: (e) => {
        form.category = form.category.slice(0, level);
        if (e.target.value) form.category[level] = e.target.value;
        renderCategorySelects();
        refreshSizes();
        renderSuggestions();
      }
    });
    fillSelect(select, Object.keys(node), level === 0 ? 'Rayon…' : 'Choisir…', form.category[level] || '');
    box.append(select);
    const chosen = form.category[level];
    if (!chosen) break;
    node = node[chosen]; // null quand on arrive à une catégorie finale
  }
}

// La liste des tailles dépend de la catégorie choisie
function refreshSizes() {
  const select = $('f-size');
  const sizes = V.sizesFor(form.category);
  if (!sizes.includes(form.size)) form.size = '';
  fillSelect(select, sizes, sizes.length ? 'Choisir…' : 'Choisis d\'abord une catégorie', form.size);
  select.disabled = sizes.length === 0;
}

function setupForm() {
  $('brand-list').replaceChildren(...V.BRANDS.map((b) => h('option', { value: b })));
  fillSelect($('f-condition'), V.CONDITIONS, 'Choisir…', form.condition);
  fillSelect($('f-color'), V.COLORS, 'Choisir…');
  fillSelect($('f-color2'), V.COLORS, 'Aucune');
  fillSelect($('f-material'), V.MATERIALS, 'Choisir…');
  renderCategorySelects();
  refreshSizes();

  $('f-brand').addEventListener('input', (e) => { form.brand = e.target.value.trim(); renderSuggestions(); });
  $('f-size').addEventListener('change', (e) => { form.size = e.target.value; renderSuggestions(); });
  $('f-condition').addEventListener('change', (e) => { form.condition = e.target.value; renderSuggestions(); });
  $('f-color').addEventListener('change', (e) => { form.color = e.target.value; renderSuggestions(); });
  $('f-color2').addEventListener('change', (e) => { form.color2 = e.target.value; });
  $('f-material').addEventListener('change', (e) => { form.material = e.target.value; renderSuggestions(); });
  $('f-notes').addEventListener('input', (e) => { form.notes = e.target.value.trim(); });
}

// ---------- Cases "Suggéré" ----------
const sameList = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

function applyCategory(path) {
  form.category = [...path];
  renderCategorySelects();
  refreshSizes();
}

const SUGGEST_FIELDS = {
  category: {
    label: (v) => v.join(' › '),
    done: (v) => sameList(form.category, v),
    apply: (v) => applyCategory(v)
  },
  brand: {
    label: (v) => v,
    done: (v) => form.brand.toLowerCase() === v.toLowerCase(),
    apply: (v) => { form.brand = v; $('f-brand').value = v; }
  },
  size: {
    label: (v) => v,
    done: (v) => form.size === v,
    apply: (v) => {
      // Si aucune catégorie n'est choisie, on applique d'abord celle qui est suggérée
      if (form.category.length === 0 && suggestions.category) applyCategory(suggestions.category);
      if (V.sizesFor(form.category).includes(v)) { form.size = v; $('f-size').value = v; }
    }
  },
  condition: {
    label: (v) => v,
    done: (v) => form.condition === v,
    apply: (v) => { form.condition = v; $('f-condition').value = v; }
  },
  colors: {
    slot: 'color',
    label: (v) => v.join(' + '),
    done: (v) => form.color === v[0] && form.color2 === (v[1] || ''),
    apply: (v) => {
      form.color = v[0]; form.color2 = v[1] || '';
      $('f-color').value = form.color; $('f-color2').value = form.color2;
    }
  },
  material: {
    label: (v) => v,
    done: (v) => form.material === v,
    apply: (v) => { form.material = v; $('f-material').value = v; }
  }
};

function renderSuggestions() {
  for (const [key, def] of Object.entries(SUGGEST_FIELDS)) {
    const box = $('sg-' + (def.slot || key));
    const value = suggestions[key];
    if (!value || (Array.isArray(value) && value.length === 0)) {
      box.classList.add('hidden');
      box.replaceChildren();
      continue;
    }
    const done = def.done(value);
    box.classList.remove('hidden');
    box.classList.toggle('done', done);
    box.replaceChildren(
      h('span', { class: 'tag', text: '✨ Suggéré :' }),
      h('b', { text: def.label(value) }),
      done
        ? h('span', { text: '✓ choisi' })
        : h('button', { type: 'button', onclick: () => { def.apply(value); renderSuggestions(); } }, 'Utiliser')
    );
  }
}

function clearSuggestions() {
  for (const key of Object.keys(suggestions)) delete suggestions[key];
  renderSuggestions();
}

// ---------- Analyse automatique des photos ----------
let analysisTimer = null;
let analysisToken = 0;

function scheduleAnalysis() {
  clearTimeout(analysisTimer);
  const token = ++analysisToken; // une analyse plus récente rend les anciennes inutiles
  if (photos.length === 0) {
    // Sans photo, aucune suggestion
    clearSuggestions();
    setStatus($('analysis-status'), '');
    return;
  }
  setStatus($('analysis-status'), 'Analyse des photos…');
  analysisTimer = setTimeout(() => runAnalysis(token), 900);
}

async function runAnalysis(token) {
  try {
    const images = photos.map(({ mediaType, data }) => ({ mediaType, data }));
    const result = await api.analyzePhotos({ images });
    if (token !== analysisToken) return;
    clearSuggestions();
    if (result.categorie) suggestions.category = result.categorie;
    if (result.marque) suggestions.brand = result.marque;
    if (result.taille) suggestions.size = result.taille;
    if (result.couleurs) suggestions.colors = result.couleurs;
    if (result.matiere) suggestions.material = result.matiere;
    if (result.etat) suggestions.condition = result.etat;
    renderSuggestions();
    const found = Object.keys(suggestions).length;
    setStatus($('analysis-status'), found
      ? 'Suggestions prêtes : clique sur « Utiliser » pour les appliquer.'
      : 'Je n\'ai rien pu déduire avec certitude de ces photos : remplis les champs toi-même.');
  } catch (error) {
    if (token !== analysisToken) return;
    clearSuggestions();
    setStatus($('analysis-status'), friendlyError(error), true);
  }
}

// ---------- Générer l'annonce ----------
function readListingInfo() {
  return {
    category: form.category.join(' > '),
    brand: form.brand,
    size: form.size,
    color: [form.color, form.color2].filter(Boolean).join(' / '),
    material: form.material,
    condition: form.condition,
    notes: form.notes
  };
}

function showListing(result) {
  $('r-title').textContent = result.titre || '';
  $('r-desc').textContent = result.description || '';
  $('r-cat').textContent = result.categorie || '—';
  $('r-tags').textContent = (result.motsCles || []).join(', ');

  const checks = result.aVerifier || [];
  const list = $('r-check');
  list.replaceChildren(...checks.map((item) => h('li', { text: item })));
  $('r-check-block').classList.toggle('hidden', checks.length === 0);

  $('listing-result').classList.remove('hidden');
}

$('btn-generate').addEventListener('click', async () => {
  if (photos.length === 0 && form.category.length === 0) {
    setStatus($('listing-status'), 'Ajoute au moins une photo ou choisis une catégorie.', true);
    return;
  }
  const button = $('btn-generate');
  button.disabled = true;
  setStatus($('listing-status'), 'L\'IA rédige ton annonce…');
  try {
    const images = photos.map(({ mediaType, data }) => ({ mediaType, data }));
    const result = await api.generateListing({ images, info: readListingInfo(), style: writing });
    showListing(result);
    setStatus($('listing-status'), 'Annonce prête. Relis-la avant de la publier.');
  } catch (error) {
    setStatus($('listing-status'), friendlyError(error), true);
  } finally {
    button.disabled = false;
  }
});

// ---------- Style d'écriture ----------
const WRITING_KEY = 'dreep-writing';
const LENGTHS = [
  { id: 'simple', title: 'Simple', text: 'Court et direct : l\'essentiel en quelques lignes' },
  { id: 'longue', title: 'Longue', text: 'Texte rédigé et chaleureux pour rassurer l\'acheteur' },
  { id: 'detaillee', title: 'Détaillée', text: 'Fiche structurée : caractéristiques, état, défauts, envoi' }
];
const ADDONS = [
  { id: 'emojis', title: 'Avec des émojis', text: 'Quelques émojis pour une annonce plus vivante' },
  { id: 'hashtags', title: 'Avec des #', text: 'Hashtags à la fin pour être mieux trouvé' }
];
let writing = { length: 'simple', emojis: false, hashtags: false };

// Exemple utilisé pour l'aperçu
const SAMPLE = { type: 'Jean slim', brand: 'Levi\'s', size: 'M', color: 'Bleu', material: 'Denim', condition: 'Très bon état', notes: '' };

const slug = (text) => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');

// Annonce "modèle" sans IA, qui respecte le style choisi (sert aussi à l'aperçu)
function buildTemplate(info, w) {
  const em = (emoji) => (w.emojis ? emoji + ' ' : '');
  const brand = info.brand ? ' ' + info.brand : '';
  const sizePart = info.size ? ', taille ' + info.size : '';
  const state = info.condition.toLowerCase();
  const aVerifier = ['Ce texte est un modèle simple : relis-le et complète-le (mesures, matière exacte).'];
  let lines;

  if (w.length === 'simple') {
    lines = [
      `${em('👕')}${info.type}${brand}${sizePart}${info.color ? ', ' + info.color.toLowerCase() : ''}.`,
      `${em('✨')}État : ${state}.`,
      info.notes ? `${em('📝')}${info.notes}.` : null,
      `${em('📦')}Envoi rapide et soigné.`
    ];
  } else if (w.length === 'longue') {
    lines = [
      `${em('👕')}Je vends : ${info.type}${brand}${sizePart}${info.color ? ', ' + info.color.toLowerCase() : ''}${info.material ? ', matière : ' + info.material.toLowerCase() : ''}.`,
      '',
      `${em('✨')}L'article est en ${state}.${info.notes ? ' ' + info.notes + '.' : ''}`,
      '',
      `${em('📦')}Je l'envoie rapidement et avec soin. Tu peux me demander plus de photos ou des mesures, et je fais volontiers un lot pour économiser sur les frais de port.`,
      '',
      `${em('💚')}N'hésite pas à me poser tes questions !`
    ];
  } else {
    lines = [
      `${em('📌')}DESCRIPTION`,
      `${info.type}${brand}${sizePart}.`,
      '',
      `${em('📋')}CARACTÉRISTIQUES`,
      info.brand ? `- Marque : ${info.brand}` : null,
      info.size ? `- Taille : ${info.size}` : null,
      info.color ? `- Couleur : ${info.color}` : null,
      info.material ? `- Matière : ${info.material}` : null,
      `- État : ${info.condition}`,
      '',
      `${em('📏')}MESURES`,
      'À compléter (largeur, longueur…)',
      '',
      `${em('🔍')}DÉFAUTS`,
      info.notes ? info.notes + '.' : 'À préciser',
      '',
      `${em('📦')}ENVOI`,
      'Envoi rapide et soigné, lot possible pour économiser sur les frais de port.'
    ];
    aVerifier.push('Complète les rubriques « Mesures » et « Défauts ».');
  }

  if (w.hashtags) {
    const tags = [...new Set(
      [info.type, info.brand, info.color && info.color.split(' / ')[0], info.material, info.size && 'taille' + info.size, 'secondemain']
        .filter(Boolean).map(slug).filter(Boolean)
    )].slice(0, 8);
    lines.push('', tags.map((t) => '#' + t).join(' '));
  }

  const colors = info.color || '';
  return {
    titre: [info.type, info.brand, info.size ? 'taille ' + info.size : '', colors].filter(Boolean).join(' '),
    description: lines.filter((l) => l !== null).join('\n'),
    motsCles: [info.type, info.brand, colors].filter(Boolean),
    aVerifier
  };
}

function loadWriting() {
  try {
    const saved = JSON.parse(localStorage.getItem(WRITING_KEY));
    if (saved && LENGTHS.some((l) => l.id === saved.length)) {
      writing = { length: saved.length, emojis: !!saved.emojis, hashtags: !!saved.hashtags };
      return true;
    }
  } catch { /* stockage indisponible : on affichera l'écran de bienvenue */ }
  return false;
}

function saveWriting() {
  try { localStorage.setItem(WRITING_KEY, JSON.stringify(writing)); } catch { /* pas grave */ }
}

function setWriting(patch) {
  writing = { ...writing, ...patch };
  saveWriting();
  renderWritingPickers();
}

function styleChip(def, active, onclick) {
  return h('button', { type: 'button', class: 'chip' + (active ? ' active' : ''), 'aria-pressed': String(active), onclick },
    h('span', { text: def.title }),
    h('small', { text: def.text })
  );
}

// Les mêmes choix apparaissent dans l'écran de bienvenue et dans la page Annonces
function renderWritingPickers() {
  for (const id of ['style-welcome', 'style-inline']) {
    $(id).replaceChildren(
      h('div', { class: 'chip-row' }, ...LENGTHS.map((l) => styleChip(l, writing.length === l.id, () => setWriting({ length: l.id })))),
      h('div', { class: 'chip-row two' }, ...ADDONS.map((a) => styleChip(a, writing[a.id], () => setWriting({ [a.id]: !writing[a.id] }))))
    );
  }
  $('style-preview').textContent = buildTemplate(SAMPLE, writing).description;
}

function setupWriting() {
  const alreadyChosen = loadWriting();
  renderWritingPickers();
  if (!alreadyChosen) {
    $('welcome').classList.remove('hidden');
    $('style-welcome').querySelector('button').focus();
  }
  $('btn-welcome').addEventListener('click', () => {
    saveWriting();
    $('welcome').classList.add('hidden');
  });
}

// Modèle simple, sans IA : utile pour tester l'application gratuitement
$('btn-template').addEventListener('click', () => {
  if (form.category.length === 0) {
    setStatus($('listing-status'), 'Choisis d\'abord une catégorie.', true);
    return;
  }
  const info = readListingInfo();
  const result = buildTemplate({ ...info, type: form.category[form.category.length - 1] }, writing);
  result.categorie = form.category.join(' › ');
  showListing(result);
  setStatus($('listing-status'), 'Modèle généré sans IA.');
});

setupWriting();
setupForm();

// =====================================================
// MESSAGES
// =====================================================
$('btn-reply').addEventListener('click', async () => {
  const message = $('m-message').value.trim();
  if (!message) {
    setStatus($('reply-status'), 'Colle d\'abord le message de l\'acheteur.', true);
    return;
  }
  const button = $('btn-reply');
  button.disabled = true;
  setStatus($('reply-status'), 'L\'IA prépare des réponses…');
  try {
    const result = await api.generateReply({
      message,
      context: $('m-context').value.trim()
    });
    const box = $('reply-result');
    box.replaceChildren();
    (result.reponses || []).forEach((reply, index) => {
      const id = 'reply-text-' + index;
      box.append(
        h('div', { class: 'result-block' },
          h('div', { class: 'result-head' },
            h('h3', { text: reply.style || 'Réponse ' + (index + 1) }),
            h('button', {
              class: 'copy',
              onclick: async (e) => {
                await navigator.clipboard.writeText($(id).textContent);
                e.target.textContent = 'Copié !';
                setTimeout(() => (e.target.textContent = 'Copier'), 1200);
              }
            }, 'Copier')
          ),
          h('div', { id, class: 'result-text pre', text: reply.texte || '' })
        )
      );
    });
    setStatus($('reply-status'), 'Choisis une réponse, adapte-la si besoin, puis envoie-la toi-même sur Vinted.');
  } catch (error) {
    setStatus($('reply-status'), friendlyError(error), true);
  } finally {
    button.disabled = false;
  }
});

// =====================================================
// STOCK (enregistré sur l'ordinateur, dans le stockage local de l'appli)
// =====================================================
const STOCK_KEY = 'vc-stock';
const STATUSES = ['En stock', 'En ligne', 'Vendu'];

function loadStock() {
  try {
    return JSON.parse(localStorage.getItem(STOCK_KEY)) || [];
  } catch {
    return [];
  }
}

function saveStock(items) {
  localStorage.setItem(STOCK_KEY, JSON.stringify(items));
}

const euro = (n) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });

function renderStock() {
  const items = loadStock();
  const body = $('stock-body');
  body.replaceChildren();

  items.forEach((item) => {
    const margin = item.sell - item.buy;
    const statusSelect = h('select', {
      onchange: (e) => {
        item.status = e.target.value;
        saveStock(items);
        renderStock();
      }
    }, ...STATUSES.map((s) => {
      const option = h('option', { text: s });
      if (s === item.status) option.selected = true;
      return option;
    }));

    body.append(
      h('tr', {},
        h('td', { text: item.name }),
        h('td', { text: euro(item.buy) }),
        h('td', { text: euro(item.sell) }),
        h('td', { class: margin >= 0 ? 'pos' : 'neg', text: euro(margin) }),
        h('td', {}, statusSelect),
        h('td', {},
          h('button', {
            class: 'del',
            title: 'Supprimer',
            onclick: () => {
              saveStock(items.filter((x) => x.id !== item.id));
              renderStock();
            }
          }, '×'))
      )
    );
  });

  $('stock-empty').classList.toggle('hidden', items.length > 0);

  const sold = items.filter((i) => i.status === 'Vendu');
  const profit = sold.reduce((sum, i) => sum + (i.sell - i.buy), 0);
  const invested = items.filter((i) => i.status !== 'Vendu').reduce((sum, i) => sum + i.buy, 0);
  $('totals').replaceChildren(
    h('div', { class: 'total-card' }, h('small', { text: 'Articles' }), h('strong', { text: String(items.length) })),
    h('div', { class: 'total-card' }, h('small', { text: 'Argent immobilisé en stock' }), h('strong', { text: euro(invested) })),
    h('div', { class: 'total-card' }, h('small', { text: 'Bénéfice des ventes' }), h('strong', { text: euro(profit) }))
  );
}

$('btn-add-stock').addEventListener('click', () => {
  const name = $('s-name').value.trim();
  const buy = parseFloat($('s-buy').value);
  const sell = parseFloat($('s-sell').value);
  if (!name || Number.isNaN(buy) || Number.isNaN(sell)) return;
  const items = loadStock();
  items.push({ id: Date.now(), name, buy, sell, status: 'En stock' });
  saveStock(items);
  ['s-name', 's-buy', 's-sell'].forEach((id) => ($(id).value = ''));
  renderStock();
});

// =====================================================
// RÉGLAGES
// =====================================================
async function refreshKeyStatus() {
  const { hasKey, canEditKey } = await api.status();
  const keyBlock = [$('key-input').closest('label'), $('btn-save-key').parentElement];
  keyBlock.forEach((el) => el.classList.toggle('hidden', !canEditKey));
  setStatus(
    $('key-status'),
    canEditKey
      ? (hasKey ? 'Une clé est enregistrée.' : 'Aucune clé enregistrée.')
      : (hasKey ? 'L\'IA est configurée par le serveur.' : 'L\'IA n\'est pas encore configurée sur le serveur.')
  );
}

$('btn-save-key').addEventListener('click', async () => {
  const value = $('key-input').value.trim();
  if (!value) return;
  try { await api.saveKey(value); } catch (e) { setStatus($('key-status'), friendlyError(e), true); return; }
  $('key-input').value = '';
  refreshKeyStatus();
});

$('btn-remove-key').addEventListener('click', async () => {
  try { await api.saveKey(''); } catch (e) { setStatus($('key-status'), friendlyError(e), true); return; }
  refreshKeyStatus();
});

renderStock();
refreshKeyStatus();

// ---------- Application installable ----------
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
