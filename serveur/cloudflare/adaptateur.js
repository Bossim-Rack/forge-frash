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
