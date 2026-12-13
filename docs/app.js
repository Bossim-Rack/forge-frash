/* La Forge de Frash — catalogue public, panier provisoire, et outils du forgeron une fois connecté. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const S = { jeton: null, d: null, cat: '', sous: '', q: '', mat: '', tri: '', stock: false, edition: true };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => { const n = Number(String(v == null ? '' : v).replace(',', '.').replace(/\s/g, '')); return isFinite(n) ? n : 0; };
  const arr2 = n => Math.round(num(n) * 100) / 100;
  const fmtN = n => arr2(n).toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  const fmtS = n => fmtN(n) + ' septime' + (Math.abs(arr2(n)) >= 2 ? 's' : '');
  const normal = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
  const lire = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const ecrire = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* navigation privée */ } };
  const forgeron = () => !!(S.jeton && S.d && S.d.moi);
  const edition = () => forgeron() && S.edition;

  // ---------- silhouettes (en attendant les images) ----------
  const ICONES = {
    epee: '<path d="M32 4l4 7v31h-8V11z"/><path d="M18 42h28v5H18z"/><path d="M29.5 47h5v10h-5z"/><circle cx="32" cy="59.5" r="3.5"/>',
    hache: '<path d="M30 8h4v52h-4z"/><path d="M34 10c10 0 18 6 20 16-6-2-13-2-20 2z"/>',
    hache2: '<path d="M30 4h4v56h-4z"/><path d="M34 14l16-8c6 7 8 17 4 28l-20-8z"/><path d="M30 14l-16-8c-6 7-8 17-4 28l20-8z"/><path d="M29 2h6v4h-6z"/>',
    masse: '<path d="M30 24h4v36h-4z"/><path d="M24 6h16l4 9-4 9H24l-4-9z"/><path d="M32 2l3 4h-6z"/>',
    dague: '<path d="M32 14l3.5 6v22h-7V20z"/><path d="M21 42h22v4H21z"/><path d="M30 46h4v8h-4z"/><circle cx="32" cy="57" r="3"/>',
    arc: '<path d="M20 4c16 6 22 16 22 28S36 54 20 60l-2-4c13-5 18-13 18-24S31 13 18 8z"/><path d="M19 6l1 0v52h-1z"/>',
    arbalete: '<path d="M29 14h6v46h-6z"/><path d="M8 24c8-6 16-8 24-8s16 2 24 8l-2 3c-7-5-14-7-22-7s-15 2-22 7z"/><path d="M10 26l22 4 22-4" fill="none" stroke="currentColor" stroke-width="1.2"/>',
    fleche: '<path d="M31 14h2v38h-2z"/><path d="M32 4l5 11h-10z"/><path d="M31 50l-5 9 6-4 6 4-5-9z"/>',
    baton: '<path d="M30 18h4v42h-4z"/><circle cx="32" cy="11" r="8"/><path d="M26 18h12l-2 4h-8z"/>',
    torse: '<path d="M18 8l8-3c2 4 4 5 6 5s4-1 6-5l8 3 6 11-6 4v6c0 11-2 20-5 27H23c-3-7-5-16-5-27v-6l-6-4z"/><path d="M24 26c5 2 11 2 16 0M23 35c6 2 12 2 18 0M24 44c5 2 11 2 16 0" fill="none" stroke="#17130f" stroke-opacity=".5" stroke-width="2"/>',
    casque: '<path d="M14 36c0-12 8-22 18-22s18 10 18 22v12H40V38h-4v12h-8V38h-4v10H14z"/><path d="M14 30C8 26 6 18 8 10c2 6 6 10 10 12zM50 30c6-4 8-12 6-20-2 6-6 10-10 12z"/>',
    gant: '<path d="M20 60V40l-6-10c-1-2 2-4 4-2l6 7V14c0-2 4-2 4 0v16-20c0-2 4-2 4 0v20-18c0-2 4-2 4 0v18-14c0-2 4-2 4 0v26l-2 12v20z"/>',
    botte: '<path d="M22 4h16v30l16 10c3 2 3 6 2 10v4H14l2-8 4-10z"/><path d="M14 56h42v4H14z" opacity=".7"/>',
    bouclier: '<circle cx="32" cy="32" r="27"/><circle cx="32" cy="32" r="21" fill="none" stroke="#17130f" stroke-opacity=".45" stroke-width="2"/><circle cx="32" cy="32" r="7" fill="#17130f" opacity=".35"/>',
    bijou: '<circle cx="22" cy="42" r="12" fill="none" stroke="currentColor" stroke-width="5"/><path d="M22 26l5 4-5 4-5-4z"/><path d="M40 6c0 10 4 16 10 20" fill="none" stroke="currentColor" stroke-width="2"/><path d="M58 6c0 10-4 16-8 20" fill="none" stroke="currentColor" stroke-width="2"/><path d="M50 26l6 8-6 8-6-8z"/>',
    lingot: '<path d="M14 26h36l8 16H6z"/><path d="M6 42h52v6H6z" opacity=".7"/>',
    enclume: '<path d="M8 22h38c0 7-6 11-13 12v8h8v6H17v-6h8v-8C16 33 9 29 8 22z"/><path d="M46 22h10c-2 4-6 6-10 6z"/>'
  };
  const NOMS_ICONES = { epee: 'Épée', hache: 'Hache', hache2: 'Hache double', masse: 'Masse', dague: 'Dague', arc: 'Arc', arbalete: 'Arbalète', fleche: 'Flèche', baton: 'Bâton', torse: 'Armure de torse', casque: 'Casque', gant: 'Gantelet', botte: 'Botte', bouclier: 'Bouclier', bijou: 'Bijou', lingot: 'Lingot', enclume: 'Enclume' };
  const silhouette = (ic, cls) => '<svg class="' + (cls || 'silh') + '" viewBox="0 0 64 64" aria-hidden="true" fill="currentColor">' + (ICONES[ic] || ICONES.enclume) + '</svg>';
  const MATERIAUX = ['Fer', 'Acier', 'Acier ancien', 'Argent', 'Orque', 'Nordique', 'Elfique', 'Dwemer', 'Verre', 'Ébonite', 'Stalhrim', 'Daedrique', 'Os de dragon', 'Écailles de dragon', 'Cuir', 'Peau', 'Fourrure', 'Or'];

  // ---------- visionneuse 3D (chargée seulement quand on ouvre une pièce qui a un modèle) ----------
  const MODEL_VIEWER = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@4.4.0/dist/model-viewer.min.js';
  let mvCharge = null;
  const chargerVisionneuse = () => mvCharge || (mvCharge = new Promise((ok, ko) => {
    if (window.customElements && customElements.get('model-viewer')) return ok();
    const s = document.createElement('script'); s.type = 'module'; s.src = MODEL_VIEWER;
    s.onload = () => customElements.whenDefined('model-viewer').then(ok); s.onerror = () => { mvCharge = null; s.remove(); ko(new Error('Visionneuse 3D indisponible.')); };
    document.head.appendChild(s);
  }));
  const vue3d = a => '<model-viewer src="' + esc(a.modele) + '" alt="' + esc(a.nom) + ' en 3D" camera-controls auto-rotate auto-rotate-delay="2500" rotation-per-second="18deg" camera-orbit="0deg 80deg auto" shadow-intensity="1" exposure="1.1" environment-image="neutral" interaction-prompt="none" touch-action="pan-y">' +
    '<p class="mv-charge" slot="progress-bar">On attise le feu… <span></span></p></model-viewer>' +
    '<button type="button" class="mv-plein" aria-label="Plein écran" title="Plein écran"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>' +
    '<span class="mv-aide">Faites tourner · molette ou pincer pour zoomer</span>';

  // ---------- données ----------
  const cats = () => (S.d && S.d.categories) || [];
  const cat = id => cats().find(c => c.id === id);
  const enfants = id => cats().filter(c => c.parent === id).sort((a, b) => a.ordre - b.ordre);
  const racines = () => cats().filter(c => !c.parent).sort((a, b) => a.ordre - b.ordre);
  const iconeDe = a => { const c = cat(a.categorie); return c ? c.icone : 'enclume'; };
  const cheminCat = id => { const c = cat(id); if (!c) return ''; const p = c.parent && cat(c.parent); return p ? p.nom + ' › ' + c.nom : c.nom; };
  const articles = () => (S.d && S.d.articles) || [];
  const article = id => articles().find(a => a.id === id);

  // ---------- serveur ----------
  async function api(action, args) {
    try { return await window.appelServeur('appel', [S.jeton, action, args || {}]); }
    catch (e) {
      if (/^SESSION:/.test(e.message)) { quitter(true); throw new Error('Votre session a expiré : reconnectez-vous.'); }
      throw e;
    }
  }
  function maj(d) { if (d && d.categories) { S.d = d; dessiner(); } }
  function toast(t, ko) { const e = $('toast'); e.textContent = t; e.className = 'on' + (ko ? ' ko' : ''); clearTimeout(toast.t); toast.t = setTimeout(() => { e.className = ''; }, 3200); }

  // ---------- fenêtre ----------
  let fen = null;
  function fenetre(o) {
    fen = o;
    $('f-titre').textContent = o.titre; $('f-corps').innerHTML = o.html; $('f-erreur').textContent = '';
    $('fenetre').className = (o.large ? 'large ' : '') + (o.cls || '');
    $('f-boutons').innerHTML = (o.boutons || [{ t: 'Fermer' }]).map((b, i) => '<button type="button" class="btn ' + (b.cls || '') + '" data-i="' + i + '">' + esc(b.t) + '</button>').join('');
    $('voile').hidden = false;
    if (o.ouvert) o.ouvert();
    const c = $('f-corps').querySelector('input:not([type=checkbox]):not([readonly]), select, textarea');
    setTimeout(() => (c || $('f-boutons').lastElementChild).focus(), 30);
  }
  function fermer() { $('voile').hidden = true; fen = null; }
  $('f-boutons').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || !fen) return;
    const def = fen.boutons ? fen.boutons[b.dataset.i] : null;
    if (!def || !def.f) return fermer();
    if (def.confirmer && b.dataset.sur !== '1') { b.dataset.sur = '1'; b.textContent = def.confirmer; return; }
    $('f-erreur').textContent = ''; const tous = $('f-boutons').querySelectorAll('button'); tous.forEach(x => { x.disabled = true; });
    try { const r = await def.f(); if (r !== false) fermer(); }
    catch (err) { $('f-erreur').textContent = err.message; }
    finally { tous.forEach(x => { x.disabled = false; }); }
  });
  $('voile').addEventListener('click', e => { if (e.target === $('voile')) fermer(); });
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!$('voile').hidden) fermer(); else if (!$('panier').hidden) fermerPanier(); });
  const val = id => { const e = $(id); return !e ? '' : e.type === 'checkbox' ? e.checked : e.value.trim(); };
  const champ = (id, lib, v, attrs, aide) => '<div class="champ"><label for="' + id + '">' + lib + '</label><input id="' + id + '" value="' + esc(v == null ? '' : v) + '" ' + (attrs || '') + '>' + (aide ? '<small class="aide">' + aide + '</small>' : '') + '</div>';
  const zone = (id, lib, v, max) => '<div class="champ"><label for="' + id + '">' + lib + '</label><textarea id="' + id + '" maxlength="' + (max || 300) + '">' + esc(v || '') + '</textarea></div>';
  const liste = (id, lib, opts, v) => '<div class="champ"><label for="' + id + '">' + lib + '</label><select id="' + id + '">' + opts.map(o => o.groupe ? '<optgroup label="' + esc(o.groupe) + '">' + o.opts.map(p => '<option value="' + esc(p[0]) + '"' + (String(p[0]) === String(v) ? ' selected' : '') + '>' + esc(p[1]) + '</option>').join('') + '</optgroup>' : '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></div>';
  const caseC = (id, lib, on) => '<label class="case"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '> ' + lib + '</label>';

  // ---------- panier (dans ce navigateur seulement) ----------
  let PANIER = {};
  try { PANIER = JSON.parse(lire('forge-panier') || '{}') || {}; } catch (e) { PANIER = {}; }
  const sauverPanier = () => ecrire('forge-panier', JSON.stringify(PANIER));
  const lignesPanier = () => Object.keys(PANIER).map(id => ({ a: article(id), q: PANIER[id] })).filter(x => x.a && x.q > 0);
  function ajouter(id, q) {
    const a = article(id); if (!a) return;
    PANIER[id] = Math.min(999, (PANIER[id] || 0) + (q || 1)); sauverPanier(); majPanier();
    const sur = PANIER[id] > a.stock;
    toast(a.nom + ' ajouté au panier' + (sur ? (a.stock ? ' (au-delà du stock : sur commande)' : ' (sur commande)') : '') + '.');
    const b = $('ouvrir-panier'); b.classList.remove('secoue'); void b.offsetWidth; b.classList.add('secoue');
  }
  function majPanier() {
    const l = lignesPanier(), n = l.reduce((t, x) => t + x.q, 0), tot = l.reduce((t, x) => t + x.q * x.a.prix, 0);
    $('panier-nb').hidden = !n; $('panier-nb').textContent = n; $('panier-total').textContent = n ? fmtS(tot) : '';
    if ($('panier').hidden) return;
    $('panier-lignes').innerHTML = l.length ? l.map(x => {
      const sur = Math.max(0, x.q - x.a.stock);
      return '<div class="p-ligne" data-id="' + esc(x.a.id) + '"><div class="p-vign">' + silhouette(iconeDe(x.a)) + '</div><div class="p-info"><b>' + esc(x.a.nom) + '</b><small>' + esc(fmtS(x.a.prix)) + ' la pièce' + (sur ? ' · <span class="sur-cde">' + (sur === x.q ? 'sur commande' : 'dont ' + sur + ' sur commande') + '</span>' : '') + '</small>' +
        '<div class="qte"><button type="button" data-p="-1" aria-label="Retirer une pièce">−</button><output>' + x.q + '</output><button type="button" data-p="1" aria-label="Ajouter une pièce">+</button><button type="button" class="p-suppr" data-p="x">Retirer</button></div></div><b class="p-prix">' + esc(fmtS(x.q * x.a.prix)) + '</b></div>';
    }).join('') : '<div class="p-vide">' + silhouette('enclume', 'silh grand') + '<p>Le panier est vide. Ajoutez des pièces depuis le catalogue pour faire le compte.</p></div>';
    const cde = l.some(x => x.q > x.a.stock);
    $('panier-pied').innerHTML = l.length ? '<div class="p-total"><span>Total</span><b>' + esc(fmtS(tot)) + '</b></div>' + (cde ? '<p class="p-cde">Certaines pièces ne sont pas en stock : Frash les forgera sur commande.</p>' : '') +
      '<div class="p-actions"><button type="button" class="btn" id="p-vider">Vider</button><button type="button" class="btn braise" id="p-copier">Copier la liste</button></div><p class="p-note">' + esc(S.d.params.contact || '') + '</p>' : '';
  }
  function texteListe() {
    const l = lignesPanier();
    return 'Commande pour ' + S.d.params.nom + ' :\n' + l.map(x => '- ' + x.q + ' × ' + x.a.nom + (x.a.materiau ? ' (' + x.a.materiau + ')' : '') + ' — ' + fmtS(x.q * x.a.prix) + (x.q > x.a.stock ? ' [sur commande]' : '')).join('\n') + '\nTotal : ' + fmtS(l.reduce((t, x) => t + x.q * x.a.prix, 0));
  }
  let retourPanier = null;
  function ouvrirPanier() { retourPanier = document.activeElement; $('panier').hidden = false; $('voile-panier').hidden = false; requestAnimationFrame(() => $('panier').classList.add('ouvert')); majPanier(); $('fermer-panier').focus(); }
  function fermerPanier() { $('panier').classList.remove('ouvert'); $('voile-panier').hidden = true; setTimeout(() => { $('panier').hidden = true; }, 220); if (retourPanier) retourPanier.focus(); }
  $('ouvrir-panier').onclick = ouvrirPanier; $('fermer-panier').onclick = fermerPanier; $('voile-panier').onclick = fermerPanier;
  $('panier').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'p-vider') { if (b.dataset.sur !== '1') { b.dataset.sur = '1'; b.textContent = 'Vraiment vider ?'; return; } PANIER = {}; sauverPanier(); majPanier(); return; }
    if (b.id === 'p-copier') { try { await navigator.clipboard.writeText(texteListe()); toast('Liste copiée : collez-la à Frash.'); } catch (err) { fenetre({ titre: 'Votre liste', html: '<textarea class="copie" readonly>' + esc(texteListe()) + '</textarea>' }); } return; }
    const l = b.closest('.p-ligne'); if (!l || !b.dataset.p) return;
    const id = l.dataset.id;
    if (b.dataset.p === 'x') delete PANIER[id]; else { PANIER[id] = (PANIER[id] || 0) + Number(b.dataset.p); if (PANIER[id] <= 0) delete PANIER[id]; }
    sauverPanier(); majPanier();
  });

  // ---------- affichage du catalogue ----------
  function filtres() {
    let l = articles().filter(a => a.actif || edition());
    if (S.sous) l = l.filter(a => a.categorie === S.sous);
    else if (S.cat) { const ids = [S.cat].concat(enfants(S.cat).map(c => c.id)); l = l.filter(a => ids.indexOf(a.categorie) >= 0); }
    if (S.mat) l = l.filter(a => normal(a.materiau) === normal(S.mat));
    if (S.stock) l = l.filter(a => a.stock > 0);
    if (S.q) { const mots = normal(S.q).split(' '); l = l.filter(a => { const t = normal([a.nom, a.materiau, cheminCat(a.categorie), a.description].join(' ')); return mots.every(m => t.indexOf(m) >= 0); }); }
    const ordreCat = {}; let k = 0; racines().forEach(r => { ordreCat[r.id] = k++; enfants(r.id).forEach(e => { ordreCat[e.id] = k++; }); });
    const t = S.tri;
    return l.sort(t === 'prix' ? (a, b) => a.prix - b.prix : t === '-prix' ? (a, b) => b.prix - a.prix : t === 'nom' ? (a, b) => a.nom.localeCompare(b.nom, 'fr')
      : (a, b) => (ordreCat[a.categorie] || 0) - (ordreCat[b.categorie] || 0) || a.ordre - b.ordre || a.nom.localeCompare(b.nom, 'fr'));
  }
  function carte(a) {
    const ed = edition(), stats = [];
    if (a.degats !== '') stats.push('<span title="Dégâts">⚔ ' + fmtN(a.degats) + '</span>');
    if (a.armure !== '') stats.push('<span title="Armure">🛡 ' + fmtN(a.armure) + '</span>');
    if (a.poids !== '') stats.push('<span title="Poids">⚖ ' + fmtN(a.poids) + '</span>');
    const dansPanier = PANIER[a.id] || 0;
    return '<article class="carte' + (a.stock ? '' : ' sur-commande') + (a.actif ? '' : ' masque') + '" data-id="' + esc(a.id) + '">' +
      '<button type="button" class="visu" data-act="voir" aria-label="Voir ' + esc(a.nom) + (a.modele ? ' en 3D' : '') + '">' + (a.image ? '<img src="' + esc(a.image) + '" alt="" loading="lazy">' : silhouette(iconeDe(a))) +
        (a.materiau ? '<span class="materiau">' + esc(a.materiau) + '</span>' : '') + (a.actif ? '' : '<span class="masque-tag">Masqué</span>') + (a.modele ? '<span class="badge-3d" title="À voir en 3D">3D</span>' : '') + '</button>' +
      '<div class="corps"><p class="chemin">' + esc(cheminCat(a.categorie)) + '</p><h3>' + esc(a.nom) + '</h3>' +
        (stats.length ? '<p class="stats">' + stats.join('') + '</p>' : '') +
        (a.description ? '<p class="desc">' + esc(a.description) + '</p>' : '') +
        '<p class="dispo ' + (a.stock ? 'ok' : 'cde') + '">' + (a.stock ? '<i></i>En stock : <b>' + fmtN(a.stock) + '</b>' : '<i></i>Sur commande') + '</p>' +
        '<div class="pied-carte"><span class="prix"><b>' + fmtN(a.prix) + '</b> septime' + (a.prix >= 2 ? 's' : '') + '</span>' +
          '<button type="button" class="btn ajout" data-act="ajouter">' + (dansPanier ? 'Ajouter (' + dansPanier + ')' : 'Ajouter') + '</button></div>' +
        (ed ? '<div class="outils-forge"><div class="stock-rapide" role="group" aria-label="Stock"><button type="button" data-act="stock" data-v="-1" aria-label="Une pièce de moins">−</button><span>' + fmtN(a.stock) + '</span><button type="button" data-act="stock" data-v="1" aria-label="Une pièce de plus">+</button></div><button type="button" class="btn petit" data-act="modifier">Modifier</button></div>' : '') +
      '</div></article>';
  }
  function dessinerOnglets() {
    const r = racines(), compte = id => { const ids = [id].concat(enfants(id).map(c => c.id)); return articles().filter(a => (a.actif || edition()) && ids.indexOf(a.categorie) >= 0).length; };
    $('onglets').innerHTML = '<div class="rail">' + [{ id: '', nom: 'Tout', icone: 'enclume' }].concat(r).map(c => '<button type="button" class="onglet' + (S.cat === c.id ? ' on' : '') + '" data-cat="' + esc(c.id) + '" aria-pressed="' + (S.cat === c.id) + '">' + silhouette(c.icone, 'ic') + '<span>' + esc(c.nom) + '</span>' + (c.id ? '<small>' + compte(c.id) + '</small>' : '') + '</button>').join('') + '</div>';
    const e = S.cat ? enfants(S.cat) : [];
    $('sous-onglets').hidden = !e.length;
    $('sous-onglets').innerHTML = e.length ? '<div class="rail">' + [{ id: '', nom: 'Tout ' + cat(S.cat).nom.toLowerCase() }].concat(e).map(c => '<button type="button" class="sous' + (S.sous === c.id ? ' on' : '') + '" data-sous="' + esc(c.id) + '" aria-pressed="' + (S.sous === c.id) + '">' + esc(c.nom) + '</button>').join('') + '</div>' : '';
  }
  function dessiner() {
    if (!S.d) return;
    const p = S.d.params;
    $('titre').textContent = p.nom; $('sous-titre').textContent = p.sous_titre || ''; document.title = p.nom;
    $('annonce').hidden = !p.annonce; $('annonce').textContent = p.annonce || '';
    $('contact').textContent = p.contact || '';
    if (S.cat && !cat(S.cat)) S.cat = ''; if (S.sous && !cat(S.sous)) S.sous = '';
    dessinerOnglets();
    // matériaux présents
    const mats = [...new Set(articles().filter(a => a.actif || edition()).map(a => a.materiau).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
    $('f-mat').innerHTML = '<option value="">Tous les matériaux</option>' + mats.map(m => '<option' + (normal(m) === normal(S.mat) ? ' selected' : '') + '>' + esc(m) + '</option>').join('');
    // forgeron
    $('zone-forgeron').innerHTML = forgeron()
      ? '<div class="forgeron"><button type="button" class="btn petit" id="menu-forge" aria-haspopup="true" aria-expanded="false">⚒ ' + esc(S.d.moi.nom) + '</button><div class="menu" id="menu" hidden>' +
        '<label class="case"><input type="checkbox" id="m-edition"' + (S.edition ? ' checked' : '') + '> Outils de modification</label>' +
        '<button type="button" data-m="mdp">Mon mot de passe</button>' + (S.d.moi.admin ? '<button type="button" data-m="comptes">Comptes</button><button type="button" data-m="reglages">Réglages du site</button>' : '') + '<button type="button" data-m="quitter">Se déconnecter</button></div></div>'
      : '<button type="button" class="lien-forgeron" id="connexion">Espace forgeron</button>';
    $('admin-barre').hidden = !edition();
    $('admin-barre').innerHTML = edition() ? '<span>⚒ Mode forgeron : les clients ne voient pas ces outils ni les pièces masquées.</span><button type="button" class="btn braise" data-act="nouveau">+ Nouvelle pièce</button><button type="button" class="btn" data-act="categories">Onglets et catégories</button>' : '';
    const l = filtres();
    $('compte').textContent = l.length + ' pièce' + (l.length > 1 ? 's' : '');
    $('grille').innerHTML = l.length ? l.map(carte).join('') : '<div class="vide">' + silhouette(S.sous ? cat(S.sous).icone : S.cat ? cat(S.cat).icone : 'enclume', 'silh grand') + '<p>' +
      (articles().length ? 'Aucune pièce ne correspond.' + (S.q || S.mat || S.stock ? ' <button type="button" class="lien" data-act="raz">Effacer les filtres</button>' : ' Frash n\'a encore rien mis en vente ici.') : 'Le catalogue est encore vide.' + (edition() ? ' Ajoutez la première pièce avec « + Nouvelle pièce ».' : '')) + '</p></div>';
    majPanier();
  }

  // ---------- navigation ----------
  function lireAdresse() { const [c, s] = decodeURIComponent(location.hash.slice(1)).split('/'); S.cat = c && cat(c) ? c : ''; S.sous = s && cat(s) && cat(s).parent === S.cat ? s : ''; }
  function ecrireAdresse() { const h = S.cat ? '#' + S.cat + (S.sous ? '/' + S.sous : '') : ' '; history.replaceState(null, '', h === ' ' ? location.pathname + location.search : h); }
  window.addEventListener('hashchange', () => { lireAdresse(); dessiner(); });
  $('onglets').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; S.cat = b.dataset.cat; S.sous = ''; ecrireAdresse(); dessiner(); });
  $('sous-onglets').addEventListener('click', e => { const b = e.target.closest('[data-sous]'); if (!b) return; S.sous = b.dataset.sous; ecrireAdresse(); dessiner(); });
  let tq; $('q').addEventListener('input', () => { clearTimeout(tq); tq = setTimeout(() => { S.q = $('q').value.trim(); dessiner(); }, 80); });
  $('f-mat').onchange = () => { S.mat = $('f-mat').value; dessiner(); };
  $('f-tri').onchange = () => { S.tri = $('f-tri').value; dessiner(); };
  $('f-stock').onchange = () => { S.stock = $('f-stock').checked; dessiner(); };

  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const c = b.closest('[data-id]'), id = c ? c.dataset.id : '', a = b.dataset.act;
    if (a === 'ajouter') { ajouter(id, 1); dessiner(); }
    else if (a === 'voir') voirArticle(id);
    else if (a === 'raz') { S.q = ''; S.mat = ''; S.stock = false; $('q').value = ''; $('f-stock').checked = false; dessiner(); }
    else if (a === 'nouveau') ouvrirArticle(null);
    else if (a === 'modifier') ouvrirArticle(id);
    else if (a === 'categories') gererCategories();
    else if (a === 'stock') { b.disabled = true; try { maj(await api('stockArticle', { id, delta: Number(b.dataset.v) })); } catch (err) { toast(err.message, true); } finally { b.disabled = false; } }
  });

  // ---------- fiche d'une pièce ----------
  function voirArticle(id) {
    const a = article(id); if (!a) return;
    const st = [['Dégâts', a.degats], ['Armure', a.armure], ['Poids', a.poids]].filter(x => x[1] !== '');
    let q = 1;
    fenetre({ titre: a.nom, large: true, cls: 'fiche', html:
      '<div class="fiche-grille"><div class="fiche-visu' + (a.modele ? ' en-3d' : '') + '">' + (a.modele ? vue3d(a) : a.image ? '<img src="' + esc(a.image) + '" alt="' + esc(a.nom) + '">' : silhouette(iconeDe(a))) + '</div><div>' +
      '<p class="chemin">' + esc(cheminCat(a.categorie)) + (a.materiau ? ' · ' + esc(a.materiau) : '') + '</p>' +
      (st.length ? '<dl class="fiche-stats">' + st.map(x => '<div><dt>' + x[0] + '</dt><dd>' + fmtN(x[1]) + '</dd></div>').join('') + '</dl>' : '') +
      (a.description ? '<p class="fiche-desc">' + esc(a.description) + '</p>' : '') +
      '<p class="dispo ' + (a.stock ? 'ok' : 'cde') + '"><i></i>' + (a.stock ? 'En stock : <b>' + fmtN(a.stock) + '</b>' : 'Sur commande : Frash la forgera pour vous') + '</p>' +
      '<p class="fiche-prix"><b>' + fmtN(a.prix) + '</b> septime' + (a.prix >= 2 ? 's' : '') + ' <small>la pièce</small></p>' +
      '<div class="qte grande"><button type="button" id="fq-m" aria-label="Une de moins">−</button><output id="fq">1</output><button type="button" id="fq-p" aria-label="Une de plus">+</button></div><p class="aide" id="fq-aide"></p></div></div>',
      ouvert: () => {
        if (a.modele) {
          const boite = $('f-corps').querySelector('.fiche-visu'), mv = boite.querySelector('model-viewer'), ch = boite.querySelector('.mv-charge');
          chargerVisionneuse().catch(() => { boite.classList.remove('en-3d'); boite.innerHTML = a.image ? '<img src="' + esc(a.image) + '" alt="' + esc(a.nom) + '">' : silhouette(iconeDe(a)); });
          mv.addEventListener('progress', e => { const v = e.detail.totalProgress; ch.lastElementChild.textContent = Math.round(v * 100) + ' %'; ch.hidden = v >= 1; });
          mv.addEventListener('error', () => { ch.hidden = false; ch.textContent = 'Le modèle 3D n\'a pas pu être chargé.'; });
          boite.querySelector('.mv-plein').onclick = () => {
            const d = document;
            if (d.fullscreenElement) return d.exitFullscreen();
            (boite.requestFullscreen || boite.webkitRequestFullscreen || (() => {})).call(boite);
          };
        }
        const majQ = () => { $('fq').textContent = q; const deja = PANIER[a.id] || 0, sur = Math.max(0, deja + q - a.stock); $('fq-aide').textContent = (deja ? deja + ' déjà dans le panier. ' : '') + (sur ? (sur === deja + q ? 'Sur commande.' : 'Dont ' + sur + ' sur commande.') : ''); };
        $('fq-m').onclick = () => { q = Math.max(1, q - 1); majQ(); }; $('fq-p').onclick = () => { q = Math.min(99, q + 1); majQ(); }; majQ();
      },
      boutons: [{ t: 'Fermer' }].concat(edition() ? [{ t: 'Modifier', f: async () => { setTimeout(() => ouvrirArticle(a.id), 0); } }] : [], [{ t: 'Ajouter au panier', cls: 'braise', f: async () => { ajouter(a.id, q); dessiner(); } }]) });
  }

  // ---------- forgeron : connexion ----------
  async function demarrer() {
    lireAdresse();
    S.jeton = lire('forge-jeton');
    if (S.jeton) {
      try { S.d = await window.appelServeur('appel', [S.jeton, 'donnees', {}]); S.edition = lire('forge-edition') !== '0'; lireAdresse(); return dessiner(); }
      catch (e) { S.jeton = null; ecrire('forge-jeton', null); }
    }
    try { S.d = await window.appelServeur('catalogue', []); lireAdresse(); dessiner(); }
    catch (err) { $('grille').innerHTML = '<div class="vide"><p>La forge ne répond pas : ' + esc(err.message) + '</p><button type="button" class="btn" onclick="location.reload()">Réessayer</button></div>'; }
  }
  async function ouvrirConnexion() {
    let e; try { e = await window.appelServeur('etatConnexion', []); } catch (err) { return toast(err.message, true); }
    const dernier = lire('forge-nom');
    fenetre({ titre: 'Espace forgeron', html:
      '<p class="aide">Réservé à Frash et à ceux à qui il a ouvert un compte. Les clients n\'ont pas besoin de se connecter.</p>' +
      liste('cx-nom', 'Compte', e.comptes.map(c => [c.nom, c.nom + ' — ' + c.role]), dernier || (e.comptes[0] && e.comptes[0].nom)) +
      champ('cx-mdp', 'Mot de passe', '', 'type="password" autocomplete="current-password"') + '<p class="aide" id="cx-aide"></p>',
      ouvert: () => {
        const aide = () => { const c = e.comptes.find(x => x.nom === $('cx-nom').value); $('cx-aide').textContent = c && !c.aMdp ? 'Première connexion : choisissez votre mot de passe (4 caractères au moins).' : ''; };
        $('cx-nom').onchange = aide; aide();
        $('cx-mdp').addEventListener('keydown', ev => { if (ev.key === 'Enter') $('f-boutons').lastElementChild.click(); });
        setTimeout(() => $('cx-mdp').focus(), 40);
      },
      boutons: [{ t: 'Annuler' }, { t: 'Entrer', cls: 'braise', f: async () => {
        const r = await window.appelServeur('connexion', [val('cx-nom'), $('cx-mdp').value]);
        S.jeton = r.jeton; S.d = r.donnees; S.edition = true; ecrire('forge-jeton', r.jeton); ecrire('forge-nom', val('cx-nom')); ecrire('forge-edition', '1');
        dessiner(); toast(r.premiere ? 'Bienvenue ! Votre mot de passe est enregistré.' : 'Bienvenue à la forge, ' + S.d.moi.nom + '.'); } }] });
  }
  async function quitter(silence) {
    if (S.jeton && !silence) window.appelServeur('deconnexion', [S.jeton]).catch(() => {});
    S.jeton = null; ecrire('forge-jeton', null); fermer();
    try { S.d = await window.appelServeur('catalogue', []); } catch (e) { /* garde l'affichage */ }
    dessiner();
  }
  $('zone-forgeron').addEventListener('click', e => {
    if (e.target.closest('#connexion')) return ouvrirConnexion();
    const m = $('menu'); if (!m) return;
    if (e.target.closest('#menu-forge')) { m.hidden = !m.hidden; $('menu-forge').setAttribute('aria-expanded', !m.hidden); return; }
    const b = e.target.closest('[data-m]'); if (!b) return;
    m.hidden = true;
    ({ mdp: ouvrirMdp, comptes: gererComptes, reglages: ouvrirReglages, quitter: () => quitter(false) })[b.dataset.m]();
  });
  $('zone-forgeron').addEventListener('change', e => { if (e.target.id === 'm-edition') { S.edition = e.target.checked; ecrire('forge-edition', S.edition ? '1' : '0'); dessiner(); } });
  document.addEventListener('click', e => { const m = $('menu'); if (m && !m.hidden && !e.target.closest('.forgeron')) m.hidden = true; });

  // ---------- forgeron : pièces ----------
  function optionsCategories() {
    return racines().map(r => { const e = enfants(r.id); return e.length ? { groupe: r.nom, opts: [[r.id, r.nom + ' (sans sous-onglet)']].concat(e.map(c => [c.id, r.nom + ' › ' + c.nom])) } : [r.id, r.nom]; });
  }
  function ouvrirArticle(id) {
    const a = id ? article(id) : null;
    const feuille = r => r ? (enfants(r.id)[0] || r).id : '';
    const defCat = a ? a.categorie : S.sous || (S.cat ? feuille(cat(S.cat)) : feuille(racines()[0]));
    if (!cats().length) return toast('Créez d\'abord une catégorie.', true);
    fenetre({ titre: a ? 'Modifier : ' + a.nom : 'Nouvelle pièce', large: true, html:
      '<div class="rang">' + champ('a-nom', 'Nom de la pièce', a && a.nom, 'maxlength="80" placeholder="Ex. : Épée d\'acier trempé"') + liste('a-cat', 'Catégorie', optionsCategories(), defCat) + '</div>' +
      '<div class="rang">' + champ('a-mat', 'Matériau', a && a.materiau, 'maxlength="40" list="a-mats" placeholder="Ex. : Acier"') + champ('a-prix', 'Prix (septimes)', a ? a.prix : '', 'type="number" min="0" step="0.01" inputmode="decimal"') + champ('a-stock', 'En stock', a ? a.stock : 0, 'type="number" min="0" step="1" inputmode="numeric"', '0 = « Sur commande »') + '</div>' +
      '<datalist id="a-mats">' + [...new Set(MATERIAUX.concat(articles().map(x => x.materiau).filter(Boolean)))].map(m => '<option value="' + esc(m) + '">').join('') + '</datalist>' +
      '<div class="rang trois">' + champ('a-deg', 'Dégâts', a ? a.degats : '', 'type="number" min="0" step="0.1" inputmode="decimal"', 'Vide si sans objet') + champ('a-arm', 'Armure', a ? a.armure : '', 'type="number" min="0" step="0.1" inputmode="decimal"', 'Vide si sans objet') + champ('a-poids', 'Poids', a ? a.poids : '', 'type="number" min="0" step="0.1" inputmode="decimal"') + '</div>' +
      zone('a-desc', 'Description RP', a && a.description, 600) +
      champ('a-modele', 'Modèle 3D', a && a.modele, 'maxlength="120" list="a-modeles" placeholder="Ex. : modeles/steel-cuirasse.glb" autocomplete="off"', 'Fichier .glb du dossier modeles du site. Vide = silhouette.') + '<datalist id="a-modeles"></datalist>' +
      caseC('a-actif', 'Visible dans le catalogue', a ? a.actif : true) +
      '<p class="aide">Image : bientôt. En attendant, la carte affiche la silhouette de sa catégorie.</p>',
      ouvert: () => { fetch('modeles/liste.json', { cache: 'no-cache' }).then(r => r.json()).then(l => { const d = $('a-modeles'); if (d && Array.isArray(l)) d.innerHTML = l.map(m => '<option value="' + esc(m.fichier) + '">' + esc(m.nom || '') + '</option>').join(''); }).catch(() => {}); },
      boutons: (a ? [{ t: 'Supprimer', cls: 'danger gauche', confirmer: 'Supprimer pour de bon ?', f: async () => { maj(await api('supprimerArticle', { id: a.id })); delete PANIER[a.id]; sauverPanier(); toast('Pièce supprimée.'); } }] : []).concat([{ t: 'Annuler' }, { t: a ? 'Enregistrer' : 'Ajouter au catalogue', cls: 'braise', f: async () => {
        maj(await api('enregistrerArticle', { id: a ? a.id : '', nom: val('a-nom'), categorie: val('a-cat'), materiau: val('a-mat'), prix: val('a-prix'), stock: val('a-stock') || 0, degats: val('a-deg'), armure: val('a-arm'), poids: val('a-poids'), description: val('a-desc'), modele: val('a-modele'), actif: val('a-actif') }));
        toast(a ? 'Pièce enregistrée.' : 'Pièce ajoutée au catalogue.'); } }]) });
  }

  // ---------- forgeron : onglets et catégories ----------
  function gererCategories() {
    const ligne = (c, sous) => '<li class="' + (sous ? 'k-sous' : 'k-racine') + '" data-id="' + esc(c.id) + '">' + silhouette(c.icone, 'ic') + '<span class="k-nom">' + esc(c.nom) + '</span><small>' + articles().filter(a => a.categorie === c.id).length + ' pièce(s)</small>' +
      '<span class="k-act"><button type="button" class="btn petit" data-k="haut" aria-label="Monter">↑</button><button type="button" class="btn petit" data-k="bas" aria-label="Descendre">↓</button><button type="button" class="btn petit" data-k="modif">Modifier</button>' + (sous ? '' : '<button type="button" class="btn petit" data-k="sous">+ Sous-onglet</button>') + '<button type="button" class="btn petit danger" data-k="suppr" aria-label="Supprimer">✕</button></span></li>';
    fenetre({ titre: 'Onglets et catégories', large: true, html:
      '<p class="aide">Les onglets principaux s\'affichent en haut du catalogue ; leurs sous-onglets apparaissent quand on en ouvre un. On ne peut supprimer qu\'une catégorie vide.</p>' +
      '<ul class="k-arbre">' + racines().map(r => ligne(r, false) + enfants(r.id).map(e => ligne(e, true)).join('')).join('') + '</ul>',
      ouvert: () => {
        $('f-corps').querySelector('.k-arbre').addEventListener('click', async e => {
          const b = e.target.closest('[data-k]'); if (!b) return;
          const id = b.closest('li').dataset.id, k = b.dataset.k;
          if (k === 'modif') return ouvrirCategorie(id, null);
          if (k === 'sous') return ouvrirCategorie(null, id);
          if (k === 'suppr' && b.dataset.sur !== '1') { b.dataset.sur = '1'; b.textContent = 'Sûr ?'; return; }
          try { maj(await api(k === 'suppr' ? 'supprimerCategorie' : 'deplacerCategorie', { id, sens: k === 'haut' ? -1 : 1 })); gererCategories(); }
          catch (err) { $('f-erreur').textContent = err.message; }
        });
      },
      boutons: [{ t: '+ Onglet principal', cls: 'gauche', f: async () => { setTimeout(() => ouvrirCategorie(null, ''), 0); } }, { t: 'Fermer' }] });
  }
  function ouvrirCategorie(id, parent) {
    const c = id ? cat(id) : null, p = c ? c.parent : parent;
    let icone = c ? c.icone : (p && cat(p) ? cat(p).icone : 'enclume');
    fenetre({ titre: c ? 'Modifier : ' + c.nom : p ? 'Nouveau sous-onglet de ' + cat(p).nom : 'Nouvel onglet principal', html:
      champ('k-nom', 'Nom', c && c.nom, 'maxlength="40" placeholder="Ex. : Une main"') +
      (c && !enfants(c.id).length ? liste('k-parent', 'Place', [['', 'Onglet principal']].concat(racines().filter(r => r.id !== c.id).map(r => [r.id, 'Sous-onglet de ' + r.nom])), p) : '') +
      '<div class="champ"><span class="lib">Silhouette (affichée tant qu\'une pièce n\'a pas d\'image)</span><div class="icones" role="radiogroup">' +
      Object.keys(ICONES).map(k => '<button type="button" role="radio" aria-checked="' + (k === icone) + '" class="' + (k === icone ? 'on' : '') + '" data-ic="' + k + '" title="' + NOMS_ICONES[k] + '">' + silhouette(k, 'ic') + '</button>').join('') + '</div></div>',
      ouvert: () => { $('f-corps').querySelector('.icones').addEventListener('click', e => { const b = e.target.closest('[data-ic]'); if (!b) return; icone = b.dataset.ic; $('f-corps').querySelectorAll('.icones button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); }); },
      boutons: [{ t: 'Retour', f: async () => { setTimeout(gererCategories, 0); } }, { t: 'Enregistrer', cls: 'braise', f: async () => {
        maj(await api('enregistrerCategorie', { id: c ? c.id : '', nom: val('k-nom'), parent: $('k-parent') ? val('k-parent') : p || '', icone }));
        setTimeout(gererCategories, 0); toast('Catégorie enregistrée.'); } }] });
  }

  // ---------- forgeron : compte, comptes, réglages ----------
  function ouvrirMdp() {
    fenetre({ titre: 'Mon mot de passe', html: champ('m-a', 'Mot de passe actuel', '', 'type="password" autocomplete="current-password"') + champ('m-n', 'Nouveau mot de passe', '', 'type="password" autocomplete="new-password"') + champ('m-c', 'Confirmer', '', 'type="password" autocomplete="new-password"'),
      boutons: [{ t: 'Annuler' }, { t: 'Changer', cls: 'braise', f: async () => { if ($('m-n').value !== $('m-c').value) throw new Error('Les deux mots de passe ne sont pas identiques.'); await api('monMotDePasse', { ancien: $('m-a').value, nouveau: $('m-n').value }); toast('Mot de passe changé.'); } }] });
  }
  function gererComptes() {
    fenetre({ titre: 'Comptes', html: '<table class="tab"><tbody>' + S.d.comptes.map(c => '<tr><td><b>' + esc(c.nom) + '</b> <small>' + esc(c.role) + (c.admin === '1' ? ' · administrateur' : '') + (c.actif === '1' ? '' : ' · désactivé') + (c.aMdp ? '' : ' · sans mot de passe') + '</small></td><td class="d"><button type="button" class="btn petit" data-c="' + esc(c.nom) + '">Modifier</button></td></tr>').join('') + '</tbody></table>',
      ouvert: () => { $('f-corps').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) ouvrirCompte(b.dataset.c); }); },
      boutons: [{ t: '+ Compte', cls: 'gauche', f: async () => { setTimeout(() => ouvrirCompte(null), 0); } }, { t: 'Fermer' }] });
  }
  function ouvrirCompte(nom) {
    const c = nom ? S.d.comptes.find(x => x.nom === nom) : null;
    fenetre({ titre: c ? 'Compte : ' + c.nom : 'Nouveau compte', html:
      '<div class="rang">' + champ('c-nom', 'Nom', c && c.nom, 'maxlength="40"') + champ('c-role', 'Rôle', c ? c.role : 'Apprenti', 'maxlength="40"') + '</div>' +
      champ('c-mdp', c ? 'Nouveau mot de passe (vide = inchangé)' : 'Mot de passe', '', 'type="password" autocomplete="new-password"') +
      caseC('c-admin', 'Administrateur (gère les comptes et les réglages)', c ? c.admin === '1' : false) + (c ? caseC('c-actif', 'Compte actif', c.actif === '1') : ''),
      boutons: [{ t: 'Retour', f: async () => { setTimeout(gererComptes, 0); } }, { t: 'Enregistrer', cls: 'braise', f: async () => {
        maj(await api('enregistrerCompte', { ancien: c ? c.nom : '', nom: val('c-nom'), role: val('c-role'), mdp: $('c-mdp').value, admin: val('c-admin'), actif: c ? val('c-actif') : true }));
        setTimeout(gererComptes, 0); toast('Compte enregistré.'); } }] });
  }
  function ouvrirReglages() {
    const p = S.d.params;
    fenetre({ titre: 'Réglages du site', large: true, html: '<div class="rang">' + champ('r-nom', 'Nom de la forge', p.nom, 'maxlength="60"') + champ('r-st', 'Devise', p.sous_titre, 'maxlength="100"') + '</div>' +
      zone('r-an', 'Annonce en haut du catalogue (facultatif)', p.annonce) + zone('r-co', 'Mot pour les clients (sous le panier et en bas de page)', p.contact),
      boutons: [{ t: 'Annuler' }, { t: 'Enregistrer', cls: 'braise', f: async () => { maj(await api('parametres', { nom: val('r-nom'), sous_titre: val('r-st'), annonce: val('r-an'), contact: val('r-co') })); toast('Réglages enregistrés.'); } }] });
  }

  demarrer();
})();
