/*
 * Serveur de la Forge de Frash sur Cloudflare (worker « forge-frash »).
 * Fait tourner serveur/Code.js (écrit comme un script Google Apps Script) sur une base D1 :
 * cet adaptateur imite SpreadsheetApp, PropertiesService, CacheService, LockService et Utilities.
 * Repris tel quel de l'adaptateur du serveur « tavernes » : mêmes tables (forge-frash_lignes / _props / _cache).
 * NE PAS MODIFIER worker.js : il est reconstruit par « npm run api:publier » à partir de ce fichier et de Code.js.
 */
import { createHash, randomUUID } from "node:crypto";
const __name = (f) => f;
var FUSEAU = "Europe/Paris";
var ENTETES = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
var nomTable = /* @__PURE__ */ __name((appli, quoi) => '"' + appli + "_" + quoi + '"', "nomTable");
var versJson = /* @__PURE__ */ __name((v) => v instanceof Date ? { $d: v.getTime() } : v === void 0 ? "" : v, "versJson");
var depuisJson = /* @__PURE__ */ __name((v) => v && typeof v === "object" && "$d" in v ? new Date(v.$d) : v, "depuisJson");
var FORMATS = {};
function morceaux(d, tz) {
  const z = tz || FUSEAU;
  const f = FORMATS[z] || (FORMATS[z] = new Intl.DateTimeFormat("fr-FR", { timeZone: z, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }));
  const p = {};
  f.formatToParts(d).forEach((x) => {
    p[x.type] = x.value;
  });
  return p;
}
__name(morceaux, "morceaux");
function formatDate(d, tz, f) {
  const p = morceaux(d, tz);
  const v = { yyyy: p.year, yy: p.year.slice(2), MM: p.month, dd: p.day, HH: p.hour, mm: p.minute, ss: p.second };
  return String(f).replace(/'([^']*)'|yyyy|yy|MM|dd|HH|mm|ss/g, (m, lit) => lit !== void 0 ? lit : v[m]);
}
__name(formatDate, "formatDate");
function heureLocale(txt, tz) {
  const m = String(txt).match(/^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d))?)?/);
  if (!m) return /* @__PURE__ */ new Date(NaN);
  const utc = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  const p = morceaux(new Date(utc), tz);
  const vu = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return new Date(utc - (vu - utc));
}
__name(heureLocale, "heureLocale");
function classeurMemoire(etat) {
  const feuille = /* @__PURE__ */ __name((nom) => {
    const L = /* @__PURE__ */ __name(() => etat.feuilles[nom], "L");
    const derniere = /* @__PURE__ */ __name(() => {
      const t = L();
      let n = t.length;
      while (n > 0 && t[n - 1].v.every((x) => x === "" || x == null)) n--;
      return n;
    }, "derniere");
    const ligne = /* @__PURE__ */ __name((i) => {
      const t = L();
      while (t.length <= i) t.push({ rid: 0, v: [], modif: true });
      return t[i];
    }, "ligne");
    const f = {
      getName: /* @__PURE__ */ __name(() => nom, "getName"),
      setName(n) {
        etat.feuilles[n] = L();
        delete etat.feuilles[nom];
        L().forEach((l) => {
          l.modif = true;
        });
        etat.renommees.push([nom, n]);
        nom = n;
        return f;
      },
      getLastRow: derniere,
      getLastColumn: /* @__PURE__ */ __name(() => Math.max(0, ...L().map((l) => l.v.length)), "getLastColumn"),
      getMaxRows: /* @__PURE__ */ __name(() => Math.max(1e3, L().length), "getMaxRows"),
      getMaxColumns: /* @__PURE__ */ __name(() => 26, "getMaxColumns"),
      setFrozenRows: /* @__PURE__ */ __name(() => f, "setFrozenRows"),
      setColumnWidth: /* @__PURE__ */ __name(() => f, "setColumnWidth"),
      autoResizeColumns: /* @__PURE__ */ __name(() => f, "autoResizeColumns"),
      hideSheet: /* @__PURE__ */ __name(() => f, "hideSheet"),
      deleteRow(i) {
        const [l] = L().splice(i - 1, 1);
        if (l && l.rid) etat.supprimees.push(l.rid);
      },
      deleteRows(i, n) {
        L().splice(i - 1, n).forEach((l) => {
          if (l.rid) etat.supprimees.push(l.rid);
        });
      },
      appendRow(r) {
        const l = ligne(derniere());
        l.v = r.map(versJson);
        l.modif = true;
        return f;
      },
      getDataRange() {
        return f.getRange(1, 1, Math.max(1, derniere()), Math.max(1, f.getLastColumn()));
      },
      clear() {
        L().forEach((l) => {
          l.v = [];
          l.modif = true;
        });
        return f;
      },
      getRange(r, c, nr = 1, nc = 1) {
        if (typeof r === "string") {
          const F = { setNumberFormat: /* @__PURE__ */ __name(() => F, "setNumberFormat"), setFontWeight: /* @__PURE__ */ __name(() => F, "setFontWeight"), setBackground: /* @__PURE__ */ __name(() => F, "setBackground"), setFontColor: /* @__PURE__ */ __name(() => F, "setFontColor") };
          return F;
        }
        const P = {
          setNumberFormat: /* @__PURE__ */ __name(() => P, "setNumberFormat"),
          setNumberFormats: /* @__PURE__ */ __name(() => P, "setNumberFormats"),
          setFontWeight: /* @__PURE__ */ __name(() => P, "setFontWeight"),
          setBackground: /* @__PURE__ */ __name(() => P, "setBackground"),
          setFontColor: /* @__PURE__ */ __name(() => P, "setFontColor"),
          setHorizontalAlignment: /* @__PURE__ */ __name(() => P, "setHorizontalAlignment"),
          setWrap: /* @__PURE__ */ __name(() => P, "setWrap"),
          getRow: /* @__PURE__ */ __name(() => r, "getRow"),
          getColumn: /* @__PURE__ */ __name(() => c, "getColumn"),
          getNumRows: /* @__PURE__ */ __name(() => nr, "getNumRows"),
          getNumColumns: /* @__PURE__ */ __name(() => nc, "getNumColumns"),
          clearContent() {
            for (let i = 0; i < nr; i++) {
              const l = L()[r - 1 + i];
              if (!l) continue;
              for (let j = 0; j < nc; j++) l.v[c - 1 + j] = "";
              l.modif = true;
            }
            return P;
          },
          getValue() {
            const l = L()[r - 1];
            const v = l ? l.v[c - 1] : "";
            return v == null ? "" : depuisJson(v);
          },
          setValue(v) {
            const l = ligne(r - 1);
            l.v[c - 1] = versJson(v);
            l.modif = true;
            return P;
          },
          getValues() {
            const o = [];
            for (let i = 0; i < nr; i++) {
              const l = L()[r - 1 + i], x = [];
              for (let j = 0; j < nc; j++) {
                const v = l ? l.v[c - 1 + j] : "";
                x.push(v == null ? "" : depuisJson(v));
              }
              o.push(x);
            }
            return o;
          },
          getDisplayValues() {
            return P.getValues().map((l) => l.map(String));
          },
          setValues(vs) {
            vs.forEach((x, i) => {
              const l = ligne(r - 1 + i);
              x.forEach((v, j) => {
                l.v[c - 1 + j] = versJson(v);
              });
              l.modif = true;
            });
            return P;
          }
        };
        return P;
      }
    };
    return f;
  }, "feuille");
  const C = {
    getId: /* @__PURE__ */ __name(() => "d1", "getId"),
    getUrl: /* @__PURE__ */ __name(() => "", "getUrl"),
    getName: /* @__PURE__ */ __name(() => "Base D1", "getName"),
    getSheetByName: /* @__PURE__ */ __name((n) => etat.feuilles[n] ? feuille(n) : null, "getSheetByName"),
    getSheets: /* @__PURE__ */ __name(() => Object.keys(etat.feuilles).map(feuille), "getSheets"),
    insertSheet(n) {
      if (!etat.feuilles[n]) etat.feuilles[n] = [];
      return feuille(n);
    },
    deleteSheet(f) {
      const n = f.getName();
      (etat.feuilles[n] || []).forEach((l) => {
        if (l.rid) etat.supprimees.push(l.rid);
      });
      delete etat.feuilles[n];
    }
  };
  return C;
}
__name(classeurMemoire, "classeurMemoire");
function services(appli, etat) {
  const classeur = classeurMemoire(etat);
  const P = etat.props, cache = etat.cache;
  const props = {
    getProperty: /* @__PURE__ */ __name((k) => k in P ? P[k] : null, "getProperty"),
    setProperty(k, v) {
      P[k] = String(v);
      etat.propsModif[k] = true;
      return props;
    },
    setProperties(o) {
      Object.keys(o).forEach((k) => props.setProperty(k, o[k]));
      return props;
    },
    deleteProperty(k) {
      delete P[k];
      etat.propsModif[k] = true;
      return props;
    },
    getProperties: /* @__PURE__ */ __name(() => Object.assign({}, P), "getProperties"),
    getKeys: /* @__PURE__ */ __name(() => Object.keys(P), "getKeys")
  };
  const maintenant = /* @__PURE__ */ __name(() => Date.now(), "maintenant");
  const cacheSvc = {
    get: /* @__PURE__ */ __name((k) => {
      const e = cache[k];
      return e && e.fin > maintenant() ? e.v : null;
    }, "get"),
    put(k, v, s = 600) {
      const duree = Math.min(21600, s) * 1e3, e = cache[k];
      if (e && e.v === String(v) && e.fin - maintenant() > duree / 2) return;
      cache[k] = { v: String(v), fin: maintenant() + duree };
      etat.cacheModif[k] = true;
    },
    remove(k) {
      delete cache[k];
      etat.cacheModif[k] = true;
    },
    getAll: /* @__PURE__ */ __name((ks) => {
      const o = {};
      ks.forEach((k) => {
        const v = cacheSvc.get(k);
        if (v != null) o[k] = v;
      });
      return o;
    }, "getAll"),
    putAll(o, s) {
      Object.keys(o).forEach((k) => cacheSvc.put(k, o[k], s));
    }
  };
  const lireDecl = /* @__PURE__ */ __name(() => {
    try {
      return JSON.parse(P.__DECLENCHEURS__ || "[]");
    } catch (e) {
      return [];
    }
  }, "lireDecl");
  const ecrireDecl = /* @__PURE__ */ __name((l) => props.setProperty("__DECLENCHEURS__", JSON.stringify(l)), "ecrireDecl");
  const declencheur = /* @__PURE__ */ __name((d) => ({ getHandlerFunction: /* @__PURE__ */ __name(() => d.fn, "getHandlerFunction"), getUniqueId: /* @__PURE__ */ __name(() => d.id, "getUniqueId"), _d: d }), "declencheur");
  const octets = /* @__PURE__ */ __name((o) => Array.isArray(o) ? Uint8Array.from(o.map((b) => b & 255)) : new TextEncoder().encode(String(o)), "octets");
  const b64 = /* @__PURE__ */ __name((u8) => {
    let s = "";
    u8.forEach((b) => {
      s += String.fromCharCode(b);
    });
    return btoa(s);
  }, "b64");
  return {
    SpreadsheetApp: { openById: /* @__PURE__ */ __name(() => classeur, "openById"), getActiveSpreadsheet: /* @__PURE__ */ __name(() => classeur, "getActiveSpreadsheet"), create: /* @__PURE__ */ __name(() => classeur, "create"), flush() {
    } },
    PropertiesService: { getScriptProperties: /* @__PURE__ */ __name(() => props, "getScriptProperties"), getDocumentProperties: /* @__PURE__ */ __name(() => props, "getDocumentProperties") },
    CacheService: { getScriptCache: /* @__PURE__ */ __name(() => cacheSvc, "getScriptCache"), getDocumentCache: /* @__PURE__ */ __name(() => cacheSvc, "getDocumentCache") },
    LockService: { getScriptLock: /* @__PURE__ */ __name(() => ({ waitLock() {
    }, tryLock: /* @__PURE__ */ __name(() => true, "tryLock"), releaseLock() {
    }, hasLock: /* @__PURE__ */ __name(() => true, "hasLock") }), "getScriptLock"), getDocumentLock: /* @__PURE__ */ __name(() => ({ waitLock() {
    }, tryLock: /* @__PURE__ */ __name(() => true, "tryLock"), releaseLock() {
    } }), "getDocumentLock") },
    Session: { getScriptTimeZone: /* @__PURE__ */ __name(() => FUSEAU, "getScriptTimeZone"), getActiveUser: /* @__PURE__ */ __name(() => ({ getEmail: /* @__PURE__ */ __name(() => "", "getEmail") }), "getActiveUser") },
    Logger: { log: /* @__PURE__ */ __name((...a) => console.log("[" + appli + "]", ...a), "log") },
    Utilities: {
      getUuid: /* @__PURE__ */ __name(() => randomUUID(), "getUuid"),
      sleep() {
      },
      formatDate,
      parseDate: /* @__PURE__ */ __name((txt, tz) => heureLocale(txt, tz), "parseDate"),
      DigestAlgorithm: { SHA_256: "sha256", SHA_1: "sha1", MD5: "md5" },
      Charset: { UTF_8: "utf8" },
      computeDigest: /* @__PURE__ */ __name((algo, txt) => [...createHash(algo).update(octets(txt)).digest()].map((b) => b > 127 ? b - 256 : b), "computeDigest"),
      base64Encode: /* @__PURE__ */ __name((o) => b64(octets(o)), "base64Encode"),
      base64EncodeWebSafe: /* @__PURE__ */ __name((o) => b64(octets(o)).replace(/\+/g, "-").replace(/\//g, "_"), "base64EncodeWebSafe"),
      newBlob() {
        throw new Error("Fonction indisponible sur ce serveur (g\xE9n\xE9ration de fichier c\xF4t\xE9 Google).");
      }
    },
    ScriptApp: {
      WeekDay: { MONDAY: "MONDAY", TUESDAY: "TUESDAY", WEDNESDAY: "WEDNESDAY", THURSDAY: "THURSDAY", FRIDAY: "FRIDAY", SATURDAY: "SATURDAY", SUNDAY: "SUNDAY" },
      getProjectTriggers: /* @__PURE__ */ __name(() => lireDecl().map(declencheur), "getProjectTriggers"),
      deleteTrigger(t) {
        ecrireDecl(lireDecl().filter((d) => d.id !== t.getUniqueId()));
      },
      newTrigger(fn) {
        const d = { id: randomUUID().slice(0, 8), fn, heure: 5 };
        const T = { timeBased: /* @__PURE__ */ __name(() => T, "timeBased"), onWeekDay: /* @__PURE__ */ __name(() => T, "onWeekDay"), everyWeeks: /* @__PURE__ */ __name(() => T, "everyWeeks"), inTimezone: /* @__PURE__ */ __name(() => T, "inTimezone"), atHour(h) {
          d.heure = h;
          return T;
        }, nearMinute: /* @__PURE__ */ __name(() => T, "nearMinute"), create() {
          ecrireDecl(lireDecl().concat([d]));
          return declencheur(d);
        } };
        return T;
      }
    },
    ContentService: { MimeType: { JSON: "json", TEXT: "text" }, createTextOutput: /* @__PURE__ */ __name((t) => ({ texte: t, setMimeType() {
      return this;
    }, getContent() {
      return this.texte;
    } }), "createTextOutput") },
    HtmlService: { XFrameOptionsMode: {}, createHtmlOutput: /* @__PURE__ */ __name((h) => ({ getContent: /* @__PURE__ */ __name(() => h, "getContent"), setTitle() {
      return this;
    } }), "createHtmlOutput") },
    MailApp: { sendEmail() {
    } },
    UrlFetchApp: { fetch() {
      throw new Error("Appels externes indisponibles.");
    } }
  };
}
__name(services, "services");
var SCHEMA_SQL = /* @__PURE__ */ __name((appli) => [
  "CREATE TABLE IF NOT EXISTS " + nomTable(appli, "lignes") + " (rid INTEGER PRIMARY KEY, feuille TEXT NOT NULL, pos REAL NOT NULL, v TEXT NOT NULL)",
  'CREATE INDEX IF NOT EXISTS "' + appli + '_lignes_ordre" ON ' + nomTable(appli, "lignes") + " (feuille, pos, rid)",
  "CREATE TABLE IF NOT EXISTS " + nomTable(appli, "props") + " (k TEXT PRIMARY KEY, v TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS " + nomTable(appli, "cache") + " (k TEXT PRIMARY KEY, v TEXT NOT NULL, fin INTEGER NOT NULL)"
], "SCHEMA_SQL");
var PRETES = {};
async function preparer(db, appli) {
  if (PRETES[appli]) return;
  await db.batch(SCHEMA_SQL(appli).map((s) => db.prepare(s)));
  PRETES[appli] = true;
}
__name(preparer, "preparer");
async function charger(db, appli) {
  await preparer(db, appli);
  const [l, p, c] = await db.batch([
    db.prepare("SELECT rid, feuille, pos, v FROM " + nomTable(appli, "lignes") + " ORDER BY feuille, pos, rid"),
    db.prepare("SELECT k, v FROM " + nomTable(appli, "props")),
    db.prepare("SELECT k, v, fin FROM " + nomTable(appli, "cache") + " WHERE fin > ?").bind(Date.now())
  ]);
  const etat = { feuilles: {}, maxPos: {}, props: {}, cache: {}, supprimees: [], renommees: [], propsModif: {}, cacheModif: {} };
  (l.results || []).forEach((r) => {
    (etat.feuilles[r.feuille] = etat.feuilles[r.feuille] || []).push({ rid: r.rid, pos: r.pos, v: JSON.parse(r.v), orig: r.v, nom: r.feuille, modif: false });
    etat.maxPos[r.feuille] = Math.max(etat.maxPos[r.feuille] || 0, r.pos);
  });
  (p.results || []).forEach((r) => {
    etat.props[r.k] = r.v;
  });
  (c.results || []).forEach((r) => {
    etat.cache[r.k] = { v: r.v, fin: r.fin };
  });
  return etat;
}
__name(charger, "charger");
async function enregistrer(db, appli, etat) {
  const T = nomTable(appli, "lignes"), maj = [], ajouts = [], suppr = etat.supprimees.slice();
  const vide = /* @__PURE__ */ __name((v) => v.every((x) => x === "" || x == null), "vide");
  Object.keys(etat.feuilles).forEach((nom) => {
    let pos = etat.maxPos[nom] || 0;
    etat.feuilles[nom].forEach((l) => {
      if (!l.modif) return;
      if (l.rid) {
        if (vide(l.v)) {
          suppr.push(l.rid);
          return;
        }
        const v = JSON.stringify(l.v);
        if (v !== l.orig || nom !== l.nom) maj.push({ r: l.rid, f: nom, v });
      } else if (!vide(l.v)) ajouts.push({ f: nom, p: ++pos, v: JSON.stringify(l.v) });
    });
  });
  const ops = [];
  const parPaquets = /* @__PURE__ */ __name((liste, n, fn) => {
    for (let i = 0; i < liste.length; i += n) ops.push(fn(liste.slice(i, i + n)));
  }, "parPaquets");
  parPaquets(maj, 500, (x) => db.prepare("UPDATE " + T + " SET v = json_extract(j.value, '$.v'), feuille = json_extract(j.value, '$.f') FROM json_each(?) AS j WHERE " + T + ".rid = json_extract(j.value, '$.r')").bind(JSON.stringify(x)));
  parPaquets(suppr, 500, (x) => db.prepare("DELETE FROM " + T + " WHERE rid IN (SELECT value FROM json_each(?))").bind(JSON.stringify(x)));
  parPaquets(ajouts, 500, (x) => db.prepare("INSERT INTO " + T + " (feuille, pos, v) SELECT json_extract(value, '$.f'), json_extract(value, '$.p'), json_extract(value, '$.v') FROM json_each(?)").bind(JSON.stringify(x)));
  const props = Object.keys(etat.propsModif);
  if (props.length) {
    const garder = props.filter((k) => k in etat.props).map((k) => ({ k, v: etat.props[k] })), oter = props.filter((k) => !(k in etat.props));
    if (garder.length) ops.push(db.prepare("INSERT OR REPLACE INTO " + nomTable(appli, "props") + " (k, v) SELECT json_extract(value, '$.k'), json_extract(value, '$.v') FROM json_each(?)").bind(JSON.stringify(garder)));
    if (oter.length) ops.push(db.prepare("DELETE FROM " + nomTable(appli, "props") + " WHERE k IN (SELECT value FROM json_each(?))").bind(JSON.stringify(oter)));
  }
  const cles = Object.keys(etat.cacheModif);
  if (cles.length) {
    const garder = cles.filter((k) => etat.cache[k]).map((k) => ({ k, v: etat.cache[k].v, fin: etat.cache[k].fin })), oter = cles.filter((k) => !etat.cache[k]);
    if (garder.length) ops.push(db.prepare("INSERT OR REPLACE INTO " + nomTable(appli, "cache") + " (k, v, fin) SELECT json_extract(value, '$.k'), json_extract(value, '$.v'), json_extract(value, '$.fin') FROM json_each(?)").bind(JSON.stringify(garder)));
    if (oter.length) ops.push(db.prepare("DELETE FROM " + nomTable(appli, "cache") + " WHERE k IN (SELECT value FROM json_each(?))").bind(JSON.stringify(oter)));
  }
  if (Math.random() < 0.05) ops.push(db.prepare("DELETE FROM " + nomTable(appli, "cache") + " WHERE fin < ?").bind(Date.now()));
  if (ops.length) await db.batch(ops);
}
__name(enregistrer, "enregistrer");

async function executer(env, appli, travail) {
  const fabrique = APPLIS[appli];
  const etat = await charger(env.DB, appli);
  const code = fabrique(services(appli, etat));
  const resultat = travail(code);
  await enregistrer(env.DB, appli, etat);
  return resultat;
}
const APPLI = "forge-frash";
const json = (o, statut) => new Response(JSON.stringify(o), { status: statut || 200, headers: Object.assign({ "Content-Type": "application/json; charset=utf-8" }, ENTETES) });
export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { headers: ENTETES });
    try {
      if (req.method !== "POST") return json({ ok: true, data: "La Forge de Frash — serveur en ligne" });
      const corps = await req.text();
      const sortie = await executer(env, APPLI, (c) => c.doPost({ postData: { contents: corps, type: "application/json" }, parameter: {} }));
      return new Response(sortie.texte, { headers: Object.assign({ "Content-Type": "application/json; charset=utf-8" }, ENTETES) });
    } catch (e) {
      return json({ ok: false, erreur: String(e && e.message || e) });
    }
  }
};
const APPLIS = {};

