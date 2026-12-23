// Tout ce qui parle à l'IA. La clé d'API reste côté serveur : le navigateur ne la voit jamais.
// Deux fournisseurs possibles, reconnus automatiquement d'après le début de la clé :
//   - "AIza..."   -> Google Gemini (offre gratuite disponible)
//   - "sk-ant-..." -> Claude (Anthropic, payant à l'usage)
const V = require('./public/vinted-data.js');
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const CLAUDE_MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-5-5';

function providerOf(apiKey) {
  return apiKey.startsWith('sk-ant-') ? 'claude' : 'gemini';
}

// "parts" = liste de morceaux : { type: 'image', mediaType, data } ou { type: 'text', text }
async function callClaude({ apiKey, system, parts, maxTokens }) {
  const base = process.env.CLAUDE_BASE || 'https://api.anthropic.com';
  const content = parts.map((p) =>
    p.type === 'image'
      ? { type: 'image', source: { type: 'base64', media_type: p.mediaType, data: p.data } }
      : { type: 'text', text: p.text }
  );
  const response = await fetch(`${base}/v1/messages`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: CLAUDE_MODEL, max_tokens: maxTokens, system, messages: [{ role: 'user', content }] })
  });
  if (!response.ok) throw await apiError(response);
  const data = await response.json();
  return data.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
}

async function callGemini({ apiKey, system, parts, maxTokens }) {
  const base = process.env.GEMINI_BASE || 'https://generativelanguage.googleapis.com';
  const response = await fetch(`${base}/v1beta/models/${GEMINI_MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{
        role: 'user',
        parts: parts.map((p) =>
          p.type === 'image' ? { inline_data: { mime_type: p.mediaType, data: p.data } } : { text: p.text }
        )
      }],
      // Marge confortable : certains modèles "réfléchissent" avant de répondre et consomment des jetons
      generationConfig: { maxOutputTokens: maxTokens * 3, responseMimeType: 'application/json' }
    })
  });
  if (!response.ok) throw await apiError(response);
  const data = await response.json();
  const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('\n').trim();
  if (!text) {
    const reason = data.promptFeedback?.blockReason || data.candidates?.[0]?.finishReason || 'réponse vide';
    throw new Error(`L'IA n'a pas répondu (${reason}). Réessaie, éventuellement avec d'autres photos.`);
  }
  return text;
}

async function apiError(response) {
  const raw = await response.text();
  if (response.status === 401 || response.status === 403 || (response.status === 400 && /api key/i.test(raw))) {
    return new Error('Clé d\'API refusée. Vérifie la clé (fichier cle-api.txt ou écran Réglages).');
  }
  if (response.status === 429) {
    return Object.assign(new Error('Trop de demandes en ce moment (limite de l\'IA atteinte). Réessaie dans une minute.'), { status: 429 });
  }
  if (response.status === 404) {
    return new Error('Modèle d\'IA introuvable : il a peut-être été renommé. Détail : ' + raw.slice(0, 200));
  }
  return new Error(`Erreur de l'IA (${response.status}) : ${raw.slice(0, 300)}`);
}

async function callModel({ apiKey, system, parts, maxTokens }) {
  if (!apiKey) throw new Error('NO_KEY');
  const call = providerOf(apiKey) === 'claude' ? callClaude : callGemini;
  return call({ apiKey, system, parts, maxTokens });
}

// Extrait le premier objet JSON d'un texte
function parseJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('Réponse de l\'IA illisible, réessaie.');
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new Error('Réponse de l\'IA illisible, réessaie.');
  }
}

const clean = (value) => (typeof value === 'string' ? value.slice(0, 500) : '');


// ---------- Style d'écriture choisi par le vendeur ----------
const LENGTH_RULES = {
  simple: 'Description COURTE : 2 à 4 lignes maximum, seulement l\'essentiel (type, marque, taille, état). Pas de remplissage.',
  longue: 'Description LONGUE et rédigée en phrases (8 à 12 lignes) : présente l\'article, son style, l\'état, puis une phrase sur l\'envoi soigné et la possibilité de faire un lot. Ton chaleureux.',
  detaillee: 'Description DÉTAILLÉE sous forme de fiche, avec des rubriques en MAJUSCULES sur des lignes séparées : DESCRIPTION, CARACTÉRISTIQUES (marque, taille, couleur, matière, état), MESURES (uniquement si le vendeur les a données dans ses remarques ; sinon écris « À compléter » et ajoute-le dans "aVerifier"), DÉFAUTS (ceux indiqués ou visibles ; sinon écris « Aucun défaut visible sur les photos » et ajoute dans "aVerifier" de confirmer l\'état), ENVOI.'
};

