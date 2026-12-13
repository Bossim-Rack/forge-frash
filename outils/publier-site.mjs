// Envoie le site (dossier docs/) et le reste du projet sur GitHub. GitHub Pages se met à jour en 1 à 2 minutes.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'] });
const DEPOT = 'https://github.com/Bossim-Rack/forge-frash.git';
// première fois sur ce PC : on crée le dépôt git local et on le relie à GitHub
if (!fs.existsSync(new URL('../.git', import.meta.url))) {
  git('init', '-b', 'main'); git('remote', 'add', 'origin', DEPOT);
  console.log('✓ Dépôt git créé et relié à ' + DEPOT);
}
const message = process.argv.slice(2).join(' ') || 'Mise à jour du ' + new Date().toLocaleString('fr-FR');
// Numéro de version sur app.js, style.css et config.js : oblige les navigateurs à recharger les nouveaux fichiers.
const page = new URL('../docs/index.html', import.meta.url), v = Date.now().toString(36);
fs.writeFileSync(page, fs.readFileSync(page, 'utf8').replace(/(src|href)="(app\.js|style\.css|config\.js)(\?v=[\w]+)?"/g, (m, at, f) => at + '="' + f + '?v=' + v + '"'));
git('add', '-A');
if (!git('status', '--porcelain').trim()) console.log('Rien de nouveau à envoyer.');
else { git('commit', '-m', message); console.log('✓ Enregistré : ' + message); }
// première fois : la branche n'est pas encore reliée à GitHub, on la relie en envoyant
let relie = true; try { execFileSync('git', ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}'], { stdio: 'pipe' }); } catch (e) { relie = false; }
execFileSync('git', relie ? ['push'] : ['push', '-u', 'origin', 'HEAD'], { stdio: 'inherit' });
console.log('✓ Envoyé sur GitHub. Le site sera à jour dans 1 à 2 minutes.');
