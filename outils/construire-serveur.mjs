// Assemble serveur/cloudflare/worker.js : l'adaptateur D1 + serveur/Code.js (inchangé, écrit comme un script Apps Script).
import fs from 'node:fs';
const ici = p => new URL('../' + p, import.meta.url);
const adaptateur = fs.readFileSync(ici('serveur/cloudflare/adaptateur.js'), 'utf8');
const code = fs.readFileSync(ici('serveur/Code.js'), 'utf8');
const sortie = adaptateur + '\nAPPLIS[APPLI] = function (G) {\n' +
  '  const { SpreadsheetApp, PropertiesService, CacheService, LockService, Session, Logger, Utilities, ScriptApp, ContentService } = G;\n' +
  '  // ===== serveur/Code.js =====\n' + code + '\n  // ===== fin de Code.js =====\n' +
  '  return { doPost };\n};\n';
fs.writeFileSync(ici('serveur/cloudflare/worker.js'), sortie);
console.log('✓ serveur/cloudflare/worker.js assemblé (' + Math.round(sortie.length / 1024) + ' Ko).');
