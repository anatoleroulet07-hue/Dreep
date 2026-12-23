// Serveur de Dreep. Aucune installation nécessaire : seulement Node.js.
//   - sert le site (dossier "public")
//   - répond aux demandes d'IA en gardant la clé d'API secrète
// Lancer avec :  node server.js   puis ouvrir http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');
const { generateListing, generateReply, analyzePhotos } = require('./ai');

const PORT = Number(process.env.PORT) || 3000;
// Par défaut, seul TON ordinateur peut se connecter. Sur un vrai hébergement, on mettra HOST=0.0.0.0.
const HOST = process.env.HOST || '127.0.0.1';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const MAX_BODY = 20 * 1024 * 1024; // 20 Mo (les photos sont envoyées en texte)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

// ---------- Clé d'API ----------
function readSettings() {
  try {
    return JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
  } catch {
    return {};
  }
}

// La clé peut venir de 3 endroits (dans cet ordre) :
//   1. la variable d'environnement ANTHROPIC_API_KEY (cas d'un hébergement en ligne)
//   2. le fichier "cle-api.txt" à la racine du projet (le plus simple sur ton ordinateur)
//      -> clé Google Gemini ou Claude (sk-ant-...)
//   3. l'écran Réglages du site (enregistrée dans data/settings.json)
const KEY_FILE = path.join(__dirname, 'cle-api.txt');

function readKeyFile() {
  try {
    // La clé = la première ligne qui n'est pas vide et ne commence pas par #
    // (clé Claude "sk-ant-...", ou clé Gemini : "AIza..." ou "AQ.", le format change selon les dates)
    const lines = fs.readFileSync(KEY_FILE, 'utf8').split(/\r?\n/).map((l) => l.trim());
    return lines.find((l) => l && !l.startsWith('#') && !/\s/.test(l)) || '';
  } catch {
    return '';
  }
}

function getApiKey() {
  return process.env.ANTHROPIC_API_KEY || readKeyFile() || readSettings().apiKey || '';
}

// La clé ne peut être modifiée depuis le site que si on est sur son propre ordinateur
function canEditKey(req) {
  if (process.env.ANTHROPIC_API_KEY || readKeyFile()) return false;
  const address = req.socket.remoteAddress;
  const isLocal = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(address);
  const host = String(req.headers.host || '').split(':')[0];
  return isLocal && (host === 'localhost' || host === '127.0.0.1');
}

// ---------- Utilitaires ----------
function sendJson(res, status, data) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('Photos trop lourdes.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(Object.assign(new Error('Requête illisible.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}


// ---------- Limite d'usage par personne (protège le quota gratuit ou ton crédit) ----------
const DAILY_LIMIT = Number(process.env.DAILY_LIMIT) || 60; // demandes d'IA par personne et par jour
const usage = new Map(); // adresse -> { jour, nombre }

function allowAiRequest(req) {
  const day = new Date().toISOString().slice(0, 10);
  const who = req.socket.remoteAddress || 'inconnu';
  const entry = usage.get(who);
  if (!entry || entry.day !== day) {
    usage.set(who, { day, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= DAILY_LIMIT;
}

// ---------- Routes de l'API ----------
async function handleApi(req, res, pathname) {
  if (pathname === '/api/status' && req.method === 'GET') {
    return sendJson(res, 200, { hasKey: Boolean(getApiKey()), canEditKey: canEditKey(req) });
  }

  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Méthode non autorisée.' });

  // On exige du JSON : cela empêche un autre site d'envoyer des demandes à ton serveur
  if (!String(req.headers['content-type'] || '').startsWith('application/json')) {
    return sendJson(res, 415, { error: 'Format non accepté.' });
  }

  try {
    const body = await readBody(req);

    if (pathname === '/api/key') {
      if (!canEditKey(req)) return sendJson(res, 403, { error: 'Modification de la clé non autorisée.' });
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const settings = readSettings();
      if (typeof body.key === 'string' && body.key.trim()) settings.apiKey = body.key.trim();
      else delete settings.apiKey;
      fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings));
      return sendJson(res, 200, { ok: true });
    }

    // L'analyse de photos ne compte (et n'appelle l'IA) que s'il y a vraiment des photos
    const usesAi = pathname === '/api/listing' || pathname === '/api/reply' ||
      (pathname === '/api/analyze' && Array.isArray(body.images) && body.images.length > 0);
    if (usesAi && !allowAiRequest(req)) {
      return sendJson(res, 429, { error: 'Tu as atteint la limite de demandes à l\'IA pour aujourd\'hui. Reviens demain !' });
    }

    if (pathname === '/api/analyze') return sendJson(res, 200, await analyzePhotos(getApiKey(), body));
    if (pathname === '/api/listing') return sendJson(res, 200, await generateListing(getApiKey(), body));
    if (pathname === '/api/reply') return sendJson(res, 200, await generateReply(getApiKey(), body));

    return sendJson(res, 404, { error: 'Introuvable.' });
  } catch (error) {
    const status = error.status || (error.message === 'NO_KEY' ? 400 : 500);
    sendJson(res, status, { error: error.message });
  }
}

// ---------- Fichiers du site ----------
function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405);
    return res.end();
  }
  let relative;
  try {
    relative = decodeURIComponent(pathname);
  } catch {
    res.writeHead(400);
    return res.end();
  }
  if (relative === '/') relative = '/index.html';

  const filePath = path.normalize(path.join(PUBLIC_DIR, relative));
  // Sécurité : on ne sort jamais du dossier "public"
  if (relative.includes('\0') || !filePath.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403);
    return res.end('Interdit');
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      return res.end('Page introuvable');
    }
    res.writeHead(200, {
      'content-type': MIME[path.extname(filePath)] || 'application/octet-stream',
      'cache-control': 'no-cache'
    });
    res.end(req.method === 'HEAD' ? undefined : content);
  });
}

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (pathname.startsWith('/api/')) return handleApi(req, res, pathname);
  serveStatic(req, res, pathname);
});

server.listen(PORT, HOST, () => {
  console.log('');
  console.log('  Dreep est lancé.');
  console.log(`  Ouvre ce lien dans ton navigateur : http://localhost:${PORT}`);
  console.log('  Pour arrêter : ferme cette fenêtre (ou Ctrl + C).');
  console.log('');
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.log(`Le port ${PORT} est déjà utilisé : Dreep est peut-être déjà lancé dans une autre fenêtre.`);
  } else {
    console.log('Erreur :', error.message);
  }
  process.exit(1);
});
