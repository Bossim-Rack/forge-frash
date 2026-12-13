// Publie le serveur (worker Cloudflare « forge-frash ») depuis ce PC.
// La première fois, wrangler ouvre le navigateur pour se connecter à Cloudflare : c'est à toi de valider.
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
await import('./construire-serveur.mjs');
const dossier = fileURLToPath(new URL('../serveur/cloudflare/', import.meta.url));
execSync('npx --yes wrangler@4 deploy', { cwd: dossier, stdio: 'inherit' });
console.log('✓ Serveur publié : https://forge-frash.faillaise.workers.dev');