function cleanStyle(style) {
  const s = style && typeof style === 'object' ? style : {};
  return {
    length: Object.prototype.hasOwnProperty.call(LENGTH_RULES, s.length) ? s.length : 'simple',
    emojis: s.emojis === true,
    hashtags: s.hashtags === true
  };
}

function styleRules(style) {
  return [
    'Style d\'écriture demandé par le vendeur (à respecter) :',
    '- ' + LENGTH_RULES[style.length],
    style.emojis
      ? '- Ajoute des émojis pertinents dans la description (environ un par ligne ou par rubrique, avec modération). Le titre reste sans émoji.'
      : '- N\'utilise AUCUN émoji.',
    style.hashtags
      ? '- Termine la description par une dernière ligne de 5 à 8 hashtags pertinents (type d\'article, marque si connue, couleur, style), sans espaces à l\'intérieur d\'un hashtag, par exemple #jean #levis #vintage.'
      : '- N\'ajoute AUCUN hashtag dans la description.'
  ].join('\n');
}

async function generateListing(apiKey, body) {
  const info = body.info || {};
  const images = Array.isArray(body.images) ? body.images.slice(0, 5) : [];

  const system = [
    'Tu es un expert de la vente de vêtements d\'occasion sur Vinted en France.',
    'Tu rédiges des annonces claires, honnêtes et attrayantes, en français.',
    'Règles : ne jamais inventer une marque, une taille, une matière ou un défaut que tu ne vois pas et qui n\'est pas indiqué.',
    'Si une information manque, écris-la dans "aVerifier" pour que le vendeur la complète.',
    'Réponds UNIQUEMENT avec un objet JSON de la forme :',
    '{"titre": "max 60 caractères", "description": "texte prêt à coller, avec retours à la ligne",',
    '"categorie": "catégorie Vinted suggérée", "motsCles": ["..."], "aVerifier": ["..."]}',
    '',
    styleRules(cleanStyle(body.style))
  ].join('\n');

  const parts = [];
  for (const image of images) {
    if (image && image.mediaType === 'image/jpeg' && typeof image.data === 'string') {
      parts.push({ type: 'image', mediaType: 'image/jpeg', data: image.data });
    }
  }
  parts.push({
    type: 'text',
    text:
      'Informations choisies par le vendeur :\n' +
      `Catégorie : ${clean(info.category) || 'non précisée'}\n` +
      `Marque : ${clean(info.brand) || 'non précisée'}\n` +
      `Taille : ${clean(info.size) || 'non précisée'}\n` +
      `Couleur : ${clean(info.color) || 'non précisée'}\n` +
      `Matière : ${clean(info.material) || 'non précisée'}\n` +
      `État : ${clean(info.condition) || 'non précisé'}\n` +
      `Remarques : ${clean(info.notes) || 'aucune'}\n\n` +
      'Rédige l\'annonce.'
  });

  return parseJson(await callModel({ apiKey, system, parts, maxTokens: 1500 }));
}

async function generateReply(apiKey, body) {
  const system = [
    'Tu aides un vendeur Vinted à répondre aux messages d\'acheteurs, en français.',
    'Ton : poli, chaleureux, court, naturel. Jamais agressif, jamais de pression.',
    'Ne promets rien que le vendeur n\'a pas indiqué (prix, remise, envoi) : si une décision est nécessaire, propose une formulation qui laisse le choix au vendeur.',
    'Réponds UNIQUEMENT avec un objet JSON :',
    '{"reponses": [{"style": "court", "texte": "..."}, {"style": "chaleureux", "texte": "..."}, {"style": "ferme mais poli", "texte": "..."}]}'
  ].join('\n');

  const parts = [{
    type: 'text',
    text:
      `Contexte donné par le vendeur : ${clean(body.context) || 'aucun'}\n\n` +
      `Message de l'acheteur :\n${typeof body.message === 'string' ? body.message.slice(0, 2000) : ''}`
  }];

  return parseJson(await callModel({ apiKey, system, parts, maxTokens: 800 }));
}