APPLIS[APPLI] = function (G) {
  const { SpreadsheetApp, PropertiesService, CacheService, LockService, Session, Logger, Utilities, ScriptApp, ContentService } = G;
  // ===== serveur/Code.js =====
/**
 * ============================================================
 *  LA FORGE DE FRASH — catalogue de la forge
 *  Tourne sur le worker Cloudflare « forge-frash » (serveur/cloudflare/, publié par « npm run api:publier »),
 *  données dans la base D1 « tavernes » (tables forge-frash_lignes / _props / _cache).
 *  Le catalogue se consulte sans compte ; Frash (et les comptes qu'il crée) le modifient.
 *  Aucune vente ici : le panier du site sert seulement à faire le compte, l'échange se fait en jeu.
 * ============================================================
 */

// ---------- Structure de la base ----------
const VERSION_ = '2';   // à augmenter quand on ajoute des colonnes (2 : colonne « modele » des articles)
const TABLES = {
  Comptes:    ['nom', 'role', 'admin', 'actif', 'mdp_hash', 'mdp_sel'],
  Categories: ['id', 'nom', 'parent', 'ordre', 'icone'],   // parent : id de la catégorie mère ('' = onglet principal) ; icone : silhouette affichée sans image
  Articles:   ['id', 'nom', 'categorie', 'materiau', 'prix', 'stock', 'degats', 'armure', 'poids', 'description', 'actif', 'ordre', 'image', 'modele', 'cree_le', 'modifie_le'],   // modele : chemin du .glb dans le site (ex. modeles/steel-cuirasse.glb)
  Parametres: ['cle', 'valeur']
};
const PARAMETRES_DEFAUT_ = { nom: 'La Forge de Frash', sous_titre: 'Armes et armures battues à la main', annonce: '', contact: 'Montrez votre panier à Frash en jeu : le paiement et la remise des pièces se font à la forge.' };
const CATEGORIES_DEPART_ = [
  ['Armes', 'epee', [['Une main', 'epee'], ['Deux mains', 'hache2'], ['Dagues', 'dague'], ['Arcs', 'arc'], ['Arbalètes', 'arbalete'], ['Flèches et carreaux', 'fleche']]],
  ['Torse', 'torse'], ['Casques', 'casque'], ['Gants', 'gant'], ['Bottes', 'botte'], ['Boucliers', 'bouclier'], ['Bijoux', 'bijou']
];
const ICONES_ = ['epee', 'hache', 'hache2', 'masse', 'dague', 'arc', 'arbalete', 'fleche', 'baton', 'torse', 'casque', 'gant', 'botte', 'bouclier', 'bijou', 'lingot', 'enclume'];
const DUREE_SESSION_ = 21600;   // 6 h, prolongée à chaque action

// ---------- Point d'entrée ----------
const PUBLIQUES_ = { catalogue: 1, etatConnexion: 1, connexion: 1, deconnexion: 1, appel: 1 };
function doPost(e) {
  let reponse;
  try {
    preparer_();
    const q = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!PUBLIQUES_[q.fn]) throw new Error('Fonction inconnue : ' + q.fn);
    const args = Array.isArray(q.args) ? q.args : [];
    const data = q.fn === 'catalogue' ? catalogue() : q.fn === 'etatConnexion' ? etatConnexion() : q.fn === 'connexion' ? connexion(args[0], args[1]) : q.fn === 'deconnexion' ? deconnexion(args[0]) : appel(args[0], args[1], args[2]);
    reponse = { ok: true, data };
  } catch (err) {
    reponse = { ok: false, erreur: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(reponse)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- Base ----------
function classeur_() { return SpreadsheetApp.getActiveSpreadsheet(); }
/** Crée les onglets manquants (et les colonnes ajoutées depuis), puis les données de départ la première fois. */
function preparer_() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('PRET') === VERSION_) return;
  const ss = classeur_();
  Object.keys(TABLES).forEach(n => {
    const f = ss.getSheetByName(n) || ss.insertSheet(n), cols = TABLES[n];
    const ent = f.getLastRow() ? f.getRange(1, 1, 1, Math.max(1, f.getLastColumn())).getValues()[0].map(String) : [];
    if (!ent.length || ent.every(x => !x)) f.getRange(1, 1, 1, cols.length).setValues([cols]);
    else { const manque = cols.filter(c => ent.indexOf(c) < 0); if (manque.length) f.getRange(1, ent.length + 1, 1, manque.length).setValues([manque]); }
  });
  if (!props.getProperty('PRET')) {
    Object.keys(PARAMETRES_DEFAUT_).forEach(k => ecrire_('Parametres', { cle: k, valeur: PARAMETRES_DEFAUT_[k] }, 'cle'));
    if (!lire_('Comptes').length) ecrire_('Comptes', { nom: 'Frash', role: 'Forgeron', admin: '1', actif: '1', mdp_hash: '', mdp_sel: '' }, 'nom');
    if (!lire_('Categories').length) CATEGORIES_DEPART_.forEach((c, i) => {
      const id = uid_('k'); ecrire_('Categories', { id, nom: c[0], parent: '', ordre: String(i + 1), icone: c[1] });
      (c[2] || []).forEach((s, j) => ecrire_('Categories', { id: uid_('k'), nom: s[0], parent: id, ordre: String(j + 1), icone: s[1] }));
    });
  }
  props.setProperty('PRET', VERSION_);
}
/** Lignes d'un onglet en objets ({ colonne: valeur }, _ligne = numéro de ligne). */
function lire_(table) {
  const f = classeur_().getSheetByName(table);
  if (!f || f.getLastRow() < 2) return [];
  const v = f.getDataRange().getValues(), ent = v[0].map(String);
  const res = [];
  for (let i = 1; i < v.length; i++) {
    if (v[i].every(x => x === '' || x == null)) continue;
    const o = { _ligne: i + 1 };
    ent.forEach((c, j) => { if (c) o[c] = v[i][j] instanceof Date ? v[i][j].toISOString() : String(v[i][j] == null ? '' : v[i][j]); });
    res.push(o);
  }
  return res;
}
/** Écrit un objet : met à jour la ligne de même clé (id par défaut) ou l'ajoute. */
function ecrire_(table, o, cle) {
  cle = cle || 'id';
  const f = classeur_().getSheetByName(table), ent = f.getRange(1, 1, 1, f.getLastColumn()).getValues()[0].map(String);
  const ligne = ent.map(c => (c && o[c] != null ? o[c] : ''));
  let n = o._ligne;
  if (!n && o[cle]) { const ex = lire_(table).find(x => x[cle] === String(o[cle])); if (ex) n = ex._ligne; }
  if (n) f.getRange(n, 1, 1, ligne.length).setValues([ligne]);
  else { f.appendRow(ligne); o._ligne = f.getLastRow(); }
  return o;
}
function supprimer_(table, n) { classeur_().getSheetByName(table).deleteRow(n); }
const sans_ = o => { const r = Object.assign({}, o); delete r._ligne; delete r.mdp_hash; delete r.mdp_sel; return r; };
function uid_(p) { return p + Utilities.getUuid().replace(/-/g, '').slice(0, 10); }
function maintenant_() { return Utilities.formatDate(new Date(), 'Europe/Paris', 'yyyy-MM-dd HH:mm'); }
function texte_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max || 200); }
function normal_(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
/** Arrondi au centième : les prix et montants acceptent deux décimales (ex. 2,50). */
function arr2_(n) { return Math.round(n * 100) / 100; }
function montant_(v, quoi) {
  const n = arr2_(Number(String(v).replace(',', '.').replace(/\s/g, '')));
  if (!isFinite(n) || n < 0) throw new Error((quoi || 'Montant') + ' invalide.');
  if (n > 100000000) throw new Error((quoi || 'Montant') + ' trop élevé.');
  return n;
}
function entier_(v, min, max, quoi) {
  const n = Math.round(Number(v));
  if (!isFinite(n) || n < min || n > max) throw new Error((quoi || 'Quantité') + ' invalide.');
  return n;
}
function params_() { const p = Object.assign({}, PARAMETRES_DEFAUT_); lire_('Parametres').forEach(x => { p[x.cle] = x.valeur; }); return p; }

// ---------- Comptes et sessions ----------
function hacher_(mdp, sel) {
  let h = String(sel) + '|' + String(mdp);
  for (let i = 0; i < 300; i++) h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + '|' + sel));
  return h;
}
function verifierMdp_(m) { if (String(m).length < 4) throw new Error('Le mot de passe doit faire au moins 4 caractères.'); }
/** Avant connexion : nom de l'appli et liste des comptes actifs (sans secret). */
function etatConnexion() {
  const p = params_();
  return { nom: p.nom, sous_titre: p.sous_titre, comptes: lire_('Comptes').filter(c => c.actif === '1').map(c => ({ nom: c.nom, role: c.role, aMdp: !!c.mdp_hash })).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')) };
}
function connexion(nom, mdp) {
  const cache = CacheService.getScriptCache(), cle = 'essais_' + normal_(nom);
  const essais = Number(cache.get(cle) || 0);
  if (essais >= 8) throw new Error('Trop d\'essais : réessayez dans quelques minutes.');
  const c = lire_('Comptes').find(x => x.actif === '1' && normal_(x.nom) === normal_(nom));
  if (!c) throw new Error('Compte inconnu.');
  let premiere = false;
  if (!c.mdp_hash) {
    // un compte sans mot de passe : seul l'administrateur choisit le sien à sa première connexion, tant qu'aucun administrateur n'est protégé
    const libre = c.admin === '1' && !lire_('Comptes').some(x => x.actif === '1' && x.admin === '1' && x.mdp_hash);
    if (!libre) throw new Error('Ce compte n\'a pas encore de mot de passe : demandez à Frash de vous en donner un.');
    verifierMdp_(mdp);
    c.mdp_sel = Utilities.getUuid(); c.mdp_hash = hacher_(mdp, c.mdp_sel); ecrire_('Comptes', c, 'nom'); premiere = true;
  } else if (hacher_(mdp, c.mdp_sel) !== c.mdp_hash) {
    cache.put(cle, String(essais + 1), 600);
    throw new Error('Mot de passe incorrect.');
  }
  cache.remove(cle);
  const jeton = Utilities.getUuid();
  cache.put('sess_' + jeton, JSON.stringify({ nom: c.nom, emp: c.mdp_hash.slice(0, 16) }), DUREE_SESSION_);
  return { jeton, premiere, donnees: donnees_(c) };
}
function deconnexion(jeton) { CacheService.getScriptCache().remove('sess_' + jeton); return true; }
function compteDe_(jeton) {
  const cache = CacheService.getScriptCache(), s = jeton && cache.get('sess_' + jeton);
  if (!s) throw new Error('SESSION: Votre session a expiré, reconnectez-vous.');
  const o = JSON.parse(s), c = lire_('Comptes').find(x => x.nom === o.nom && x.actif === '1');
  if (!c || !c.mdp_hash || c.mdp_hash.slice(0, 16) !== o.emp) throw new Error('SESSION: Votre session a expiré, reconnectez-vous.');
  cache.put('sess_' + jeton, s, DUREE_SESSION_);
  return c;
}

// ---------- Actions (compte connecté) ----------
const ACTIONS_ = {
  donnees: [0, c => donnees_(c)],
  monMotDePasse: [0, (c, a) => monMotDePasse_(c, a)],
  enregistrerArticle: [0, (c, a) => enregistrerArticle_(c, a)],
  stockArticle: [0, (c, a) => stockArticle_(c, a)],
  supprimerArticle: [0, (c, a) => supprimerArticle_(c, a)],
  enregistrerCategorie: [0, (c, a) => enregistrerCategorie_(c, a)],
  deplacerCategorie: [0, (c, a) => deplacerCategorie_(c, a)],
  supprimerCategorie: [0, (c, a) => supprimerCategorie_(c, a)],
  enregistrerCompte: [1, (c, a) => enregistrerCompte_(c, a)],
  parametres: [1, (c, a) => parametres_(c, a)]
};
function appel(jeton, action, args) {
  const def = ACTIONS_[action];
  if (!def) throw new Error('Action inconnue : ' + action);
  const c = compteDe_(jeton);
  if (def[0] && c.admin !== '1') throw new Error('Réservé à l\'administrateur.');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { return def[1](c, args || {}); } finally { lock.releaseLock(); }
}
const nombre_ = v => (v === '' || v == null ? '' : Number(v));
function categories_() { return lire_('Categories').map(x => Object.assign(sans_(x), { ordre: Number(x.ordre) || 0 })).sort((a, b) => a.ordre - b.ordre); }
function article_(x) {
  return Object.assign(sans_(x), { prix: Number(x.prix) || 0, stock: Number(x.stock) || 0, degats: nombre_(x.degats), armure: nombre_(x.armure), poids: nombre_(x.poids), ordre: Number(x.ordre) || 0, actif: x.actif === '1' });
}
function publicParams_() { const p = params_(); return { nom: p.nom, sous_titre: p.sous_titre, annonce: p.annonce, contact: p.contact }; }
/** Le catalogue tel que le voient les clients (sans compte) : articles visibles seulement. */
function catalogue() {
  return { params: publicParams_(), categories: categories_(), articles: lire_('Articles').filter(x => x.actif === '1').map(article_), icones: ICONES_ };
}
function donnees_(c) {
  return {
    moi: { nom: c.nom, role: c.role, admin: c.admin === '1' },
    params: publicParams_(), categories: categories_(), articles: lire_('Articles').map(article_), icones: ICONES_,
    comptes: c.admin === '1' ? lire_('Comptes').map(x => Object.assign(sans_(x), { aMdp: !!x.mdp_hash })) : []
  };
}
function nombreOuVide_(v, quoi) {
  if (v === '' || v == null) return '';
  const n = arr2_(Number(String(v).replace(',', '.').replace(/\s/g, '')));
  if (!isFinite(n) || n < 0 || n > 1000000) throw new Error(quoi + ' invalide.');
  return String(n);
}
/** Modèle 3D : un fichier .glb du dossier docs/modeles/ du site, ou rien. */
function modele_(v) {
  const m = texte_(v, 120).replace(/\\/g, '/').replace(/^\.?\/?(docs\/)?/, '');
  if (!m) return '';
  if (!/^modeles\/[A-Za-z0-9_\-]+\.glb$/.test(m)) throw new Error('Modèle 3D : indiquez un fichier du dossier modeles, par exemple modeles/steel-cuirasse.glb.');
  return m;
}
function enregistrerArticle_(c, a) {
  const tous = lire_('Articles'), ex = a.id ? tous.find(x => x.id === String(a.id)) : null;
  if (a.id && !ex) throw new Error('Article introuvable.');
  const nom = texte_(a.nom, 80);
  if (!nom) throw new Error('Indiquez le nom de l\'article.');
  const cats = lire_('Categories'), cat = cats.find(x => x.id === String(a.categorie));
  if (!cat) throw new Error('Choisissez une catégorie.');
  const o = ex || { id: uid_('a'), cree_le: maintenant_(), ordre: String(tous.length + 1), image: '', modele: '' };
  Object.assign(o, {
    nom, categorie: cat.id, materiau: texte_(a.materiau, 40), prix: String(montant_(a.prix || 0, 'Prix')), stock: String(entier_(a.stock || 0, 0, 100000, 'Stock')),
    degats: nombreOuVide_(a.degats, 'Dégâts'), armure: nombreOuVide_(a.armure, 'Armure'), poids: nombreOuVide_(a.poids, 'Poids'),
    description: texte_(a.description, 600), modele: modele_(a.modele), actif: a.actif === false ? '' : '1', modifie_le: maintenant_()
  });
  ecrire_('Articles', o);
  return donnees_(c);
}
/** Stock : + / − rapide depuis la carte, ou valeur exacte. */
function stockArticle_(c, a) {
  const x = lire_('Articles').find(y => y.id === String(a.id));
  if (!x) throw new Error('Article introuvable.');
  const n = a.valeur !== undefined ? entier_(a.valeur, 0, 100000, 'Stock') : Math.max(0, (Number(x.stock) || 0) + entier_(a.delta, -100000, 100000, 'Variation'));
  x.stock = String(n); x.modifie_le = maintenant_(); ecrire_('Articles', x);
  return donnees_(c);
}
function supprimerArticle_(c, a) {
  const x = lire_('Articles').find(y => y.id === String(a.id));
  if (!x) throw new Error('Article introuvable.');
  supprimer_('Articles', x._ligne);
  return donnees_(c);
}
function enregistrerCategorie_(c, a) {
  const tous = lire_('Categories'), ex = a.id ? tous.find(x => x.id === String(a.id)) : null;
  if (a.id && !ex) throw new Error('Catégorie introuvable.');
  const nom = texte_(a.nom, 40);
  if (!nom) throw new Error('Indiquez le nom de la catégorie.');
  let parent = String(a.parent || '');
  if (parent) {
    const p = tous.find(x => x.id === parent);
    if (!p) throw new Error('Catégorie mère introuvable.');
    if (p.parent) throw new Error('Deux niveaux seulement : un onglet et ses sous-onglets.');
    if (ex && ex.id === parent) throw new Error('Une catégorie ne peut pas être sa propre mère.');
    if (ex && tous.some(x => x.parent === ex.id)) throw new Error('Cette catégorie a des sous-onglets : elle doit rester un onglet principal.');
  }
  if (tous.some(x => x !== ex && x.parent === parent && normal_(x.nom) === normal_(nom))) throw new Error('Cette catégorie existe déjà à cet endroit.');
  const icone = ICONES_.indexOf(a.icone) >= 0 ? a.icone : 'enclume';
  const o = ex || { id: uid_('k') };
  if (!ex || ex.parent !== parent) o.ordre = String(tous.filter(x => x.parent === parent).reduce((m, x) => Math.max(m, Number(x.ordre) || 0), 0) + 1);
  Object.assign(o, { nom, parent, icone });
  ecrire_('Categories', o);
  return donnees_(c);
}
/** Monte ou descend une catégorie parmi ses sœurs. */
function deplacerCategorie_(c, a) {
  const tous = lire_('Categories'), x = tous.find(y => y.id === String(a.id));
  if (!x) throw new Error('Catégorie introuvable.');
  const soeurs = tous.filter(y => y.parent === x.parent).sort((p, q) => (Number(p.ordre) || 0) - (Number(q.ordre) || 0));
  const i = soeurs.indexOf(x), j = i + (a.sens < 0 ? -1 : 1);
  if (j < 0 || j >= soeurs.length) return donnees_(c);
  soeurs.splice(i, 1); soeurs.splice(j, 0, x);
  soeurs.forEach((y, k) => { if (String(y.ordre) !== String(k + 1)) { y.ordre = String(k + 1); ecrire_('Categories', y); } });
  return donnees_(c);
}
/** Supprime une catégorie vide (sans sous-onglet ni article). */
function supprimerCategorie_(c, a) {
  const tous = lire_('Categories'), x = tous.find(y => y.id === String(a.id));
  if (!x) throw new Error('Catégorie introuvable.');
  if (tous.some(y => y.parent === x.id)) throw new Error('Supprimez ou déplacez d\'abord ses sous-onglets.');
  const n = lire_('Articles').filter(y => y.categorie === x.id).length;
  if (n) throw new Error(n + ' article' + (n > 1 ? 's sont' : ' est') + ' dans cette catégorie : changez-' + (n > 1 ? 'les' : 'le') + ' de catégorie d\'abord.');
  supprimer_('Categories', x._ligne);
  return donnees_(c);
}
function parametres_(c, a) {
  const p = { nom: texte_(a.nom, 60) || PARAMETRES_DEFAUT_.nom, sous_titre: texte_(a.sous_titre, 100), annonce: texte_(a.annonce, 300), contact: texte_(a.contact, 300) };
  Object.keys(p).forEach(k => ecrire_('Parametres', { cle: k, valeur: p[k] }, 'cle'));
  return donnees_(c);
}
function monMotDePasse_(c, a) {
  if (hacher_(a.ancien, c.mdp_sel) !== c.mdp_hash) throw new Error('Mot de passe actuel incorrect.');
  verifierMdp_(a.nouveau);
  c.mdp_sel = Utilities.getUuid(); c.mdp_hash = hacher_(a.nouveau, c.mdp_sel); ecrire_('Comptes', c, 'nom');
  return { jeton: null, ok: true };
}
function enregistrerCompte_(c, a) {
  const tous = lire_('Comptes'), ex = a.ancien ? tous.find(x => x.nom === String(a.ancien)) : null;
  const nom = texte_(a.nom, 40);
  if (!nom) throw new Error('Indiquez un nom.');
  if (tous.some(x => x !== ex && normal_(x.nom) === normal_(nom))) throw new Error('Ce nom est déjà pris.');
  const o = ex || { mdp_hash: '', mdp_sel: '' };
  if (ex && ex.nom === c.nom && (a.admin !== true || a.actif === false)) throw new Error('Vous ne pouvez pas retirer vos propres droits.');
  Object.assign(o, { nom, role: texte_(a.role, 40) || 'Apprenti', admin: a.admin ? '1' : '', actif: a.actif === false ? '' : '1' });
  if (a.mdp) { verifierMdp_(a.mdp); o.mdp_sel = Utilities.getUuid(); o.mdp_hash = hacher_(a.mdp, o.mdp_sel); }
  if (ex && ex.nom !== nom) { supprimer_('Comptes', ex._ligne); delete o._ligne; }
  ecrire_('Comptes', o, 'nom');
  return donnees_(c.nom === (ex && ex.nom) ? o : c);
}
function json_(v, defaut) { try { return v ? JSON.parse(v) : defaut; } catch (e) { return defaut; } }
function aliasPropres_(liste, nom) {
  const vus = {}, res = [];
  (Array.isArray(liste) ? liste : String(liste || '').split(/[,;\n]/)).forEach(x => {
    const t = texte_(x, 80), k = normal_(t);
    if (t && k !== normal_(nom) && !vus[k] && res.length < 30) { vus[k] = 1; res.push(t); }
  });
  return res;
}

  // ===== fin de Code.js =====
  return { doPost };
};