// ---------- Analyse des photos : suggestions pour le formulaire ----------
// L'IA ne peut répondre qu'avec des valeurs des listes ; tout le reste est écarté.
async function analyzePhotos(apiKey, body) {
  const images = (Array.isArray(body.images) ? body.images : [])
    .filter((i) => i && i.mediaType === 'image/jpeg' && typeof i.data === 'string')
    .slice(0, 5);
  if (images.length === 0) return {}; // pas de photo = aucune suggestion

  const paths = V.leafPaths().map((p) => p.join(' > '));
  const system = [
    'Tu analyses des photos d\'un article de mode à vendre sur Vinted (France) pour pré-remplir une annonce.',
    'Ne remplis un champ que si tu en es raisonnablement sûr d\'après ce qui est VISIBLE sur les photos. Sinon mets null. Ne devine jamais.',
    '- "categorie" : copie EXACTEMENT une ligne de la liste fournie.',
    '- "marque" : uniquement si un logo ou une étiquette est lisible, sinon null.',
    '- "couleurs" : 1 ou 2 couleurs dominantes, choisies EXACTEMENT dans la liste fournie.',
    '- "taille" : uniquement si elle est lisible sur une étiquette, sinon null.',
    '- "matiere" : uniquement si elle est lisible sur une étiquette, choisie dans la liste, sinon null.',
    '- "etat" : choisis dans la liste d\'après l\'état visible ; "Neuf avec étiquette" seulement si l\'étiquette du magasin est visible ; sinon null en cas de doute.',
    'Réponds UNIQUEMENT avec un objet JSON :',
    '{"categorie": "...", "marque": null, "couleurs": ["..."], "taille": null, "matiere": null, "etat": null}'
  ].join('\n');

  const parts = images.map((i) => ({ type: 'image', mediaType: 'image/jpeg', data: i.data }));
  parts.push({
    type: 'text',
    text:
      'Liste des catégories autorisées (une par ligne) :\n' + paths.join('\n') +
      '\n\nCouleurs autorisées : ' + V.COLORS.join(', ') +
      '\nMatières autorisées : ' + V.MATERIALS.join(', ') +
      '\nÉtats autorisés : ' + V.CONDITIONS.join(', ') +
      '\n\nAnalyse les photos.'
  });

  const raw = parseJson(await callModel({ apiKey, system, parts, maxTokens: 600 }));
  return cleanAnalysis(raw);
}

// Vérifie chaque valeur : ce qui n'est pas dans les listes est supprimé
function cleanAnalysis(raw) {
  const out = {};

  if (typeof raw.categorie === 'string') {
    const path = V.leafPaths().find((p) => p.join(' > ').toLowerCase() === raw.categorie.trim().toLowerCase());
    if (path) out.categorie = path;
  }

  if (Array.isArray(raw.couleurs)) {
    const colors = [...new Set(raw.couleurs.map((c) => V.matchIn(V.COLORS, c)).filter(Boolean))].slice(0, 2);
    if (colors.length) out.couleurs = colors;
  }

  if (typeof raw.marque === 'string' && raw.marque.trim() && raw.marque.trim().length <= 40) {
    out.marque = V.matchIn(V.BRANDS, raw.marque) || raw.marque.trim();
  }

  if (typeof raw.taille === 'string' && out.categorie) {
    const size = V.matchIn(V.sizesFor(out.categorie), raw.taille);
    if (size) out.taille = size;
  }

  if (typeof raw.matiere === 'string') {
    const material = V.matchIn(V.MATERIALS, raw.matiere);
    if (material) out.matiere = material;
  }

  if (typeof raw.etat === 'string') {
    const condition = V.matchIn(V.CONDITIONS, raw.etat);
    if (condition) out.etat = condition;
  }

  return out;
}

module.exports = { generateListing, generateReply, analyzePhotos, cleanAnalysis, cleanStyle, providerOf };
