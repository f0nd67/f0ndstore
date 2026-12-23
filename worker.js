const DAY = 864e5;
const BODY_MAX = 3500000;
const SESS_IDLE = 7200000;
const USER_RE = /^[a-z0-9_]{3,20}$/;
const IMG_RE = /^data:image\/(jpeg|webp|png);base64,/;
const DID_RE = /^[0-9a-f]{32}$/;
const VIEW_MS = 1000;
const VIEW_COOL = 1800000;
const PID = /^[0-9a-f]{12}$/;
const te = new TextEncoder();
const td = new TextDecoder();

class E extends Error {
  constructor(code, status) {
    super(code);
    this.code = code;
    this.status = status || 400;
    this.d = "";
  }
}

const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS ipl(uid TEXT NOT NULL, ip TEXT NOT NULL, ft INTEGER NOT NULL, lt INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 1, PRIMARY KEY(uid, ip))",
  "CREATE INDEX IF NOT EXISTS ix_ipl_ip ON ipl(ip)",
  "CREATE TABLE IF NOT EXISTS ipb(ip TEXT PRIMARY KEY, at INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '')",
  "CREATE TABLE IF NOT EXISTS users(uid TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, display TEXT NOT NULL, account_id TEXT NOT NULL UNIQUE, pass TEXT NOT NULL, avatar TEXT NOT NULL DEFAULT '', banned INTEGER NOT NULL DEFAULT 0, sv INTEGER NOT NULL DEFAULT 0, un_at INTEGER NOT NULL DEFAULT 0, nm_at INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL DEFAULT 0, last_seen INTEGER NOT NULL DEFAULT 0, email TEXT NOT NULL DEFAULT '')",
  "CREATE INDEX IF NOT EXISTS ix_users_seen ON users(last_seen DESC)",
  "CREATE TABLE IF NOT EXISTS posts(id TEXT PRIMARY KEY, title TEXT NOT NULL, descr TEXT NOT NULL DEFAULT '', link TEXT NOT NULL DEFAULT '', btn TEXT NOT NULL DEFAULT '', links TEXT NOT NULL DEFAULT '[]', ldesc TEXT NOT NULL DEFAULT '', video TEXT NOT NULL DEFAULT '', vid TEXT NOT NULL DEFAULT '', thumb TEXT NOT NULL DEFAULT '', likes INTEGER NOT NULL DEFAULT 0, views INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL DEFAULT 0, pinned INTEGER NOT NULL DEFAULT 0, pinned_at INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, verified INTEGER NOT NULL DEFAULT 0, tag TEXT NOT NULL DEFAULT '')",
  "CREATE INDEX IF NOT EXISTS ix_posts_new ON posts(hidden, pinned, created DESC)",
  "CREATE INDEX IF NOT EXISTS ix_posts_views ON posts(hidden, pinned, views DESC)",
  "CREATE INDEX IF NOT EXISTS ix_posts_vid ON posts(vid)",
  "CREATE INDEX IF NOT EXISTS ix_posts_tag ON posts(tag, hidden)",
  "CREATE TABLE IF NOT EXISTS covers(id TEXT PRIMARY KEY, data TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS likes(post_id TEXT NOT NULL, uid TEXT NOT NULL, PRIMARY KEY(post_id, uid))",
  "CREATE INDEX IF NOT EXISTS ix_likes_uid ON likes(uid)",
  "CREATE TABLE IF NOT EXISTS dv(did TEXT PRIMARY KEY, t INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS vw(k TEXT PRIMARY KEY, t INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS rl(k TEXT PRIMARY KEY, n INTEGER NOT NULL, exp INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS dm(ym TEXT NOT NULL, did TEXT NOT NULL, PRIMARY KEY(ym, did))",
  "CREATE TABLE IF NOT EXISTS pv(post_id TEXT NOT NULL, did TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY(post_id, did))",
  "CREATE TABLE IF NOT EXISTS ck(post_id TEXT NOT NULL, did TEXT NOT NULL, t INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS ix_ck_post ON ck(post_id)",
  "CREATE INDEX IF NOT EXISTS ix_ck_t ON ck(t)",
  "CREATE TABLE IF NOT EXISTS ev(ym TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(ym, k))",
  "CREATE TABLE IF NOT EXISTS cfgs(k TEXT PRIMARY KEY, v TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS tags(name TEXT PRIMARY KEY COLLATE NOCASE, created INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS wallet(uid TEXT PRIMARY KEY, bal INTEGER NOT NULL DEFAULT 0, nonce TEXT NOT NULL DEFAULT '', nseen INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS wtx(id TEXT PRIMARY KEY, uid TEXT NOT NULL, kind TEXT NOT NULL, method TEXT NOT NULL DEFAULT '', amount INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'pending', detail TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL DEFAULT 0, done INTEGER NOT NULL DEFAULT 0, proc TEXT NOT NULL DEFAULT '')",
  "CREATE TABLE IF NOT EXISTS ctg(id TEXT PRIMARY KEY, name TEXT NOT NULL, descr TEXT NOT NULL DEFAULT '', icon TEXT NOT NULL DEFAULT '', slug TEXT NOT NULL DEFAULT '', banner TEXT NOT NULL DEFAULT '', notice TEXT NOT NULL DEFAULT '', ord INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS ctp(id TEXT PRIMARY KEY, gid TEXT NOT NULL, name TEXT NOT NULL, price INTEGER NOT NULL DEFAULT 0, req TEXT NOT NULL DEFAULT '', icon TEXT NOT NULL DEFAULT '', tag TEXT NOT NULL DEFAULT '', cat TEXT NOT NULL DEFAULT '', ord INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL DEFAULT 0)",
  "CREATE INDEX IF NOT EXISTS ix_ctp_g ON ctp(gid, ord)",
  "CREATE TABLE IF NOT EXISTS cto(id TEXT PRIMARY KEY, uid TEXT NOT NULL, gid TEXT NOT NULL DEFAULT '', pid TEXT NOT NULL DEFAULT '', gname TEXT NOT NULL DEFAULT '', pname TEXT NOT NULL DEFAULT '', price INTEGER NOT NULL DEFAULT 0, acc TEXT NOT NULL DEFAULT '', pw TEXT NOT NULL DEFAULT '', ck TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'pending', reply TEXT NOT NULL DEFAULT '', proc TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL DEFAULT 0, done INTEGER NOT NULL DEFAULT 0)",
  "CREATE INDEX IF NOT EXISTS ix_cto_u ON cto(uid, created DESC)",
  "CREATE INDEX IF NOT EXISTS ix_cto_s ON cto(status, created DESC)",
  "CREATE TABLE IF NOT EXISTS ctc(uid TEXT PRIMARY KEY, ru INTEGER NOT NULL DEFAULT 0, ra INTEGER NOT NULL DEFAULT 0, ver INTEGER NOT NULL DEFAULT 0, nta INTEGER NOT NULL DEFAULT 0, ntu INTEGER NOT NULL DEFAULT 0, last INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS ctm(id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL, side TEXT NOT NULL, body TEXT NOT NULL DEFAULT '', ref TEXT NOT NULL DEFAULT '', reft TEXT NOT NULL DEFAULT '', rep INTEGER NOT NULL DEFAULT 0, rept TEXT NOT NULL DEFAULT '', pin INTEGER NOT NULL DEFAULT 0, edited INTEGER NOT NULL DEFAULT 0, ru TEXT NOT NULL DEFAULT '', ra TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL DEFAULT 0)",
  "CREATE INDEX IF NOT EXISTS ix_ctm_u ON ctm(uid, id)",
  "CREATE TABLE IF NOT EXISTS wn(code TEXT PRIMARY KEY, uid TEXT NOT NULL, t INTEGER NOT NULL DEFAULT 0, used INTEGER NOT NULL DEFAULT 0)",
  "CREATE INDEX IF NOT EXISTS ix_wtx_uid ON wtx(uid, created DESC)",
  "CREATE INDEX IF NOT EXISTS ix_wtx_st ON wtx(status, created DESC)",
  "CREATE TABLE IF NOT EXISTS packs(id TEXT PRIMARY KEY, title TEXT NOT NULL, descr TEXT NOT NULL DEFAULT '', price INTEGER NOT NULL DEFAULT 0, dur TEXT NOT NULL DEFAULT '1m', perks TEXT NOT NULL DEFAULT '[]', img TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS subs(id TEXT PRIMARY KEY, uid TEXT NOT NULL, pack TEXT NOT NULL, title TEXT NOT NULL DEFAULT '', perks TEXT NOT NULL DEFAULT '[]', start INTEGER NOT NULL DEFAULT 0, exp INTEGER NOT NULL DEFAULT 0)",
  "CREATE INDEX IF NOT EXISTS ix_subs_uid ON subs(uid, exp)",
  "CREATE TABLE IF NOT EXISTS nt(id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL, text TEXT NOT NULL, created INTEGER NOT NULL DEFAULT 0)",
  "CREATE INDEX IF NOT EXISTS ix_nt_uid ON nt(uid, created DESC)",
  "CREATE TABLE IF NOT EXISTS cs(uid TEXT PRIMARY KEY, t INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS tokens(uid TEXT PRIMARY KEY, bal INTEGER NOT NULL DEFAULT 0, prog INTEGER NOT NULL DEFAULT 0, act_t INTEGER NOT NULL DEFAULT 0, ad_t INTEGER NOT NULL DEFAULT 0, day TEXT NOT NULL DEFAULT '', act_d INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS ntd(uid TEXT NOT NULL, nid INTEGER NOT NULL, PRIMARY KEY(uid, nid))",
  "CREATE TABLE IF NOT EXISTS bb(ym TEXT NOT NULL, uid TEXT NOT NULL, PRIMARY KEY(ym, uid))",
  "CREATE TABLE IF NOT EXISTS tkp(uid TEXT PRIMARY KEY)",
  "CREATE TABLE IF NOT EXISTS trc(h TEXT PRIMARY KEY, t TEXT NOT NULL, ts INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS codes(code TEXT PRIMARY KEY, reward TEXT NOT NULL DEFAULT '{}', lim INTEGER NOT NULL DEFAULT 0, used INTEGER NOT NULL DEFAULT 0, exp INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS code_uses(code TEXT NOT NULL, uid TEXT NOT NULL, t INTEGER NOT NULL DEFAULT 0, nonce TEXT NOT NULL DEFAULT '', PRIMARY KEY(code, uid))",
  "CREATE TABLE IF NOT EXISTS gv(id TEXT PRIMARY KEY, name TEXT NOT NULL, prize TEXT NOT NULL DEFAULT '', winners INTEGER NOT NULL DEFAULT 1, t0 INTEGER NOT NULL DEFAULT 0, t1 INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'open', res TEXT NOT NULL DEFAULT '[]')",
  "CREATE INDEX IF NOT EXISTS ix_gv_st ON gv(status, t1)",
  "CREATE TABLE IF NOT EXISTS gv_p(gid TEXT NOT NULL, uid TEXT NOT NULL, t INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(gid, uid))",
  "DROP TABLE IF EXISTS lg_r",
  "DROP TABLE IF EXISTS logs",
  "CREATE TABLE IF NOT EXISTS bp(uid TEXT PRIMARY KEY, last INTEGER NOT NULL DEFAULT 0, n INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS prefs(uid TEXT PRIMARY KEY, j TEXT NOT NULL DEFAULT '{}', t INTEGER NOT NULL DEFAULT 0)",
  "DROP TABLE IF EXISTS sw",
  "CREATE TABLE IF NOT EXISTS nh(id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL, k TEXT NOT NULL, o TEXT NOT NULL DEFAULT '', n TEXT NOT NULL DEFAULT '', t INTEGER NOT NULL DEFAULT 0, b TEXT NOT NULL DEFAULT '')",
  "CREATE INDEX IF NOT EXISTS ix_nh_uid ON nh(uid, t DESC)",
  "CREATE INDEX IF NOT EXISTS ix_nh_t ON nh(t DESC)",
  "CREATE INDEX IF NOT EXISTS ix_dv_t ON dv(t)",
  "CREATE INDEX IF NOT EXISTS ix_ipl_lt ON ipl(lt)",
  "CREATE INDEX IF NOT EXISTS ix_vw_t ON vw(t)",
  "CREATE INDEX IF NOT EXISTS ix_rl_exp ON rl(exp)",
  "CREATE INDEX IF NOT EXISTS ix_wtx_k ON wtx(kind, created DESC)",
  "CREATE INDEX IF NOT EXISTS ix_ck_did ON ck(did)",
  "CREATE TABLE IF NOT EXISTS pushs(endpoint TEXT PRIMARY KEY, uid TEXT NOT NULL, adm INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS ix_pushs_uid ON pushs(uid)",
  "CREATE TABLE IF NOT EXISTS coinw(uid TEXT PRIMARY KEY, bal INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS clnk(code TEXT PRIMARY KEY, uid TEXT NOT NULL, kind TEXT NOT NULL, hwid TEXT NOT NULL DEFAULT '', pid TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, ts INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS ix_clnk_uid ON clnk(uid, kind, status)",
  "CREATE INDEX IF NOT EXISTS ix_clnk_ip ON clnk(hwid, kind, status, ts)",
  "CREATE TABLE IF NOT EXISTS hkey(k TEXT PRIMARY KEY, uid TEXT NOT NULL, hwid TEXT NOT NULL, pid TEXT NOT NULL, exp INTEGER NOT NULL, created INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS hubcook(id TEXT PRIMARY KEY, uid TEXT NOT NULL, name TEXT NOT NULL, src TEXT NOT NULL, created INTEGER NOT NULL, hits INTEGER NOT NULL DEFAULT 0)",
  "CREATE INDEX IF NOT EXISTS ix_hubcook_uid ON hubcook(uid)",
  "CREATE INDEX IF NOT EXISTS ix_hkey_uid ON hkey(uid)",
  "CREATE TABLE IF NOT EXISTS cps(uid TEXT PRIMARY KEY, exp INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS earn(uid TEXT PRIMARY KEY, amt INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS pscr(code TEXT PRIMARY KEY, uid TEXT NOT NULL, slug TEXT NOT NULL, title TEXT NOT NULL DEFAULT '', src TEXT NOT NULL, obf INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, hits INTEGER NOT NULL DEFAULT 0)",
  "CREATE INDEX IF NOT EXISTS ix_pscr_uid ON pscr(uid)",
  "CREATE TABLE IF NOT EXISTS wdp(uid TEXT PRIMARY KEY, acc TEXT NOT NULL DEFAULT '', name TEXT NOT NULL DEFAULT '', bank TEXT NOT NULL DEFAULT '', qr TEXT NOT NULL DEFAULT '', ts INTEGER NOT NULL DEFAULT 0)",
];
let ready = false;
const SCHEMA_V = "s92";
async function init(db) {
  if (ready) return;
  try {
    const sv = await db.prepare("SELECT v FROM cfgs WHERE k='sv'").first();
    if (sv && sv.v === SCHEMA_V) { ready = true; return; }
  } catch (e) {}
  await db.batch(SCHEMA.map(s => db.prepare(s)));
  const need = [
    ["users", "email", "ALTER TABLE users ADD COLUMN email TEXT NOT NULL DEFAULT ''"],
    ["likes", "t", "ALTER TABLE likes ADD COLUMN t INTEGER NOT NULL DEFAULT 0"],
    ["posts", "verified", "ALTER TABLE posts ADD COLUMN verified INTEGER NOT NULL DEFAULT 0"],
    ["posts", "tag", "ALTER TABLE posts ADD COLUMN tag TEXT NOT NULL DEFAULT ''"],
    ["posts", "sec", "ALTER TABLE posts ADD COLUMN sec TEXT NOT NULL DEFAULT ''"],
    ["posts", "tklink", "ALTER TABLE posts ADD COLUMN tklink TEXT NOT NULL DEFAULT ''"],
    ["posts", "tkcost", "ALTER TABLE posts ADD COLUMN tkcost INTEGER NOT NULL DEFAULT 0"],
    ["posts", "ks", "ALTER TABLE posts ADD COLUMN ks INTEGER NOT NULL DEFAULT -1"],
    ["packs", "tok", "ALTER TABLE packs ADD COLUMN tok INTEGER NOT NULL DEFAULT 0"],
    ["packs", "ord", "ALTER TABLE packs ADD COLUMN ord INTEGER NOT NULL DEFAULT 0"],
    ["users", "act", "ALTER TABLE users ADD COLUMN act INTEGER NOT NULL DEFAULT 0"],
    ["tokens", "fu", "ALTER TABLE tokens ADD COLUMN fu INTEGER NOT NULL DEFAULT 0"],
    ["users", "dl", "ALTER TABLE users ADD COLUMN dl INTEGER NOT NULL DEFAULT 0"],
    ["users", "dev", "ALTER TABLE users ADD COLUMN dev TEXT NOT NULL DEFAULT ''"],
    ["ctg", "slug", "ALTER TABLE ctg ADD COLUMN slug TEXT NOT NULL DEFAULT ''"],
    ["ctg", "banner", "ALTER TABLE ctg ADD COLUMN banner TEXT NOT NULL DEFAULT ''"],
    ["ctg", "notice", "ALTER TABLE ctg ADD COLUMN notice TEXT NOT NULL DEFAULT ''"],
    ["ctp", "cat", "ALTER TABLE ctp ADD COLUMN cat TEXT NOT NULL DEFAULT ''"],
    ["hubcook", "dich", "ALTER TABLE hubcook ADD COLUMN dich INTEGER NOT NULL DEFAULT 0"]
  ];
  const tabs = ["users", "likes", "posts", "packs", "tokens", "ctg", "ctp", "hubcook"];
  const info = await db.batch(tabs.map(t => db.prepare("SELECT name FROM pragma_table_info('" + t + "')")));
  const have = {};
  tabs.forEach((t, i) => { have[t] = new Set((info[i].results || []).map(x => x.name)); });
  for (const n of need) {
    if (have[n[0]].has(n[1])) continue;
    try {
      await db.prepare(n[2]).run();
    } catch (e) {}
  }
  try { await db.prepare("INSERT INTO cfgs(k, v) VALUES('sv', ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(SCHEMA_V).run(); } catch (e) {}
  ready = true;
}

const hex = u8 => [...u8].map(b => b.toString(16).padStart(2, "0")).join("");
const unhex = h => new Uint8Array((h.match(/../g) || []).map(x => parseInt(x, 16)));
const b64u = u8 => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), c => c.charCodeAt(0));
};
const same = (a, b) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
};
const sameStr = (a, b) => same(te.encode(a), te.encode(b));
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
const rndHex = n => hex(rnd(n));
const sha = async s => new Uint8Array(await crypto.subtle.digest("SHA-256", te.encode(s)));

async function pbkdf2(pw, salt, iter) {
  const k = await crypto.subtle.importKey("raw", te.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({name: "PBKDF2", hash: "SHA-256", salt, iterations: iter}, k, 256));
}
async function hashPw(env, p) {
  const iter = Math.min(100000, Math.max(1000, parseInt(env.PBKDF2_ITER, 10) || 100000));
  const salt = rnd(16);
  return "p1$" + iter + "$" + hex(salt) + "$" + hex(await pbkdf2(p, salt, iter));
}
async function checkPw(p, stored) {
  const m = /^p1\$(\d+)\$([0-9a-f]+)\$([0-9a-f]+)$/.exec(stored || "");
  if (!m) return false;
  return same(await pbkdf2(p, unhex(m[2]), +m[1]), unhex(m[3]));
}

async function hmac(env, s) {
  const k = await crypto.subtle.importKey("raw", te.encode(env.SESSION_SECRET), {name: "HMAC", hash: "SHA-256"}, false, ["sign"]);
  return b64u(new Uint8Array(await crypto.subtle.sign("HMAC", k, te.encode(s))));
}
async function makeToken(env, uid, sv) {
  const pl = uid + "." + (Date.now() + 30 * DAY) + "." + sv;
  return pl + "." + (await hmac(env, pl));
}
async function readToken(env, t) {
  if (typeof t !== "string") return null;
  const p = t.split(".");
  if (p.length !== 4) return null;
  const pl = p[0] + "." + p[1] + "." + p[2];
  if (!sameStr(await hmac(env, pl), p[3])) return null;
  if (+p[1] < Date.now()) return null;
  return {uid: p[0], sv: p[2]};
}

const adminEmails = env => (env.ADMIN_EMAIL || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
const UCOLS = "uid, username, display, account_id, pass, banned, sv, un_at, nm_at, email, dl, dev";
const mapUser = (r, env) => ({
  uid: r.uid, username: r.username, displayName: r.display, accountId: r.account_id, pass: r.pass,
  banned: r.banned === 1, sv: String(r.sv), unAt: r.un_at, nmAt: r.nm_at,
  dl: r.dl === 1, dev: r.dev || "", google: !!r.email, admin: !!r.email && adminEmails(env).includes(r.email)
});
async function loadUser(env, uid) {
  if (!/^[0-9a-f]{24}$/.test(uid)) return null;
  const r = await env.DB.prepare("SELECT " + UCOLS + " FROM users WHERE uid=?").bind(uid).first();
  return r ? mapUser(r, env) : null;
}

const TZ = 7 * 3600000;
const ymOf = t => {
  const d = new Date(t + TZ);
  return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0");
};
const monthRange = (t, back) => {
  const d = new Date(t + TZ);
  const y = d.getUTCFullYear(), m = d.getUTCMonth() - back;
  const a = Date.UTC(y, m, 1) - TZ, b = Date.UTC(y, m + 1, 1) - TZ;
  return {a, b, ym: ymOf(a)};
};
const memC = new Map();
async function memo(key, ttl, fn) {
  const h = memC.get(key), now = Date.now();
  if (h && now - h.t < ttl) return h.v;
  const v = await fn();
  if (memC.size > 200) memC.clear();
  memC.set(key, {t: now, v});
  return v;
}
const membersN = env => memo("dv", 600000, async () => {
  const r = await env.DB.prepare("SELECT v FROM cfgs WHERE k='dvn'").first();
  if (r) return parseInt(r.v, 10) || 0;
  const n = (await env.DB.prepare("SELECT COUNT(*) AS n FROM dv").first()).n;
  await env.DB.prepare("INSERT OR IGNORE INTO cfgs(k, v) VALUES('dvn', ?)").bind(String(n)).run().catch(() => {});
  return n;
});
const seen = (env, d, now) => [
  env.DB.prepare("INSERT OR IGNORE INTO dv(did, t) VALUES(?, ?)").bind(d, now),
  env.DB.prepare("UPDATE cfgs SET v=CAST(CAST(v AS INTEGER)+1 AS TEXT) WHERE k='dvn' AND changes()>0"),
  env.DB.prepare("INSERT OR IGNORE INTO dm(ym, did) VALUES(?, ?)").bind(ymOf(now), d)
];
const devOf = q => {
  const d = typeof q.d === "string" ? q.d : "";
  if (!DID_RE.test(d)) throw new E("device");
  return d;
};
const ipHash = async (env, ip) => hex(await sha(env.SESSION_SECRET + ":" + ip)).slice(0, 32);

const HV_TTL = 30 * 86400000;
const HV_FREE = new Set(["cfg", "hv", "tr", "vpn", "fnetreg", "fnetice"]);
const IP_RE = /^[0-9a-fA-F:.]{2,45}$/;
const tsOn = env => !!(env.TURNSTILE_SECRET && env.TURNSTILE_SITEKEY);
const tsLive = async env => {
  if (!tsOn(env)) return false;
  const v = await memo("bot", 30000, async () => {
    try { const r = await env.DB.prepare("SELECT v FROM cfgs WHERE k='bot'").first(); return r ? r.v : "1"; } catch (e) { return "1"; }
  });
  return v !== "0";
};
async function hvMake(env, ip, kind) {
  const pl = (Date.now() + HV_TTL) + "." + kind + "." + (await ipHash(env, ip)).slice(0, 12);
  return pl + "." + (await hmac(env, "hv:" + pl));
}
async function hvKind(env, t, ip) {
  if (typeof t !== "string" || t.length > 120) return "";
  const p = t.split(".");
  if (p.length !== 4 || (p[1] !== "h" && p[1] !== "a") || !(+p[0] > Date.now())) return "";
  if (!sameStr(await hmac(env, "hv:" + p[0] + "." + p[1] + "." + p[2]), p[3])) return "";
  return p[2] === (await ipHash(env, ip)).slice(0, 12) ? p[1] : "";
}
const flood = new Map();
function floodChk(ip) {
  const now = Date.now();
  let f = flood.get(ip);
  if (!f || now - f.t > 10000) {
    if (flood.size > 5000) flood.clear();
    f = {t: now, n: 0};
    flood.set(ip, f);
  }
  if (++f.n > 300) throw new E("rate", 429);
}
const ipSeen = new Map();
function ipLog(env, uid, ip, wait) {
  if (!uid || !IP_RE.test(ip)) return;
  const k = uid + "|" + ip, now = Date.now(), t = ipSeen.get(k);
  if (t && now - t < 600000) return;
  if (ipSeen.size > 5000) ipSeen.clear();
  ipSeen.set(k, now);
  wait(env.DB.prepare("INSERT INTO ipl(uid, ip, ft, lt, n) VALUES(?, ?, ?, ?, 1) ON CONFLICT(uid, ip) DO UPDATE SET lt=excluded.lt, n=ipl.n+1").bind(uid, ip, now, now).run().catch(() => {}));
}
const ipBanned = async (env, ip) => (await memo("ipb", 30000, async () => new Set(((await env.DB.prepare("SELECT ip FROM ipb LIMIT 5000").all()).results || []).map(x => x.ip)))).has(ip);

const QK_RE = /^[A-Za-z0-9_]{1,32}$/;
const ID_KEYS = new Set(["id", "uid", "did", "d", "pv", "pid", "post", "to", "v", "code", "ym", "gid", "pack"]);
const ID_RE = /^[\w.:=-]{0,64}$/;
const NUM_KEYS = new Set(["cursor", "limit", "since", "sort", "sec", "f", "page", "n"]);
const NUM_RE = /^[\w-]{0,20}$/;
const FREE_KEYS = new Set(["title", "desc", "ldesc", "text", "note", "body", "detail", "cover", "thumb", "avatar", "links", "link", "btn", "tklink", "video", "perks", "prize", "name", "reason", "msg", "message", "img", "descr", "r", "t", "hv", "p", "password", "pw", "np", "op", "token", "cred", "credential", "serial", "pin", "key", "val", "value", "su", "src"]);
const SQLI_RE = /(\bunion\b[\s\S]{0,30}\bselect\b)|(\bselect\b[\s\S]{1,60}\bfrom\b)|(;\s*(drop|delete|insert|update|alter|create|attach|detach|pragma|replace)\b)|(\b(or|and)\b\s*['"(]?\s*\d+\s*['")]?\s*=\s*['"(]?\s*\d+)|(['"]\s*(or|and)\s*['"\d])|(\b(sleep|benchmark|load_extension|randomblob|zeroblob)\s*\()|(\bsqlite_(master|schema|temp_master)\b)|(\binformation_schema\b)|(\/\*[\s\S]*?\*\/)|(--\s*$)|(\bpragma_\w+)/i;
const cleanStr = v => v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
async function guardQ(env, q, user, ip, isGet) {
  const ks = Object.keys(q);
  if (ks.length > 80) throw new E("invalid", 400);
  const adm = !!(user && user.admin);
  let bad = false;
  for (const k of ks) {
    if (!QK_RE.test(k) || k === "__proto__" || k === "constructor" || k === "prototype") { delete q[k]; bad = true; continue; }
    const v = q[k];
    if (typeof v !== "string") continue;
    const c = cleanStr(v);
    if (c !== v) q[k] = c;
    if (ID_KEYS.has(k)) { if (!ID_RE.test(c)) bad = true; continue; }
    if (NUM_KEYS.has(k)) { if (!NUM_RE.test(c)) bad = true; continue; }
    if (adm || FREE_KEYS.has(k)) continue;
    if (c.length <= 300 && SQLI_RE.test(c)) bad = true;
  }
  if (isGet && !bad) for (const k of ks) if (typeof q[k] === "string" && !ID_KEYS.has(k) && !NUM_KEYS.has(k) && k !== "a" && q[k].length <= 300 && SQLI_RE.test(q[k])) bad = true;
  if (bad) {
    await limit(env, "waf:" + ip, 6, 3600);
    throw new E("invalid", 400);
  }
}
async function limit(env, key, max, sec) {
  const now = Date.now(), exp = now + sec * 1000;
  const rs = await env.DB.batch([
    env.DB.prepare("INSERT INTO rl(k, n, exp) VALUES(?, 1, ?) ON CONFLICT(k) DO UPDATE SET n = CASE WHEN rl.exp < ? THEN 1 ELSE rl.n + 1 END, exp = CASE WHEN rl.exp < ? THEN ? ELSE rl.exp END").bind(key, exp, now, now, exp),
    env.DB.prepare("SELECT n FROM rl WHERE k=?").bind(key)
  ]);
  if (rs[1].results[0].n > max) throw new E("rate", 429);
}

function limitSt(env, key, sec) {
  const now = Date.now(), exp = now + sec * 1000;
  return [
    env.DB.prepare("INSERT INTO rl(k, n, exp) VALUES(?, 1, ?) ON CONFLICT(k) DO UPDATE SET n = CASE WHEN rl.exp < ? THEN 1 ELSE rl.n + 1 END, exp = CASE WHEN rl.exp < ? THEN ? ELSE rl.exp END").bind(key, exp, now, now, exp),
    env.DB.prepare("SELECT n FROM rl WHERE k=?").bind(key)
  ];
}
const limitChk = (r, max) => { if (r.results[0].n > max) throw new E("rate", 429); };

const str = (v, max) => typeof v === "string" ? v.trim().slice(0, max) : "";
function strongEnough(p) {
  if (typeof p !== "string" || p.length < 7 || p.length > 128) return false;
  return [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(r => r.test(p)).length >= 2;
}
const isHttp = u => /^https?:\/\/[^\s]+$/i.test(u);
const ytId = u => {
  const m = (u || "").trim().match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/);
  return m ? m[1] : "";
};
const newAccountId = () => String(10000000 + Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 * 90000000));

let jwks = {keys: [], at: 0};
async function googleKey(kid) {
  const age = Date.now() - jwks.at;
  let k = jwks.keys.find(x => x.kid === kid);
  if ((!k && age > 60000) || age > 3600000) {
    const r = await fetch("https://www.googleapis.com/oauth2/v3/certs");
    if (!r.ok) throw new E("google", 502);
    jwks = {keys: (await r.json()).keys || [], at: Date.now()};
    k = jwks.keys.find(x => x.kid === kid);
  }
  if (!k) throw new E("badtoken", 401);
  return crypto.subtle.importKey("jwk", {kty: k.kty, n: k.n, e: k.e, alg: "RS256", ext: true}, {name: "RSASSA-PKCS1-v1_5", hash: "SHA-256"}, false, ["verify"]);
}
async function verifyGoogle(env, cred) {
  if (typeof cred !== "string" || cred.length > 4096) throw new E("badtoken", 401);
  const p = cred.split(".");
  if (p.length !== 3) throw new E("badtoken", 401);
  let head, body;
  try {
    head = JSON.parse(td.decode(unb64u(p[0])));
    body = JSON.parse(td.decode(unb64u(p[1])));
  } catch (e) {
    throw new E("badtoken", 401);
  }
  if (head.alg !== "RS256" || typeof head.kid !== "string") throw new E("badtoken", 401);
  const key = await googleKey(head.kid);
  let ok = false;
  try {
    ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, unb64u(p[2]), te.encode(p[0] + "." + p[1]));
  } catch (e) {}
  if (!ok) throw new E("badtoken", 401);
  const now = Date.now();
  if (body.aud !== env.GOOGLE_CLIENT_ID) throw new E("badtoken", 401);
  if (body.iss !== "https://accounts.google.com" && body.iss !== "accounts.google.com") throw new E("badtoken", 401);
  if (!(+body.exp * 1000 > now) || +body.iat * 1000 > now + 120000) throw new E("badtoken", 401);
  if (body.email_verified !== true && body.email_verified !== "true") throw new E("unverified", 403);
  if (typeof body.sub !== "string" || !body.sub || typeof body.email !== "string" || !body.email) throw new E("badtoken", 401);
  return body;
}

async function claim(env, user, did) {
  if (user.admin) return user.sv;
  const dv = typeof did === "string" && DID_RE.test(did) ? did : "";
  const now = Date.now();
  let lock = false;
  if (!user.dl) {
    const pm = await premOf(env, user.uid);
    lock = pm.exp > now;
  }
  if (!lock) {
    await env.DB.prepare("UPDATE users SET dev=? WHERE uid=? AND dev<>?").bind(dv, user.uid, dv).run();
    return user.sv;
  }
  const r = await env.DB.prepare("UPDATE users SET act=1, sv=sv+1, dev=?, last_seen=? WHERE uid=? AND (act=0 OR last_seen<? OR (dev<>'' AND dev=?))").bind(dv, now, user.uid, now - SESS_IDLE, dv).run();
  if (!r.meta.changes) throw new E("busy", 409);
  const x = await env.DB.prepare("SELECT sv FROM users WHERE uid=?").bind(user.uid).first();
  return String(x.sv);
}

function outUser(u, extra) {
  return {uid: u.uid, lockOff: !!u.dl, username: u.google ? "" : u.username, displayName: u.displayName, accountId: u.accountId, admin: u.admin, google: u.google, unAt: +u.unAt || 0, nmAt: +u.nmAt || 0, ...extra};
}

const PCOLS = "id, title, descr, link, btn, links, ldesc, video, thumb, likes, views, created, pinned, pinned_at, hidden, verified, tag, sec, tkcost, ks, (tklink <> '') AS tk";
function outPost(r, admin) {
  let links = [];
  try { links = r.links ? JSON.parse(r.links) : []; } catch (e) {}
  const o = {
    id: r.id, title: r.title, desc: r.descr, link: r.link, btn: r.btn, ldesc: r.ldesc, video: r.video, thumb: r.thumb,
    likes: Math.max(0, r.likes), views: Math.max(0, r.views), createdAt: r.created, pinned: r.pinned === 1, pinnedAt: r.pinned_at, links, verified: r.verified === 1, tag: r.tag || "", sec: r.sec === "c" || r.sec === "a" ? r.sec : "", tk: r.tk === 1, tkcost: Math.max(0, r.tkcost || 0), ks: r.ks === 0 || r.ks === 1 ? r.ks : -1
  };
  if (admin) o.hidden = r.hidden === 1;
  return o;
}

function cleanTag(v) {
  const t = typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 24).trim() : "";
  if (!t) throw new E("tag");
  return t;
}

async function ensureTag(env, name) {
  const r = await env.DB.prepare("SELECT name FROM tags WHERE name=?").bind(name).first();
  if (r) return r.name;
  const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM tags").first();
  if (n.n >= 60) throw new E("toomany");
  await env.DB.prepare("INSERT OR IGNORE INTO tags(name, created) VALUES(?, ?)").bind(name, Date.now()).run();
  const r2 = await env.DB.prepare("SELECT name FROM tags WHERE name=?").bind(name).first();
  return r2.name;
}

function cleanPost(b) {
  const title = str(b.title, 120);
  if (!title) throw new E("title");
  const out = {title, desc: str(b.desc, 5000), btn: str(b.btn, 40), ldesc: str(b.ldesc, 1000), video: str(b.video, 300)};
  let links = [];
  if (Array.isArray(b.links)) {
    links = b.links.slice(0, 30).map(l => ({u: str(l && l.u, 1000), n: str(l && l.n, 40)})).filter(l => l.u);
    if (links.some(l => !isHttp(l.u))) throw new E("badlink");
  }
  out.link = str(b.link, 1000);
  if (out.link && !isHttp(out.link)) throw new E("badlink");
  out.links = links.length > 1 ? links : [];
  if (links.length > 1) out.link = "";
  if (out.video && !ytId(out.video)) throw new E("badvideo");
  out.vid = out.video ? ytId(out.video) : "";
  out.sec = b.sec === "c" || b.sec === "a" ? b.sec : "";
  out.tag = out.sec === "a" && !(typeof b.tag === "string" && b.tag.trim()) ? "" : cleanTag(b.tag);
  let ksv = parseInt(b.ks, 10);
  if (ksv !== 0 && ksv !== 1) ksv = 0;
  out.ks = ksv;
  out.tklink = str(b.tklink, 1000);
  if (out.tklink && !isHttp(out.tklink)) throw new E("badlink");
  const tc = parseInt(b.tkcost, 10);
  out.tkcost = out.tklink && tc > 0 ? Math.min(tc, 1000) : 0;
  if (typeof b.thumb === "string" && b.thumb !== "") {
    if (!IMG_RE.test(b.thumb) || b.thumb.length > 300000) throw new E("badimg");
    out.thumb = b.thumb;
  } else if (b.thumb === "") out.thumb = "";
  if (b.cover) {
    if (typeof b.cover !== "string" || !IMG_RE.test(b.cover) || b.cover.length > 2000000) throw new E("badimg");
    out.cover = b.cover;
  }
  return out;
}

const cntS = (env, ym, k, n) => env.DB.prepare("INSERT INTO ev(ym, k, n) VALUES(?, ?, ?) ON CONFLICT(ym, k) DO UPDATE SET n=n+excluded.n").bind(ym, k, n);
const cntQ = (env, k, n) => { if (n > 0) return env.DB.batch([cntS(env, "B", k, n), cntS(env, "B:" + ymOf(Date.now()), k, n)]).catch(() => {}); };

const needAdmin = user => {
  if (!user || !user.admin) throw new E("forbidden", 403);
};

async function purgeUser(env, uid) {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM likes WHERE uid=? OR uid=?").bind(uid, "u" + uid),
    env.DB.prepare("DELETE FROM cs WHERE uid=?").bind(uid),
    env.DB.prepare("UPDATE posts SET likes=(SELECT COUNT(*) FROM likes WHERE post_id=posts.id)"),
    env.DB.prepare("DELETE FROM wallet WHERE uid=?").bind(uid),
    env.DB.prepare("DELETE FROM wtx WHERE uid=?").bind(uid),
    env.DB.prepare("DELETE FROM cto WHERE uid=?").bind(uid),
    env.DB.prepare("DELETE FROM ctm WHERE uid=?").bind(uid),
    env.DB.prepare("DELETE FROM ctc WHERE uid=?").bind(uid),
    env.DB.prepare("DELETE FROM subs WHERE uid=?").bind(uid),
    env.DB.prepare("DELETE FROM nt WHERE uid=?").bind(uid),
    env.DB.prepare("DELETE FROM tokens WHERE uid=?").bind(uid),
    env.DB.prepare("DELETE FROM ntd WHERE uid=?").bind(uid),
    env.DB.prepare("DELETE FROM prefs WHERE uid=?").bind(uid),
    env.DB.prepare("DELETE FROM gv_p WHERE uid=?").bind(uid),
    env.DB.prepare("DELETE FROM bp WHERE uid=?").bind(uid),
    env.DB.prepare("DELETE FROM code_uses WHERE uid=?").bind(uid),
    env.DB.prepare("DELETE FROM nh WHERE uid=?").bind(uid),
    env.DB.prepare("DELETE FROM ipl WHERE uid=?").bind(uid),
    env.DB.prepare("DELETE FROM users WHERE uid=?").bind(uid)
  ]);
}

const nhLog = (env, uid, list, by) => list.length ? env.DB.batch(list.map(x => env.DB.prepare("INSERT INTO nh(uid, k, o, n, t, b) VALUES(?, ?, ?, ?, ?, ?)").bind(uid, x[0], String(x[1]).slice(0, 60), String(x[2]).slice(0, 60), Date.now(), by))).catch(() => {}) : null;

const H = {};

const AD_TABS = ["home", "script", "sup", "tk", "adv", "wal", "cd", "bp", "cl", "ap"];
const VIS_TABS = ["home", "script", "cl", "ap", "wal", "cd", "bp", "sup", "fp", "ct", "chat", "coin"];
const hidTabs = env => memo("hidtabs", 5000, async () => {
  const r = await env.DB.prepare("SELECT v FROM cfgs WHERE k='tabhide'").first();
  let a = [];
  try { a = JSON.parse(r && r.v); } catch (e) { a = []; }
  return Array.isArray(a) ? a.filter(x => VIS_TABS.includes(x)) : [];
});
const secTab = sec => sec === "c" ? "cl" : sec === "a" ? "ap" : sec === "s" || sec === "" || sec === undefined ? "script" : "";
async function tabGate(env, user, tab) {
  if (!tab || (user && user.admin)) return;
  if ((await hidTabs(env)).includes(tab)) throw new E("off", 403);
}
const TK_ACT = [50, 100, 200, 400, 800];
const TK_AD = [250, 500, 1000, 2000, 4000];
const TK_FULL = 10000;
function tkIdx(v, d) {
  const n = parseInt(v, 10);
  return n >= 0 && n <= 4 ? n : d;
}
function tkCfg(m) {
  const c = parseInt(m.tkcost, 10);
  return {act: tkIdx(m.tkact, 1), ad: tkIdx(m.tkad, 2), cost: c >= 1 && c <= 1000 ? c : 1};
}
const AD_TYPES = ["banner", "direct"];
function normTabs(raw) {
  let o = null;
  try { o = typeof raw === "string" ? JSON.parse(raw) : raw; } catch (e) { o = null; }
  const out = {};
  for (const t of AD_TABS) {
    const c = o && typeof o === "object" ? o[t] : null;
    const on = c && typeof c.on === "boolean" ? c.on : true;
    const list = c && Array.isArray(c.t) ? AD_TYPES.filter(x => c.t.includes(x)) : AD_TYPES.slice();
    out[t] = {on, t: list};
  }
  return out;
}

const trChunks = t => {
  const out = [];
  let cur = "";
  for (const part of t.split(/(?<=[\n.!?])/)) {
    if (cur && cur.length + part.length > 1200) { out.push(cur); cur = ""; }
    cur += part;
    while (cur.length > 1500) { out.push(cur.slice(0, 1200)); cur = cur.slice(1200); }
  }
  if (cur) out.push(cur);
  return out;
};
async function trOne(c) {
  try {
    const r = await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=vi&tl=en&dt=t", {method: "POST", headers: {"Content-Type": "application/x-www-form-urlencoded"}, body: "q=" + encodeURIComponent(c), signal: AbortSignal.timeout(6000)});
    if (r.ok) {
      const j = await r.json();
      if (Array.isArray(j) && Array.isArray(j[0])) { const s = j[0].map(x => (x && typeof x[0] === "string") ? x[0] : "").join(""); if (s) return s; }
    }
  } catch (e) {}
  if (c.length <= 480) {
    try {
      const r = await fetch("https://api.mymemory.translated.net/get?langpair=vi|en&q=" + encodeURIComponent(c), {signal: AbortSignal.timeout(6000)});
      if (r.ok) { const j = await r.json(); const s = j && j.responseData && j.responseData.translatedText; if (typeof s === "string" && s && !/MYMEMORY WARNING/i.test(s)) return s; }
    } catch (e) {}
  }
  return null;
}
async function trText(t) {
  const parts = await Promise.all(trChunks(t).map(trOne));
  return parts.some(p => p == null) ? null : parts.join("");
}
H.tr = async ({env, q, ip}) => {
  const src = Array.isArray(q.x) ? q.x.slice(0, 30) : [];
  const xs = src.map(v => typeof v === "string" ? v.slice(0, 4000) : "");
  if (!xs.length) return {r: []};
  await limit(env, "tr:" + await ipHash(env, ip), 90, 60);
  const hs = await Promise.all(xs.map(async x => hex(await sha("vi>en:" + x)).slice(0, 40)));
  const uniq = [...new Set(hs)];
  const got = {};
  const rs = await env.DB.prepare("SELECT h, t FROM trc WHERE h IN (" + uniq.map(() => "?").join(",") + ")").bind(...uniq).all();
  for (const r of rs.results || []) got[r.h] = r.t;
  const todo = [];
  xs.forEach((x, i) => { if (x.trim() && got[hs[i]] == null && !todo.some(o => o.h === hs[i])) todo.push({h: hs[i], x}); });
  const run = todo.slice(0, 12);
  const done = await Promise.all(run.map(async o => ({h: o.h, t: await trText(o.x)})));
  const ins = [];
  for (const d of done) if (d.t != null) { got[d.h] = d.t; ins.push(env.DB.prepare("INSERT OR REPLACE INTO trc(h, t, ts) VALUES(?, ?, ?)").bind(d.h, d.t, Date.now())); }
  if (ins.length) await env.DB.batch(ins);
  if (Math.random() < 0.01) await env.DB.prepare("DELETE FROM trc WHERE ts < ?").bind(Date.now() - 30 * DAY).run().catch(() => {});
  return {r: xs.map((x, i) => x.trim() ? (got[hs[i]] != null ? got[hs[i]] : null) : x)};
};

H.cfg = async ({env, wait, cc}) => {
  if (wait) wait(gvFinish(env));
  const r = await env.DB.prepare("SELECT k, v FROM cfgs WHERE k IN ('ab','ads','vpn','tabs','tabhide','tkact','tkad','tkcost','tkb','tkv','bot')").all();
  const m = {};
  for (const x of r.results || []) m[x.k] = x.v;
  return {cc: /^[A-Za-z]{2}$/.test(cc || "") ? cc.toUpperCase() : "", gid: env.GOOGLE_CLIENT_ID || "", ts: tsOn(env) && m.bot !== "0" ? env.TURNSTILE_SITEKEY : "", bot: m.bot !== "0", botOk: tsOn(env), ab: m.ab === "1", ads: m.ads !== "0", vpn: m.vpn === "1", tkb: m.tkb !== "0", tkv: m.tkv !== "0", tabs: normTabs(m.tabs), hid: (() => { try { const a = JSON.parse(m.tabhide); return Array.isArray(a) ? a.filter(x => VIS_TABS.includes(x)) : []; } catch (e) { return []; } })(), tk: tkCfg(m)};
};

H.setset = async ({env, q, user}) => {
  needAdmin(user);
  const keys = ["ab", "ads", "vpn", "tkb", "tkv", "bot"].filter(k => q[k] !== undefined);
  if (keys.some(k => typeof q[k] !== "boolean")) throw new E("invalid");
  const hasTabs = q.tabs !== undefined;
  const tkk = [["tkact", 0, 4], ["tkad", 0, 4], ["tkcost", 1, 1000]].filter(x => q[x[0]] !== undefined);
  if (tkk.some(x => !Number.isInteger(q[x[0]]) || q[x[0]] < x[1] || q[x[0]] > x[2])) throw new E("invalid");
  const hasHid = q.hid !== undefined;
  if (hasHid && (!Array.isArray(q.hid) || q.hid.length > 20 || q.hid.some(x => typeof x !== "string"))) throw new E("invalid");
  if (!keys.length && !hasTabs && !tkk.length && !hasHid) throw new E("invalid");
  if (hasTabs && (!q.tabs || typeof q.tabs !== "object" || Array.isArray(q.tabs))) throw new E("invalid");
  const sql = "INSERT INTO cfgs(k, v) VALUES(?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v";
  const st = keys.map(k => env.DB.prepare(sql).bind(k, q[k] ? "1" : "0"));
  if (hasTabs) st.push(env.DB.prepare(sql).bind("tabs", JSON.stringify(normTabs(q.tabs))));
  if (hasHid) st.push(env.DB.prepare(sql).bind("tabhide", JSON.stringify(q.hid.filter(x => VIS_TABS.includes(x)))));
  tkk.forEach(x => st.push(env.DB.prepare(sql).bind(x[0], String(q[x[0]]))));
  await env.DB.batch(st);
  memC.delete("hidtabs");
  const c = await H.cfg({env, wait: null, cc: ""});
  return {ok: true, ab: c.ab, ads: c.ads, vpn: c.vpn, tkb: c.tkb, tkv: c.tkv, bot: c.bot, botOk: c.botOk, ts: c.ts, tabs: c.tabs, hid: c.hid, tk: c.tk};
};

const vpnMem = new Map();
async function vpnCheck(env, ip, force) {
  if (!force) {
    const r = await env.DB.prepare("SELECT v FROM cfgs WHERE k='vpn'").first();
    if (!r || r.v !== "1") return false;
  }
  if (!ip || ip === "0" || /^(10\.|127\.|192\.168\.|::1$)/.test(ip)) return false;
  const hit = vpnMem.get(ip);
  if (hit && Date.now() - hit.t < (Number(env.VPN_TTL) || 1800000)) return hit.v;
  let v = false;
  try {
    const base = env.VPN_API || "https://api.ipapi.is";
    const res = await fetch(base + "/?q=" + encodeURIComponent(ip), {signal: AbortSignal.timeout(3500)});
    if (res.ok) {
      const j = await res.json();
      v = !!(j && !j.is_mobile && (j.is_vpn || j.is_proxy || j.is_tor));
      if (vpnMem.size > 2000) vpnMem.clear();
      vpnMem.set(ip, {v, t: Date.now()});
    }
  } catch (e) {
    v = false;
  }
  return v;
}
H.vpn = async ({env, q, ip}) => ({vpn: await vpnCheck(env, ip, q.force === "1")});

async function tkRow(env, uid) {
  await env.DB.prepare("INSERT OR IGNORE INTO tokens(uid) VALUES(?)").bind(uid).run();
  return await env.DB.prepare("SELECT uid, bal, prog, act_t, ad_t, day, act_d, fu FROM tokens WHERE uid=?").bind(uid).first();
}
const tkOut = r => ({bal: r.bal, pct: Math.min(100, Math.floor(r.prog / TK_FULL * 1000) / 10), fu: r.fu || 0});
async function tkCfgGet(env) {
  const r = await env.DB.prepare("SELECT k, v FROM cfgs WHERE k IN ('tkact','tkad','tkcost')").all();
  const m = {};
  for (const x of r.results || []) m[x.k] = x.v;
  return tkCfg(m);
}
function tkAdd(r, pts) {
  const total = r.prog + pts;
  return {bal: r.bal + Math.floor(total / TK_FULL), prog: total % TK_FULL};
}

H.tkme = async ({env, user}) => {
  if (!user) throw new E("login", 401);
  const r = await tkRow(env, user.uid);
  const c = await tkCfgGet(env);
  return {...tkOut(r), cfg: c};
};

H.tkact = async ({env, user}) => {
  if (!user) throw new E("login", 401);
  await limit(env, "tka:" + user.uid, 12, 60);
  const r = await tkRow(env, user.uid), c = await tkCfgGet(env), now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  const used = r.day === day ? r.act_d : 0;
  const cap = 3 * TK_FULL;
  if (now - r.act_t < 18000 || used >= cap) return {credited: false, ...tkOut(r)};
  const pts = Math.min(TK_ACT[c.act], cap - used), n = tkAdd(r, pts);
  const w = await env.DB.prepare("UPDATE tokens SET bal=?, prog=?, act_t=?, day=?, act_d=? WHERE uid=? AND act_t=? AND bal=? AND prog=?").bind(n.bal, n.prog, now, day, used + pts, user.uid, r.act_t, r.bal, r.prog).run();
  if (!w.meta.changes) return {credited: false, ...tkOut(r)};
  await cntQ(env, "tkg", n.bal - r.bal);
  return {credited: true, ...tkOut({bal: n.bal, prog: n.prog})};
};

H.tkbeat = async ({env, user, ip}) => {
  if (!user) throw new E("login", 401);
  if (await vpnCheck(env, ip, true)) throw new E("vpn", 403);
  await limit(env, "tkb:" + user.uid, 20, 60);
  const r = await tkRow(env, user.uid), c = await tkCfgGet(env), now = Date.now(), gap = now - r.ad_t;
  if (gap < 9000) return {credited: false, ...tkOut(r)};
  if (gap > 35000) {
    await env.DB.prepare("UPDATE tokens SET ad_t=? WHERE uid=? AND ad_t=?").bind(now, user.uid, r.ad_t).run();
    return {credited: false, ...tkOut(r)};
  }
  const n = tkAdd(r, TK_AD[c.ad]);
  const w = await env.DB.prepare("UPDATE tokens SET bal=?, prog=?, ad_t=? WHERE uid=? AND ad_t=? AND bal=? AND prog=?").bind(n.bal, n.prog, now, user.uid, r.ad_t, r.bal, r.prog).run();
  if (!w.meta.changes) return {credited: false, ...tkOut(r)};
  await cntQ(env, "tkg", n.bal - r.bal);
  return {credited: true, ...tkOut({bal: n.bal, prog: n.prog})};
};

async function hasTkp(env, uid) {
  const r = await env.DB.prepare("SELECT (EXISTS(SELECT 1 FROM tkp WHERE uid=?) OR EXISTS(SELECT 1 FROM wtx WHERE uid=? AND kind='buy')) AS x").bind(uid, uid).first();
  return !!(r && r.x);
}

H.tkuse = async ({env, q}) => {
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  const p = await env.DB.prepare("SELECT tklink FROM posts WHERE id=? AND hidden=0").bind(id).first();
  if (!p || !p.tklink) throw new E("notfound", 404);
  return {link: p.tklink, cost: 0};
};

H.ptkget = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  const p = await env.DB.prepare("SELECT tklink, tkcost FROM posts WHERE id=?").bind(id).first();
  if (!p) throw new E("notfound", 404);
  return {tklink: p.tklink, tkcost: p.tkcost};
};

H.list = async ({env, q, user}) => { await tabGate(env, user, secTab(q.sec)); return memo("list:" + JSON.stringify([q.sort, q.cursor, q.limit, q.tag, q.sec]), 15000, () => listRaw(env, q)); };
const listRaw = async (env, q) => {
  const sort = ["new", "old", "pop"].includes(q.sort) ? q.sort : "new";
  const cur = Math.max(0, parseInt(q.cursor, 10) || 0);
  const lim = Math.min(20, Math.max(1, parseInt(q.limit, 10) || 12));
  const order = sort === "pop" ? "views DESC, created DESC" : sort === "old" ? "created ASC" : "created DESC";
  const tg = typeof q.tag === "string" ? q.tag.trim().slice(0, 24) : "";
  const sc = q.sec === "c" ? " AND sec='c'" : q.sec === "a" ? " AND sec='a'" : q.sec === "s" ? " AND sec NOT IN ('c','a')" : "";
  const tw = (tg ? " AND tag=? COLLATE NOCASE" : "") + sc, tb = tg ? [tg] : [];
  const cmds = [env.DB.prepare("SELECT " + PCOLS + " FROM posts WHERE hidden=0 AND pinned=0" + tw + " ORDER BY " + order + " LIMIT ? OFFSET ?").bind(...tb, lim, cur)];
  if (cur === 0) cmds.push(env.DB.prepare("SELECT " + PCOLS + " FROM posts WHERE hidden=0 AND pinned=1" + tw + " ORDER BY pinned_at DESC").bind(...tb));
  const rs = await env.DB.batch(cmds);
  const members = await membersN(env);
  const rows = rs[0].results;
  const pins = cur === 0 ? rs[1].results : [];
  return {
    posts: [...pins, ...rows].map(r => outPost(r, false)),
    next: rows.length === lim ? cur + lim : null,
    members
  };
};

H.pv = async ({env}) => memo("pv", 15000, async () => { const r = await env.DB.prepare("SELECT k, v FROM cfgs WHERE k IN ('pv','pvf')").all(); const m = {}; for (const x of r.results || []) m[x.k] = x.v; return {v: m.pv || "0", f: m.pvf || "0"}; });
H.all = async ({env, q}) => {
  const cur = Math.max(0, parseInt(q.cursor, 10) || 0), lim = 40;
  const since = Math.max(0, parseInt(q.since, 10) || 0);
  if (since) {
    const r2 = await env.DB.prepare("SELECT " + PCOLS + " FROM posts WHERE hidden=0 AND pinned=0 AND created>? ORDER BY created DESC LIMIT ? OFFSET ?").bind(since, lim, cur).all();
    const rw = r2.results || [];
    return {posts: rw.map(x => outPost(x, false)), next: rw.length === lim ? cur + lim : null};
  }
  const r = await env.DB.prepare("SELECT " + PCOLS + " FROM posts WHERE hidden=0 ORDER BY created DESC LIMIT ? OFFSET ?").bind(lim, cur).all();
  const rows = r.results || [];
  return {posts: rows.map(x => outPost(x, false)), next: rows.length === lim ? cur + lim : null};
};

H.post = async ({env, q}) => {
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  const r = await env.DB.prepare("SELECT " + PCOLS + " FROM posts WHERE id=? AND hidden=0").bind(id).first();
  if (!r) throw new E("notfound", 404);
  return {post: outPost(r, false)};
};

H.cover = async ({env, q}) => {
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  const r = await env.DB.prepare("SELECT c.data AS data FROM covers c JOIN posts p ON p.id=c.id WHERE c.id=? AND p.hidden=0").bind(id).first();
  return {data: r ? r.data : ""};
};

H.vid = async ({env, q}) => {
  const v = str(q.v, 20);
  if (!/^[\w-]{11}$/.test(v)) throw new E("notfound", 404);
  const r = await env.DB.prepare("SELECT " + PCOLS + " FROM posts WHERE vid=? AND hidden=0 ORDER BY created DESC LIMIT 1").bind(v).first();
  if (!r) throw new E("notfound", 404);
  return {post: outPost(r, false)};
};

H.check = async ({env, q}) => {
  const u = str(q.u, 40).toLowerCase();
  if (!USER_RE.test(u)) throw new E("invalid");
  return {free: !(await env.DB.prepare("SELECT 1 AS x FROM users WHERE username=?").bind(u).first())};
};

const visiblePost = async (env, id, user) => {
  if (!PID.test(id)) throw new E("notfound", 404);
  const p = await env.DB.prepare("SELECT hidden FROM posts WHERE id=?").bind(id).first();
  if (!p || (p.hidden === 1 && !(user && user.admin))) throw new E("notfound", 404);
};

H.hit = async ({env, q, ip}) => {
  const d = devOf(q);
  await limit(env, "ht:" + (await ipHash(env, ip)), 60, 600);
  await env.DB.batch(seen(env, d, Date.now()));
  return {ok: true};
};

H.vs = async ({env, q, user, ip}) => {
  const d = devOf(q);
  const id = str(q.id, 40);
  await visiblePost(env, id, user);
  await limit(env, "vs:" + (await ipHash(env, ip)), 120, 600);
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO vw(k, t) VALUES(?, ?) ON CONFLICT(k) DO UPDATE SET t=excluded.t").bind("s:" + id + ":" + d, now),
    ...seen(env, d, now)
  ]);
  return {ok: true, wait: VIEW_MS};
};

H.view = async ({env, q, user, ip}) => {
  const d = devOf(q);
  const id = str(q.id, 40);
  await visiblePost(env, id, user);
  const now = Date.now(), sk = "s:" + id + ":" + d, nk = "n:" + id + ":" + d;
  const cur = async () => (await env.DB.prepare("SELECT views FROM posts WHERE id=?").bind(id).first()).views;
  const st = await env.DB.prepare("SELECT t FROM vw WHERE k=?").bind(sk).first();
  if (!st || now - st.t < VIEW_MS || now - st.t > 600000) return {counted: false, views: await cur()};
  const gone = await env.DB.prepare("DELETE FROM vw WHERE k=? AND t=?").bind(sk, st.t).run();
  if (!gone.meta.changes) return {counted: false, views: await cur()};
  const cd = await env.DB.prepare("SELECT t FROM vw WHERE k=?").bind(nk).first();
  if (cd && now - cd.t < VIEW_COOL) return {counted: false, views: await cur()};
  await limit(env, "vc:" + (await ipHash(env, ip)), 20, 600);
  const rs = await env.DB.batch([
    env.DB.prepare("INSERT INTO vw(k, t) VALUES(?, ?) ON CONFLICT(k) DO UPDATE SET t=excluded.t").bind(nk, now),
    env.DB.prepare("UPDATE posts SET views=views+1 WHERE id=?").bind(id),
    env.DB.prepare("INSERT OR IGNORE INTO pv(post_id, did, t) VALUES(?, ?, ?)").bind(id, d, now),
    env.DB.prepare("INSERT INTO ev(ym, k, n) SELECT ?, 'v', 1 WHERE changes() > 0 ON CONFLICT(ym, k) DO UPDATE SET n=n+1").bind(ymOf(now)),
    ...seen(env, d, now),
    env.DB.prepare("SELECT views FROM posts WHERE id=?").bind(id)
  ]);
  if (Math.random() < 0.02) {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM vw WHERE t < ? AND ((k LIKE 's:%' AND t < ?) OR (k LIKE 'n:%' AND t < ?) OR (k LIKE 'k:%' AND t < ?))").bind(now - 60000, now - 600000, now - VIEW_COOL, now - 60000),
      env.DB.prepare("DELETE FROM rl WHERE exp < ?").bind(now)
    ]);
  }
  return {counted: true, views: rs[rs.length - 1].results[0].views};
};

H.click = async ({env, q, user, ip}) => {
  const d = devOf(q);
  const id = str(q.id, 40);
  await visiblePost(env, id, user);
  await limit(env, "ck:" + (await ipHash(env, ip)), 60, 600);
  const now = Date.now(), kk = "k:" + id + ":" + d;
  const dup = await env.DB.prepare("SELECT t FROM vw WHERE k=?").bind(kk).first();
  if (dup && now - dup.t < 3000) return {ok: true};
  await env.DB.batch([
    env.DB.prepare("INSERT INTO vw(k, t) VALUES(?, ?) ON CONFLICT(k) DO UPDATE SET t=excluded.t").bind(kk, now),
    env.DB.prepare("INSERT INTO ck(post_id, did, t) VALUES(?, ?, ?)").bind(id, d, now),
    env.DB.prepare("INSERT OR IGNORE INTO pv(post_id, did, t) VALUES(?, ?, ?)").bind(id, d, now),
    ...seen(env, d, now)
  ]);
  return {ok: true};
};

H.register = async ({env, q, ip}) => {
  const u = str(q.u, 40).toLowerCase(), name = str(q.name, 30);
  if (!USER_RE.test(u)) throw new E("invalid");
  if (!name) throw new E("name");
  if (!strongEnough(q.p)) throw new E("weak");
  const rs = await env.DB.batch([
    ...limitSt(env, "reg:" + (await ipHash(env, ip)), 3600),
    env.DB.prepare("SELECT 1 AS x FROM users WHERE username=?").bind(u)
  ]);
  limitChk(rs[1], 20);
  if (rs[2].results.length) throw new E("taken", 409);
  const pass = await hashPw(env, q.p), uid = rndHex(12), now = Date.now();
  for (let i = 0; i < 6; i++) {
    try {
      await env.DB.prepare("INSERT INTO users(uid, username, display, account_id, pass, created, last_seen) VALUES(?, ?, ?, ?, ?, ?, ?)").bind(uid, u, name, newAccountId(), pass, now, now).run();
      await cntQ(env, "acc", 1);
      return {ok: true};
    } catch (e) {
      if (await env.DB.prepare("SELECT 1 AS x FROM users WHERE username=?").bind(u).first()) throw new E("taken", 409);
    }
  }
  throw new E("idfail", 500);
};

H.login = async ({env, q, ip, wait}) => {
  const u = str(q.u, 40).toLowerCase(), p = typeof q.p === "string" ? q.p : "";
  if (!USER_RE.test(u) || !p || p.length > 128) throw new E("invalid", 401);
  const rs = await env.DB.batch([
    ...limitSt(env, "lg:" + (await ipHash(env, ip)), 60),
    ...limitSt(env, "lu:" + u, 300),
    env.DB.prepare("SELECT " + UCOLS + ", avatar FROM users WHERE username=?").bind(u)
  ]);
  limitChk(rs[1], 30);
  limitChk(rs[3], 10);
  const r = rs[4].results[0];
  const user = r && mapUser(r, env);
  if (!user) { await checkPw(p, "p1$100000$00000000000000000000000000000000$" + "0".repeat(64)); throw new E("invalid", 401); }
  if (!(await checkPw(p, user.pass))) throw new E("invalid", 401);
  if (user.banned) throw new E("banned", 403);
  const sv = await claim(env, user, q.d);
  wait(env.DB.prepare("UPDATE users SET last_seen=? WHERE uid=?").bind(Date.now(), user.uid).run());
  return {user: outUser(user, {avatar: r.avatar}), token: await makeToken(env, user.uid, sv)};
};

H.glogin = async ({env, q, ip}) => {
  await limit(env, "gl:" + (await ipHash(env, ip)), 20, 600);
  if (!env.GOOGLE_CLIENT_ID) throw new E("gcfg", 500);
  const g = await verifyGoogle(env, q.cred);
  const email = g.email.trim().toLowerCase();
  const uid = hex(await sha("g:" + g.sub)).slice(0, 24);
  const now = Date.now();
  const sel = "SELECT " + UCOLS + ", avatar FROM users WHERE uid=?";
  let r = await env.DB.prepare(sel).bind(uid).first();
  if (r) {
    if (r.email !== email) await env.DB.prepare("UPDATE users SET email=? WHERE uid=?").bind(email, uid).run();
  } else {
    const name = str(g.name, 30) || email.split("@")[0].slice(0, 30);
    const pic = typeof g.picture === "string" && /^https:\/\/[^\s]{1,400}$/.test(g.picture) ? g.picture : "";
    for (let i = 0; i < 6 && !r; i++) {
      try {
        await env.DB.prepare("INSERT INTO users(uid, username, display, account_id, pass, avatar, created, last_seen, email) VALUES(?, ?, ?, ?, '', ?, ?, ?, ?)").bind(uid, "g" + uid, name, newAccountId(), pic, now, now, email).run();
        await cntQ(env, "acc", 1);
      } catch (e) {}
      r = await env.DB.prepare(sel).bind(uid).first();
    }
    if (!r) throw new E("idfail", 500);
  }
  r = await env.DB.prepare(sel).bind(uid).first();
  const user = mapUser(r, env);
  if (user.banned) throw new E("banned", 403);
  const sv = await claim(env, user, q.d);
  await env.DB.prepare("UPDATE users SET last_seen=? WHERE uid=?").bind(now, uid).run();
  return {user: outUser(user, {avatar: r.avatar}), token: await makeToken(env, uid, sv)};
};

H.logout = async ({env, user}) => {
  if (user) await env.DB.prepare(user.admin ? "UPDATE users SET last_seen=0 WHERE uid=?" : "UPDATE users SET last_seen=0, sv=sv+CASE WHEN act=1 THEN 1 ELSE 0 END, act=0 WHERE uid=?").bind(user.uid).run();
  return {ok: true};
};

H.setlock = async ({env, q, user}) => {
  needLogin(user);
  if (typeof q.off !== "boolean") throw new E("invalid");
  if (user.admin) return {ok: true, lockOff: true};
  await env.DB.prepare("UPDATE users SET dl=?, act=0 WHERE uid=?").bind(q.off ? 1 : 0, user.uid).run();
  return {ok: true, lockOff: q.off};
};

H.cs = async ({env, q, user}) => {
  needLogin(user);
  if (q.set === 1 || q.set === "1" || q.set === true) {
    await env.DB.prepare("INSERT OR IGNORE INTO cs(uid, t) VALUES(?, ?)").bind(user.uid, Date.now()).run();
    return {cs: true};
  }
  const r = await env.DB.prepare("SELECT 1 AS x FROM cs WHERE uid=?").bind(user.uid).first();
  return {cs: !!r};
};

H.me = async ({env, q, user, tok}) => {
  if (!user) {
    const u = tok && (await loadUser(env, tok.uid));
    if (u && u.banned) return {user: null, banned: true};
    return {user: null};
  }
  if (user.banned) return {user: null, banned: true};
  const rs = await env.DB.batch([
    env.DB.prepare("UPDATE users SET last_seen=? WHERE uid=?").bind(Date.now(), user.uid),
    env.DB.prepare("SELECT avatar FROM users WHERE uid=?").bind(user.uid),
    env.DB.prepare("SELECT 1 AS x FROM cs WHERE uid=?").bind(user.uid)
  ]);
  return {user: outUser(user, q.full ? {avatar: rs[1].results[0].avatar} : {}), members: await membersN(env), cs: rs[2].results.length > 0};
};

H.verify = async ({env, q, user}) => {
  if (!user) throw new E("login", 401);
  await limit(env, "vf:" + user.uid, 10, 300);
  if (!(await checkPw(typeof q.p === "string" ? q.p : "", user.pass))) throw new E("wrong", 403);
  return {ok: true};
};

H.psave = async ({env, q, user}) => {
  if (!user) throw new E("login", 401);
  const now = Date.now();
  const nu = user.google || q.username === undefined ? user.username : str(q.username, 40).toLowerCase();
  const nn = q.displayName === undefined ? user.displayName : str(q.displayName, 30);
  if (!nn) throw new E("name");
  if (nu !== user.username) {
    if (!USER_RE.test(nu)) throw new E("invalid");
    if (!user.admin && +user.unAt && now < +user.unAt + 14 * DAY) throw new E("locked", 403);
  }
  if (nn !== user.displayName && !user.admin && +user.nmAt && now < +user.nmAt + 7 * DAY) throw new E("locked", 403);
  let newPw = "";
  if (q.password) {
    if (user.google) throw new E("google");
    if (!strongEnough(q.password)) throw new E("weak");
    if (!(await checkPw(typeof q.cur === "string" ? q.cur : "", user.pass))) throw new E("wrong", 403);
    if (q.password === q.cur) throw new E("same");
    newPw = q.password;
  }
  if (q.avatar && (typeof q.avatar !== "string" || !IMG_RE.test(q.avatar) || q.avatar.length > 120000)) throw new E("badimg");
  const sets = [], vals = [];
  if (nu !== user.username) {
    sets.push("username=?", "un_at=?");
    vals.push(nu, now);
  }
  if (nn !== user.displayName) {
    sets.push("display=?");
    vals.push(nn);
    if (!user.admin) { sets.push("nm_at=?"); vals.push(now); }
  }
  let sv = user.sv;
  if (newPw) {
    sv = String((+user.sv || 0) + 1);
    sets.push("pass=?", "sv=?");
    vals.push(await hashPw(env, newPw), +sv);
  }
  if (q.avatar) { sets.push("avatar=?"); vals.push(q.avatar); }
  if (sets.length) {
    try {
      await env.DB.prepare("UPDATE users SET " + sets.join(", ") + " WHERE uid=?").bind(...vals, user.uid).run();
    } catch (e) {
      throw new E("taken", 409);
    }
    await nhLog(env, user.uid, [...(nu !== user.username ? [["u", user.username, nu]] : []), ...(nn !== user.displayName ? [["n", user.displayName, nn]] : [])], "self");
  }
  const r = await env.DB.prepare("SELECT " + UCOLS + ", avatar FROM users WHERE uid=?").bind(user.uid).first();
  return {user: outUser(mapUser(r, env), {avatar: r.avatar}), token: newPw ? await makeToken(env, user.uid, sv) : undefined};
};

H.pdel = async ({env, q, user}) => {
  if (!user) throw new E("login", 401);
  if (user.admin) throw new E("admin", 403);
  await limit(env, "vf:" + user.uid, 10, 300);
  if (!user.google && !(await checkPw(typeof q.p === "string" ? q.p : "", user.pass))) throw new E("wrong", 403);
  await purgeUser(env, user.uid);
  return {ok: true};
};

H.plist = async ({env, q, user}) => {
  needAdmin(user);
  const cur = Math.max(0, parseInt(q.cursor, 10) || 0), lim = 20;
  const r = await env.DB.prepare("SELECT " + PCOLS + " FROM posts ORDER BY created DESC LIMIT ? OFFSET ?").bind(lim, cur).all();
  return {posts: r.results.map(x => outPost(x, true)), next: r.results.length === lim ? cur + lim : null};
};

H.psavepost = async ({env, q, user}) => {
  needAdmin(user);
  const d = cleanPost(q), now = Date.now();
  const editing = q.id ? str(q.id, 40) : "";
  if (editing) {
    if (!PID.test(editing)) throw new E("notfound", 404);
    const old = await env.DB.prepare("SELECT 1 AS x FROM posts WHERE id=?").bind(editing).first();
    if (!old) throw new E("notfound", 404);
    if (d.tag) d.tag = await ensureTag(env, d.tag);
    const sets = ["title=?", "descr=?", "link=?", "btn=?", "links=?", "ldesc=?", "video=?", "vid=?", "tag=?", "sec=?", "tklink=?", "tkcost=?", "ks=?"];
    const vals = [d.title, d.desc, d.link, d.btn, JSON.stringify(d.links), d.ldesc, d.video, d.vid, d.tag, d.sec, d.tklink, d.tkcost, d.ks];
    if (d.thumb !== undefined) { sets.push("thumb=?"); vals.push(d.thumb); }
    const cmds = [env.DB.prepare("UPDATE posts SET " + sets.join(", ") + " WHERE id=?").bind(...vals, editing)];
    if (d.cover) cmds.push(env.DB.prepare("INSERT OR REPLACE INTO covers(id, data) VALUES(?, ?)").bind(editing, d.cover));
    await env.DB.batch(cmds);
    return {id: editing};
  }
  const id = rndHex(6);
  if (d.tag) d.tag = await ensureTag(env, d.tag);
  const cmds = [env.DB.prepare("INSERT INTO posts(id, title, descr, link, btn, links, ldesc, video, vid, thumb, created, pinned, pinned_at, tag, sec, tklink, tkcost, ks) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?)")
    .bind(id, d.title, d.desc, d.link, d.btn, JSON.stringify(d.links), d.ldesc, d.video, d.vid, d.thumb || "", now, d.tag, d.sec, d.tklink, d.tkcost, d.ks)];
  if (d.cover) cmds.push(env.DB.prepare("INSERT OR REPLACE INTO covers(id, data) VALUES(?, ?)").bind(id, d.cover));
  await env.DB.batch(cmds);
  return {id};
};

H.phide = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  const r = await env.DB.prepare("UPDATE posts SET hidden=? WHERE id=?").bind(q.hidden ? 1 : 0, id).run();
  if (!r.meta.changes) throw new E("notfound", 404);
  return {ok: true};
};

H.nlist = async ({env}) => {
  const r = await env.DB.prepare("SELECT id, title, body, created, updated FROM notes ORDER BY created DESC LIMIT 100").all();
  return {notes: r.results.map(x => ({id: x.id, title: x.title, body: x.body, createdAt: x.created, updatedAt: x.updated}))};
};

H.nsave = async ({env, q, user}) => {
  needAdmin(user);
  const title = str(q.title, 120), body = str(q.body, 5000);
  if (!title) throw new E("title");
  const now = Date.now();
  if (q.id) {
    const id = str(q.id, 40);
    if (!PID.test(id)) throw new E("notfound", 404);
    const r = await env.DB.prepare("UPDATE notes SET title=?, body=?, updated=? WHERE id=?").bind(title, body, now, id).run();
    if (!r.meta.changes) throw new E("notfound", 404);
    return {id};
  }
  const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM notes").first();
  if (n.n >= 100) throw new E("toomany");
  const id = rndHex(6);
  await env.DB.prepare("INSERT INTO notes(id, title, body, created, updated) VALUES(?, ?, ?, ?, ?)").bind(id, title, body, now, now).run();
  return {id};
};

H.ndel = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  const r = await env.DB.prepare("DELETE FROM notes WHERE id=?").bind(id).run();
  if (!r.meta.changes) throw new E("notfound", 404);
  return {ok: true};
};

H.tags = async ({env, q, user}) => { await tabGate(env, user, secTab(q && q.sec)); return memo("tags:" + (q && q.sec || ""), 30000, () => tagsRaw(env, q)); };
const tagsRaw = async (env, q) => {
  const sc = q && q.sec === "c" ? " AND p.sec='c'" : q && q.sec === "a" ? " AND p.sec='a'" : q && q.sec === "s" ? " AND p.sec NOT IN ('c','a')" : "";
  const r = await env.DB.prepare("SELECT t.name AS name, t.created AS created, (SELECT COUNT(*) FROM posts p WHERE p.tag=t.name AND p.hidden=0" + sc + ") AS n FROM tags t ORDER BY t.created ASC, t.name ASC").all();
  return {tags: r.results.map(x => ({name: x.name, n: x.n, created: x.created}))};
};

H.tagadd = async ({env, q, user}) => {
  needAdmin(user);
  return {name: await ensureTag(env, cleanTag(q.name))};
};

H.ptag = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  const name = await ensureTag(env, cleanTag(q.tag));
  const r = await env.DB.prepare("UPDATE posts SET tag=? WHERE id=?").bind(name, id).run();
  if (!r.meta.changes) throw new E("notfound", 404);
  return {ok: true, tag: name};
};

H.ppin = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  if (typeof q.pinned !== "boolean") throw new E("invalid");
  const r = await env.DB.prepare("UPDATE posts SET pinned=?, pinned_at=CASE WHEN ?=1 THEN ? ELSE 0 END WHERE id=?").bind(q.pinned ? 1 : 0, q.pinned ? 1 : 0, Date.now(), id).run();
  if (!r.meta.changes) throw new E("notfound", 404);
  return {ok: true, pinned: q.pinned};
};

H.pverify = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  if (typeof q.verified !== "boolean") throw new E("invalid");
  const r = await env.DB.prepare("UPDATE posts SET verified=? WHERE id=?").bind(q.verified ? 1 : 0, id).run();
  if (!r.meta.changes) throw new E("notfound", 404);
  return {ok: true, verified: q.verified};
};

H.pdelpost = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM posts WHERE id=?").bind(id),
    env.DB.prepare("DELETE FROM covers WHERE id=?").bind(id),
    env.DB.prepare("DELETE FROM likes WHERE post_id=?").bind(id),
    env.DB.prepare("DELETE FROM pv WHERE post_id=?").bind(id),
    env.DB.prepare("DELETE FROM ck WHERE post_id=?").bind(id)
  ]);
  return {ok: true};
};

const txMap = (x, withDetail) => {
  let d = {};
  try { d = JSON.parse(x.detail) || {}; } catch (e) { d = {}; }
  return {id: x.id, kind: x.kind || "topup", method: x.method, amount: x.amount, status: x.status, created: x.created, done: x.done, serial: d.serial || "", pin: d.pin || "", title: withDetail ? d.title || "" : "", sum: withDetail ? d.sum || "" : "", note: d.note || ""};
};
H.ulist = async ({env, q, user}) => {
  needAdmin(user);
  const s = str(q.q, 40).replace(/^#/, "").replace(/[%_\\"]/g, ""), now = Date.now();
  const cond = [], bind = [];
  if (s) {
    const like = "%" + s + "%", up = s.toUpperCase();
    cond.push("(u.username LIKE ? OR u.display LIKE ? OR u.account_id LIKE ? OR u.uid IN (SELECT uid FROM wtx WHERE id=? OR detail LIKE ?))");
    bind.push(like, like, like, up, '%"note":"' + up + '"%');
  }
  if (q.f === "pend") cond.push("u.uid IN (SELECT uid FROM wtx WHERE kind='topup' AND status='pending')");
  else if (q.f === "on") { cond.push("u.last_seen > ?"); bind.push(now - 330000); }
  else if (q.f === "ban") cond.push("u.banned=1");
  bind.push(now - 330000);
  const r = await env.DB.prepare("SELECT u.uid AS uid, u.username AS username, u.display AS display, u.account_id AS account_id, u.banned AS banned, u.last_seen AS last_seen, u.created AS created, u.email AS email, CAST(COALESCE(w.bal, 0) AS TEXT) AS vnd, CAST(COALESCE(t.bal, 0) AS TEXT) AS tok, COALESCE((SELECT bal FROM coinw WHERE uid=u.uid), 0) AS coin, EXISTS(SELECT 1 FROM wtx WHERE uid=u.uid AND kind='topup' AND status='pending') AS pend, EXISTS(SELECT 1 FROM wtx WHERE uid=u.uid AND kind='buy') AS plan FROM users u LEFT JOIN wallet w ON w.uid=u.uid LEFT JOIN tokens t ON t.uid=u.uid" + (cond.length ? " WHERE " + cond.join(" AND ") : "") + " ORDER BY pend DESC, (u.last_seen > ?) DESC, plan DESC, u.last_seen DESC, u.created DESC LIMIT 1000").bind(...bind).all();
  const rows = r.results || [], ids = new Set(rows.map(x => x.uid));
  const sum = {}, reqs = {}, names = {};
  if (ids.size) {
    const [a, b, c, d] = await env.DB.batch([
      env.DB.prepare("SELECT uid, status, COUNT(*) AS n, COALESCE(SUM(amount), 0) AS s FROM wtx WHERE kind='topup' GROUP BY uid, status"),
      env.DB.prepare("SELECT id, uid, kind, method, amount, status, detail, created, done FROM wtx WHERE kind='topup' ORDER BY created DESC LIMIT 600"),
      env.DB.prepare("SELECT id, uid, kind, method, amount, status, detail, created, done FROM wtx WHERE kind='topup' AND status='pending' LIMIT 500"),
      env.DB.prepare("SELECT uid, k, o, n, t FROM nh ORDER BY t DESC LIMIT 600")
    ]);
    for (const x of a.results || []) { if (!ids.has(x.uid)) continue; const o = sum[x.uid] = sum[x.uid] || {pend: 0, done: 0, rej: 0, sum: 0}; if (x.status === "pending") o.pend = x.n; else if (x.status === "done") { o.done = x.n; o.sum = x.s; } else o.rej += x.n; }
    const seenTx = new Set();
    for (const x of [...(c.results || []), ...(b.results || [])]) {
      if (seenTx.has(x.id) || !ids.has(x.uid)) continue;
      const l = reqs[x.uid] = reqs[x.uid] || [];
      if (x.status !== "pending" && l.filter(y => y.status !== "pending").length >= 3) continue;
      seenTx.add(x.id);
      l.push(txMap(x));
    }
    for (const l of Object.values(reqs)) l.sort((p, q2) => q2.created - p.created);
    for (const x of d.results || []) { if (!ids.has(x.uid)) continue; const l = names[x.uid] = names[x.uid] || []; if (l.length < 3) l.push({k: x.k, o: x.o, n: x.n, t: x.t}); }
  }
  return {
    users: rows.map(x => ({id: x.uid, username: x.email ? "" : x.username, google: !!x.email, displayName: x.display, accountId: x.account_id, banned: x.banned === 1, lastSeen: x.last_seen, created: x.created, vnd: nv(x.vnd), tok: nv(x.tok), coin: x.coin || 0, plan: x.plan === 1, tx: sum[x.uid] || {pend: 0, done: 0, rej: 0, sum: 0}, reqs: reqs[x.uid] || [], names: names[x.uid] || []})),
    next: null
  };
};

H.uhist = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 40);
  if (!/^[0-9a-f]{24}$/.test(id)) throw new E("notfound", 404);
  const [a, b] = await env.DB.batch([
    env.DB.prepare("SELECT id, kind, method, amount, status, detail, created, done FROM wtx WHERE uid=? ORDER BY created DESC LIMIT 100").bind(id),
    env.DB.prepare("SELECT k, o, n, t, b FROM nh WHERE uid=? ORDER BY t DESC LIMIT 50").bind(id)
  ]);
  return {items: (a.results || []).map(x => txMap(x, true)), names: (b.results || []).map(x => ({k: x.k, o: x.o, n: x.n, t: x.t, b: x.b}))};
};

H.uban = async ({env, q, user}) => {
  needAdmin(user);
  const t = await loadUser(env, str(q.id, 40));
  if (!t) throw new E("notfound", 404);
  if (t.admin) throw new E("admin", 403);
  await env.DB.prepare("UPDATE users SET banned=?, sv=sv+1 WHERE uid=?").bind(q.banned ? 1 : 0, t.uid).run();
  return {ok: true};
};

H.uout = async ({env, q, user}) => {
  needAdmin(user);
  const t = await loadUser(env, str(q.id, 40));
  if (!t) throw new E("notfound", 404);
  if (t.admin) throw new E("admin", 403);
  await env.DB.prepare("UPDATE users SET act=0, sv=sv+1, last_seen=0 WHERE uid=?").bind(t.uid).run();
  return {ok: true};
};

H.udel = async ({env, q, user}) => {
  needAdmin(user);
  const t = await loadUser(env, str(q.id, 40));
  if (!t) throw new E("notfound", 404);
  if (t.admin) throw new E("admin", 403);
  await purgeUser(env, t.uid);
  return {ok: true};
};

H.uedit = async ({env, q, user}) => {
  needAdmin(user);
  const t = await loadUser(env, str(q.id, 40));
  if (!t) throw new E("notfound", 404);
  const nn = str(q.displayName, 30);
  if (!nn) throw new E("name");
  const sets = ["display=?"], vals = [nn];
  if (!t.google) {
    const nu = q.username === undefined ? t.username : str(q.username, 40).toLowerCase();
    if (nu !== t.username && !USER_RE.test(nu)) throw new E("invalid");
    if (q.password && !strongEnough(q.password)) throw new E("weak");
    sets.push("username=?");
    vals.push(nu);
    if (q.password) {
      sets.push("pass=?", "sv=sv+1");
      vals.push(await hashPw(env, q.password));
    }
  }
  try {
    await env.DB.prepare("UPDATE users SET " + sets.join(", ") + " WHERE uid=?").bind(...vals, t.uid).run();
  } catch (e) {
    throw new E("taken", 409);
  }
  await nhLog(env, t.uid, [...(!t.google && vals[1] !== undefined && sets.includes("username=?") && vals[sets.indexOf("username=?")] !== t.username ? [["u", t.username, vals[sets.indexOf("username=?")]]] : []), ...(nn !== t.displayName ? [["n", t.displayName, nn]] : [])], "admin");
  return {ok: true};
};

const pct = (a, b) => b > 0 ? Math.min(100, Math.round(a / b * 1000) / 10) : 0;

const bizQ = (env, mr) => {
  const k1 = "B:" + mr[0].ym, k2 = "B:" + mr[1].ym;
  return [
    env.DB.prepare("SELECT ym, k, n FROM ev WHERE ym IN ('B', ?, ?)").bind(k1, k2),
    env.DB.prepare("SELECT ym, COUNT(*) AS n FROM bb WHERE ym IN ('B', ?, ?) GROUP BY ym").bind(k1, k2)
  ];
};
function bizOf(rows, bbs, mr) {
  const g = ym => {
    const o = {};
    for (const r of rows) if (r.ym === ym) o[r.k] = r.n;
    const b = bbs.find(x => x.ym === ym);
    return {txReq: o.txq || 0, txOk: o.txo || 0, txBad: o.txf || 0, buyers: b ? b.n : 0, buys: o.pkb || 0, accounts: o.acc || 0, tkUses: o.tku || 0, tkSpent: o.tks || 0, tkGiven: o.tkg || 0, topup: o.txs || 0};
  };
  return {...g("B"), months: mr.map(m => ({ym: m.ym, ...g("B:" + m.ym)}))};
}

H.bizlive = async ({env, user}) => {
  needAdmin(user);
  const mr = [monthRange(Date.now(), 0), monthRange(Date.now(), 1)];
  const rs = await env.DB.batch([...bizQ(env, mr), env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE last_seen>?").bind(Date.now() - 330000)]);
  const on = rs[2] && rs[2].results && rs[2].results[0] ? rs[2].results[0].n : 0;
  return {now: Date.now(), biz: {...bizOf(rs[0].results, rs[1].results, mr), online: on}};
};

H.stats = async ({env, user}) => {
  needAdmin(user);
  const now = Date.now();
  const mr = [monthRange(now, 0), monthRange(now, 1)];
  const cmds = [
    env.DB.prepare("SELECT COUNT(*) AS n FROM dv"),
    env.DB.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(likes), 0) AS l, COALESCE(SUM(views), 0) AS v, COALESCE(SUM(hidden), 0) AS h FROM posts"),
    env.DB.prepare("SELECT COUNT(DISTINCT did) AS n FROM ck"),
    env.DB.prepare("SELECT COUNT(DISTINCT did) AS n FROM pv"),
    env.DB.prepare("SELECT COUNT(*) AS n FROM ck"),
    env.DB.prepare("SELECT COUNT(*) AS n FROM pv")
  ];
  for (const m of mr) {
    cmds.push(
      env.DB.prepare("SELECT COUNT(*) AS n FROM dm WHERE ym=?").bind(m.ym),
      env.DB.prepare("SELECT COUNT(*) AS n FROM dv WHERE t>=? AND t<?").bind(m.a, m.b),
      env.DB.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM ev WHERE ym=? AND k='v'").bind(m.ym),
      env.DB.prepare("SELECT COUNT(*) AS n FROM likes WHERE t>=? AND t<?").bind(m.a, m.b),
      env.DB.prepare("SELECT COUNT(*) AS n FROM posts WHERE created>=? AND created<?").bind(m.a, m.b),
      env.DB.prepare("SELECT COUNT(*) AS n, COUNT(DISTINCT did) AS d FROM ck WHERE t>=? AND t<?").bind(m.a, m.b)
    );
  }
  const xb = cmds.length;
  cmds.push(...bizQ(env, mr));
  cmds.push(env.DB.prepare("SELECT p.id AS id, p.title AS title, p.views AS views, p.likes AS likes, p.hidden AS hidden, p.created AS created, (SELECT COUNT(*) FROM pv WHERE post_id=p.id) AS viewers, (SELECT COUNT(DISTINCT did) FROM ck WHERE post_id=p.id) AS clickers, (SELECT COUNT(*) FROM ck WHERE post_id=p.id) AS clicks FROM posts p ORDER BY p.created DESC LIMIT 200"));
  const rs = await env.DB.batch(cmds);
  const one = i => rs[i].results[0];
  const onr = await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE last_seen>?").bind(Date.now() - 330000).first();
  const biz = {...bizOf(rs[xb].results, rs[xb + 1].results, mr), online: onr ? onr.n : 0};
  const devices = one(0).n, P = one(1);
  const months = mr.map((m, k) => {
    const o = 6 + k * 6, ck = one(o + 5);
    const visitors = one(o).n;
    return {
      ym: m.ym,
      visitors,
      newDevices: one(o + 1).n,
      views: one(o + 2).n,
      likes: one(o + 3).n,
      posts: one(o + 4).n,
      clicks: ck.n,
      clickDevices: ck.d,
      ctr: pct(ck.d, visitors)
    };
  });
  return {
    now,
    biz,
    totals: {
      devices,
      posts: P.n,
      hidden: P.h,
      likes: P.l,
      views: one(5).n,
      likeRate: pct(P.l, Math.max(1, devices)),
      clicks: one(4).n,
      clickDevices: one(2).n,
      viewerDevices: one(3).n,
      ctr: pct(one(2).n, one(3).n)
    },
    months,
    posts: rs[rs.length - 1].results.map(r => ({
      id: r.id, title: r.title, views: r.viewers, likes: r.likes, hidden: r.hidden === 1, created: r.created,
      viewers: r.viewers, clickers: r.clickers, clicks: r.clicks, ctr: pct(r.clickers, r.viewers)
    }))
  };
};

const AMT_MIN = 10000, AMT_MAX = 50000000;
const CARD_AMTS = [10000, 20000, 30000, 50000, 100000, 200000, 300000, 500000, 1000000];
const CARD_NET = {10000: 8500, 20000: 17000, 30000: 26000, 50000: 45000, 100000: 93000, 200000: 190000, 300000: 285000, 500000: 475000, 1000000: 950000};
const CARD_SQL = "CASE WHEN method='card' THEN CASE amount " + Object.keys(CARD_NET).map(k => "WHEN " + k + " THEN " + CARD_NET[k]).join(" ") + " ELSE amount END ELSE amount END";
const PK_DUR = ["once", "3d", "7d", "1m", "3m", "7m", "1y"];
const PK_PERKS = ["direct", "noads", "nodelay", "noblock"];
const rid = n => hex(crypto.getRandomValues(new Uint8Array(n)));
function txCode() {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (const x of crypto.getRandomValues(new Uint8Array(8))) s += A[x % A.length];
  return "NT" + s;
}
function addDur(t, k) {
  const d = new Date(t);
  if (k === "3d") d.setUTCDate(d.getUTCDate() + 3);
  else if (k === "7d") d.setUTCDate(d.getUTCDate() + 7);
  else if (k === "1m") d.setUTCMonth(d.getUTCMonth() + 1);
  else if (k === "3m") d.setUTCMonth(d.getUTCMonth() + 3);
  else if (k === "7m") d.setUTCMonth(d.getUTCMonth() + 7);
  else d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d.getTime();
}
const needLogin = user => {
  if (!user) throw new E("login", 401);
};
const jarr = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
async function walRow(env, uid) {
  await env.DB.prepare("INSERT OR IGNORE INTO wallet(uid) VALUES(?)").bind(uid).run();
  return await env.DB.prepare("SELECT uid, bal, nseen FROM wallet WHERE uid=?").bind(uid).first();
}
async function premOf(env, uid) {
  return {perks: [], exp: 0};
}
const intIn = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

const fnetUrl = env => memo("fnu", 30000, async () => {
  try { const r = await env.DB.prepare("SELECT v FROM cfgs WHERE k='fnurl'").first(); return r ? r.v : ""; } catch (e) { return ""; }
});
const fnetUrl2 = env => memo("fnu2", 30000, async () => {
  try { const r = await env.DB.prepare("SELECT v FROM cfgs WHERE k='fnurl2'").first(); return r ? r.v : ""; } catch (e) { return ""; }
});
const fnetUrl3 = env => memo("fnu3", 30000, async () => {
  try { const r = await env.DB.prepare("SELECT v FROM cfgs WHERE k='fnurl3'").first(); return r ? r.v : ""; } catch (e) { return ""; }
});
const turnCreds = env => memo("tc", 1200000, async () => {
  if (!env.CF_TURN_ID || !env.CF_TURN_TOKEN) return [];
  try {
    const r = await fetch("https://rtc.live.cloudflare.com/v1/turn/keys/" + encodeURIComponent(env.CF_TURN_ID) + "/credentials/generate", {method: "POST", headers: {"Authorization": "Bearer " + env.CF_TURN_TOKEN, "Content-Type": "application/json"}, body: JSON.stringify({ttl: 7200})});
    if (!r.ok) { memC.delete("tc"); return []; }
    const j = await r.json();
    const x = j && j.iceServers, o = Array.isArray(x) ? x[0] : x;
    if (!o || !o.username || !o.credential) { memC.delete("tc"); return []; }
    return [{urls: (Array.isArray(o.urls) ? o.urls : [o.urls]).filter(u => typeof u === "string").slice(0, 12), username: String(o.username), credential: String(o.credential)}];
  } catch (e) { memC.delete("tc"); return []; }
});
async function fnetTicket(env, user, pm) {
  if (!(user && user.admin) && (await hidTabs(env)).includes("fp")) return null;
  const su = env.FNET_SECRET ? await fnetUrl(env) : "", su2 = env.FNET_SECRET ? await fnetUrl2(env) : "", su3 = env.FNET_SECRET ? await fnetUrl3(env) : "";
  if (!env.FNET_SECRET || !(su || env.FNET_URL || env.FNET_RD)) return null;
  let rd = null;
  try {
    const j = JSON.parse(env.FNET_RD || "");
    if (j && typeof j === "object") rd = {u: str(j.u, 200), id: str(j.id, 60), pw: str(j.pw, 100), srv: str(j.srv, 200), key: str(j.key, 200)};
  } catch (e) {}
  if (!user) return null;
  const now = Date.now();
  let pe = now + 12 * 3600000;
  if (!user.admin) {
    const c = await env.DB.prepare("SELECT exp FROM cps WHERE uid=? AND exp>?").bind(user.uid, now).first();
    if (!c) return null;
    pe = c.exp;
  }
  if (!(pe > now)) return null;
  const pl = b64u(new TextEncoder().encode(JSON.stringify({u: user.uid, te: now + 600000, pe})));
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.FNET_SECRET), {name: "HMAC", hash: "SHA-256"}, false, ["sign"]);
  return {t: pl + "." + b64u(new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(pl)))), url: su || (env.FNET_URL ? String(env.FNET_URL) : ""), url2: su2 && su2 !== su ? su2 : "", url3: su3 && su3 !== su && su3 !== su2 ? su3 : "", pe, rd};
}
H.fnetreg = async ({env, q, ip}) => {
  if (!env.FNET_SECRET) throw new E("off", 404);
  await limit(env, "fr:" + (await ipHash(env, ip)), 30, 3600);
  const url = str(q.url, 100), ts = Number(q.ts), sig = str(q.sig, 80), slot = q.slot === "b" ? "b" : q.slot === "c" ? "c" : "a";
  if (!/^https:\/\/[a-z0-9-]{3,60}(\.[a-z0-9-]{3,60})?\.(trycloudflare\.com|lhr\.life|ts\.net)$/.test(url) || !(Math.abs(Date.now() - ts) < 300000)) throw new E("invalid", 400);
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.FNET_SECRET), {name: "HMAC", hash: "SHA-256"}, false, ["sign"]);
  const ex = hex(new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode((slot === "a" ? "reg:" : "reg" + slot + ":") + ts + ":" + url))));
  if (!sameStr(ex, sig)) throw new E("forbidden", 403);
  await env.DB.prepare("INSERT INTO cfgs(k, v) VALUES(?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(slot === "a" ? "fnurl" : slot === "b" ? "fnurl2" : "fnurl3", url).run();
  memC.delete(slot === "a" ? "fnu" : slot === "b" ? "fnu2" : "fnu3");
  return {ok: true};
};
H.fnetice = async ({env, q, ip}) => {
  if (!env.FNET_SECRET) throw new E("off", 404);
  await limit(env, "fi:" + (await ipHash(env, ip)), 60, 3600);
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.FNET_SECRET), {name: "HMAC", hash: "SHA-256"}, false, ["sign"]);
  const mac = async m => new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(m)));
  if (typeof q.t === "string" && q.t.length < 600) {
    const p = q.t.split(".");
    if (p.length !== 2 || !sameStr(b64u(await mac(p[0])), p[1])) throw new E("forbidden", 403);
    let d; try { d = JSON.parse(td.decode(unb64u(p[0]))); } catch (e) { throw new E("forbidden", 403); }
    if (!d || !(d.te > Date.now())) throw new E("forbidden", 403);
  } else {
    const ts = Number(q.ts), sig = str(q.sig, 80);
    if (!(Math.abs(Date.now() - ts) < 300000) || !sameStr(hex(await mac("ice:" + ts)), sig)) throw new E("forbidden", 403);
  }
  return {ice: await turnCreds(env)};
};
H.wme = async ({env, user, wait}) => {
  needLogin(user);
  if (wait) wait(gvFinish(env));
  await walRow(env, user.uid); await tkRow(env, user.uid);
  const w = await env.DB.prepare("SELECT CAST(bal AS TEXT) AS bal, nseen FROM wallet WHERE uid=?").bind(user.uid).first(), t = await env.DB.prepare("SELECT CAST(bal AS TEXT) AS bal, fu FROM tokens WHERE uid=?").bind(user.uid).first(), pm = await premOf(env, user.uid);
  const un = await env.DB.prepare("SELECT COUNT(*) AS n FROM nt n WHERE n.created>? AND n.uid IN (?, '*', ?) AND NOT EXISTS(SELECT 1 FROM ntd d WHERE d.uid=? AND d.nid=n.id)").bind(w.nseen, user.uid, user.admin ? "ADMIN" : user.uid, user.uid).first();
  let pend = 0, gvn = 0;
  if (user.admin) pend = (await env.DB.prepare("SELECT COUNT(*) AS n FROM wtx WHERE kind IN ('topup','wd') AND status='pending'").first()).n;
  else gvn = (await env.DB.prepare("SELECT COUNT(*) AS n FROM gv g WHERE g.status='open' AND g.t1>? AND NOT EXISTS(SELECT 1 FROM gv_p p WHERE p.gid=g.id AND p.uid=?)").bind(Date.now(), user.uid).first()).n;
  return {vnd: nv(w.bal), tok: nv(t.bal), fu: t.fu || 0, prem: pm, fnet: await fnetTicket(env, user, pm), coin: (await env.DB.prepare("SELECT bal FROM coinw WHERE uid=?").bind(user.uid).first() || {bal: 0}).bal, fpon: !!env.FNET_SECRET, tkp: user.admin ? true : await hasTkp(env, user.uid), unread: un.n, pend, gvn};
};

H.wcfg = async ({env, user}) => {
  needLogin(user);
  const r = await env.DB.prepare("SELECT k, v FROM cfgs WHERE k IN ('bkdesc','bkimg')").all();
  const m = {};
  for (const x of r.results || []) m[x.k] = x.v;
  return {desc: m.bkdesc || "", img: m.bkimg || ""};
};

H.wcfgsave = async ({env, q, user}) => {
  needAdmin(user);
  const sql = "INSERT INTO cfgs(k, v) VALUES(?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v";
  const st = [];
  if (q.desc !== undefined) {
    if (typeof q.desc !== "string") throw new E("invalid");
    st.push(env.DB.prepare(sql).bind("bkdesc", q.desc.trim().slice(0, 3000)));
  }
  if (q.img !== undefined) {
    if (typeof q.img !== "string") throw new E("invalid");
    if (q.img === "") st.push(env.DB.prepare("DELETE FROM cfgs WHERE k='bkimg'"));
    else {
      if (!IMG_RE.test(q.img) || q.img.length > 700000) throw new E("invalid");
      st.push(env.DB.prepare(sql).bind("bkimg", q.img));
    }
  }
  if (!st.length) throw new E("invalid");
  await env.DB.batch(st);
  return {ok: true};
};

H.wreq = async ({env, q, user}) => {
  needLogin(user);
  const method = q.method === "bank" || q.method === "card" ? q.method : "";
  const amount = q.amount;
  if (!method || !intIn(amount, AMT_MIN, AMT_MAX)) throw new E("invalid");
  let detail = {};
  await limit(env, "wrq:" + user.uid, 8, 3600);
  if (method === "card") {
    const serial = str(q.serial, 30), pin = str(q.pin, 30);
    if (q.telco !== "viettel" || !/^\d{11,15}$/.test(serial) || !/^\d{12,15}$/.test(pin) || !CARD_AMTS.includes(amount)) throw new E("invalid");
    detail = {telco: "viettel", serial, pin};
    const dup = await env.DB.prepare("SELECT id FROM wtx WHERE kind='topup' AND method='card' AND status='pending' AND detail LIKE ?").bind('%"pin":"' + pin + '"%').first();
    if (dup) throw new E("duplicate", 409);
  }
  const pc = await env.DB.prepare("SELECT COUNT(*) AS n FROM wtx WHERE uid=? AND kind='topup' AND status='pending'").bind(user.uid).first();
  if (pc.n >= 5) throw new E("pending", 429);
  let note = "";
  if (method === "bank") {
    note = str(q.note, 20).toUpperCase();
    const nr = note ? await env.DB.prepare("SELECT used FROM wn WHERE code=? AND uid=?").bind(note, user.uid).first() : null;
    if (!nr || nr.used) throw new E("invalid");
    detail = {note};
  }
  const now = Date.now(), code = txCode();
  const res = await env.DB.batch([
    env.DB.prepare("INSERT INTO wtx(id, uid, kind, method, amount, status, detail, created) SELECT ?, ?, 'topup', ?, ?, 'pending', ?, ? WHERE ?='' OR EXISTS(SELECT 1 FROM wn WHERE code=? AND uid=? AND used=0)").bind(code, user.uid, method, amount, JSON.stringify(detail), now, note, note, user.uid),
    env.DB.prepare("UPDATE wn SET used=1 WHERE code=? AND uid=? AND used=0").bind(note, user.uid),
    env.DB.prepare("INSERT INTO nt(uid, text, created) VALUES('ADMIN', ?, ?)").bind((user.displayName || "Thành viên") + " gửi yêu cầu nạp " + amount.toLocaleString("en-US").replace(/,/g, ".") + " VND bằng " + (method === "bank" ? "Ngân hàng" : "Thẻ cào Viettel") + ", mã " + code + (note ? ", ghi chú " + note : ""), now)
  ]);
  if (!res[0].meta.changes) throw new E("duplicate", 409);
  await cntQ(env, "txq", 1);
  return {ok: true, code, created: now, note};
};

H.wnote = async ({env, user}) => {
  needLogin(user);
  await limit(env, "wnt:" + user.uid, 30, 3600);
  const now = Date.now();
  const ex = await env.DB.prepare("SELECT code FROM wn WHERE uid=? AND used=0 AND t>? ORDER BY t DESC LIMIT 1").bind(user.uid, now - 86400000).first();
  if (ex) return {code: ex.code};
  await env.DB.prepare("DELETE FROM wn WHERE used=0 AND t<?").bind(now - 7 * 86400000).run();
  for (let i = 0; i < 6; i++) {
    const code = "F0" + txCode().slice(2);
    const hit = await env.DB.prepare("SELECT 1 AS x FROM wtx WHERE id=?").bind(code).first();
    if (hit) continue;
    const r = await env.DB.prepare("INSERT OR IGNORE INTO wn(code, uid, t, used) VALUES(?, ?, ?, 0)").bind(code, user.uid, now).run();
    if (r.meta.changes) return {code};
  }
  throw new E("busy", 503);
};

H.wlist = async ({env, user}) => {
  needLogin(user);
  const r = await env.DB.prepare("SELECT id, kind, method, amount, status, detail, created, done FROM wtx WHERE uid=? ORDER BY created DESC LIMIT 60").bind(user.uid).all();
  return {items: r.results.map(x => {
    let d = {};
    try { d = JSON.parse(x.detail) || {}; } catch (e) { d = {}; }
    return {id: x.id, kind: x.kind, method: x.method, amount: x.amount, status: x.status, created: x.created, done: x.done, title: d.title || "", sum: d.sum || "", card: d.pin ? "Viettel ••••" + String(d.pin).slice(-4) : "", note: d.note || ""};
  })};
};

H.pklist = async ({env}) => {
  const r = await env.DB.prepare("SELECT id, title, descr, price, dur, perks, tok, (img<>'') AS hi FROM packs ORDER BY ord ASC, created ASC").all();
  return {packs: r.results.map(x => ({id: x.id, title: x.title, descr: x.descr, price: x.price, dur: x.dur, perks: jarr(x.perks), tok: x.tok, img: x.hi === 1}))};
};

const CT_ST = ["pending", "proc", "done", "cancel"];
const CT_ICON = /^(https:\/\/[^\s"'<>\\]{4,300}|[^\s<>"'\\]{1,8})$/u;
const ctIcon = v => {
  const t = str(v, 300);
  if (!t) return "";
  if (!CT_ICON.test(t)) throw new E("invalid");
  return t;
};
const ctMoney = n => n.toLocaleString("en-US").replace(/,/g, ".");

H.ctgames = async ({env, user}) => {
  await tabGate(env, user, "ct");
  const r = await env.DB.prepare("SELECT g.id AS id, g.name AS name, g.descr AS descr, g.icon AS icon, g.slug AS slug, g.banner AS banner, (SELECT COUNT(*) FROM ctp WHERE gid=g.id) AS n FROM ctg g ORDER BY g.ord ASC, g.created ASC").all();
  return {games: r.results};
};

H.ctpacks = async ({env, q, user}) => {
  await tabGate(env, user, "ct");
  const key = str(q.gid, 40);
  if (!/^[a-z0-9-]{1,40}$/.test(key)) throw new E("notfound", 404);
  const g = await env.DB.prepare("SELECT id, name, descr, icon, slug, banner, notice FROM ctg WHERE id=? OR slug=? ORDER BY (id=?) DESC LIMIT 1").bind(key, key, key).first();
  if (!g) throw new E("notfound", 404);
  const r = await env.DB.prepare("SELECT id, name, price, req, icon, tag, cat FROM ctp WHERE gid=? ORDER BY ord ASC, created ASC").bind(g.id).all();
  return {game: g, packs: r.results};
};

const ctSlug = s => {
  let t = String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "");
  if (t.length > 8 && t.startsWith("caythue")) t = t.slice(7);
  return t.slice(0, 40);
};
async function ctSlugFree(env, base, self) {
  let b = base || "dichvu", n = 1, t = b;
  for (;;) {
    const r = await env.DB.prepare("SELECT id FROM ctg WHERE slug=? AND id<>?").bind(t, self || "").first();
    if (!r) return t;
    n++;
    t = b.slice(0, 36) + n;
  }
}
const ctBanner = v => {
  const t = str(v, 400);
  if (t && !/^https:\/\/[^\s"'<>\\]{4,390}$/.test(t)) throw new E("invalid");
  return t;
};

H.ctgsave = async ({env, q, user}) => {
  needAdmin(user);
  const name = str(q.name, 60), descr = str(q.descr, 200), icon = ctIcon(q.icon), banner = ctBanner(q.banner);
  let slug = str(q.slug, 40).toLowerCase();
  if (slug && !/^[a-z0-9-]{1,40}$/.test(slug)) throw new E("invalid");
  if (!name) throw new E("invalid");
  if (q.id) {
    const id = str(q.id, 40);
    if (!PID.test(id)) throw new E("notfound", 404);
    slug = await ctSlugFree(env, slug || ctSlug(name), id);
    const r = await env.DB.prepare("UPDATE ctg SET name=?, descr=?, icon=?, slug=?, banner=? WHERE id=?").bind(name, descr, icon, slug, banner, id).run();
    if (!r.meta.changes) throw new E("notfound", 404);
    return {ok: true, id, slug};
  }
  const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM ctg").first();
  if (c.n >= 40) throw new E("limit", 400);
  const id = rid(6);
  slug = await ctSlugFree(env, slug || ctSlug(name), "");
  await env.DB.prepare("INSERT INTO ctg(id, name, descr, icon, slug, banner, ord, created) VALUES(?, ?, ?, ?, ?, ?, (SELECT COALESCE(MAX(ord), 0) + 1 FROM ctg), ?)").bind(id, name, descr, icon, slug, banner, Date.now()).run();
  return {ok: true, id, slug};
};

H.ctnote = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  const t = typeof q.notice === "string" ? q.notice.replace(/\r/g, "").trim() : "";
  if (t.length > 3000) throw new E("invalid");
  const r = await env.DB.prepare("UPDATE ctg SET notice=? WHERE id=?").bind(t, id).run();
  if (!r.meta.changes) throw new E("notfound", 404);
  return {ok: true};
};

H.ctgdel = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  const open = await env.DB.prepare("SELECT COUNT(*) AS n FROM cto WHERE gid=? AND status IN ('pending','proc')").bind(id).first();
  if (open.n) throw new E("busy", 409);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM ctp WHERE gid=?").bind(id),
    env.DB.prepare("DELETE FROM ctg WHERE id=?").bind(id)
  ]);
  return {ok: true};
};

H.ctgorder = async ({env, q, user}) => {
  needAdmin(user);
  if (!Array.isArray(q.ids) || q.ids.length < 1 || q.ids.length > 40) throw new E("invalid");
  const ids = q.ids.map(x => str(x, 40));
  if (ids.some(x => !PID.test(x)) || new Set(ids).size !== ids.length) throw new E("invalid");
  await env.DB.batch(ids.map((id, i) => env.DB.prepare("UPDATE ctg SET ord=? WHERE id=?").bind(i + 1, id)));
  return {ok: true};
};

H.ctpsave = async ({env, q, user}) => {
  needAdmin(user);
  const name = str(q.name, 80), req = str(q.req, 200), tag = str(q.tag, 12), cat = str(q.cat, 40), icon = ctIcon(q.icon);
  if (!name || !intIn(q.price, 0, AMT_MAX)) throw new E("invalid");
  if (q.id) {
    const id = str(q.id, 40);
    if (!PID.test(id)) throw new E("notfound", 404);
    const r = await env.DB.prepare("UPDATE ctp SET name=?, price=?, req=?, icon=?, tag=?, cat=? WHERE id=?").bind(name, q.price, req, icon, tag, cat, id).run();
    if (!r.meta.changes) throw new E("notfound", 404);
    return {ok: true, id};
  }
  const gid = str(q.gid, 40);
  if (!PID.test(gid)) throw new E("notfound", 404);
  const g = await env.DB.prepare("SELECT id FROM ctg WHERE id=?").bind(gid).first();
  if (!g) throw new E("notfound", 404);
  const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM ctp WHERE gid=?").bind(gid).first();
  if (c.n >= 300) throw new E("limit", 400);
  const id = rid(6);
  await env.DB.prepare("INSERT INTO ctp(id, gid, name, price, req, icon, tag, cat, ord, created) VALUES(?, ?, ?, ?, ?, ?, ?, ?, (SELECT COALESCE(MAX(ord), 0) + 1 FROM ctp WHERE gid=?), ?)").bind(id, gid, name, q.price, req, icon, tag, cat, gid, Date.now()).run();
  return {ok: true, id};
};

H.ctpdel = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  await env.DB.prepare("DELETE FROM ctp WHERE id=?").bind(id).run();
  return {ok: true};
};

H.ctporder = async ({env, q, user}) => {
  needAdmin(user);
  if (!Array.isArray(q.ids) || q.ids.length < 1 || q.ids.length > 300) throw new E("invalid");
  const ids = q.ids.map(x => str(x, 40));
  if (ids.some(x => !PID.test(x)) || new Set(ids).size !== ids.length) throw new E("invalid");
  await env.DB.batch(ids.map((id, i) => env.DB.prepare("UPDATE ctp SET ord=? WHERE id=?").bind(i + 1, id)));
  return {ok: true};
};

H.ctbuy = async ({env, q, user}) => {
  needLogin(user);
  await tabGate(env, user, "ct");
  const list = Array.isArray(q.pids) ? q.pids : [q.pid];
  const ids = [...new Set(list.map(x => str(x, 40)))];
  if (!ids.length || ids.length > 10 || ids.some(x => !PID.test(x))) throw new E("invalid");
  const acc = str(q.acc, 100), pw = typeof q.pw === "string" ? q.pw.slice(0, 100) : "";
  const ck = typeof q.ck === "string" ? q.ck.trim().slice(0, 4000) : "";
  const note = str(q.note, 500);
  if (!acc || !pw || !ck) throw new E("invalid");
  await limit(env, "ctb:" + user.uid, 20, 3600);
  const ph = ids.map(() => "?").join(",");
  const ps = (await env.DB.prepare("SELECT p.id AS id, p.gid AS gid, p.name AS name, p.price AS price, g.name AS gname FROM ctp p JOIN ctg g ON g.id=p.gid WHERE p.id IN (" + ph + ")").bind(...ids).all()).results;
  if (ps.length !== ids.length) throw new E("notfound", 404);
  ps.sort((x, y) => ids.indexOf(x.id) - ids.indexOf(y.id));
  const open = await env.DB.prepare("SELECT COUNT(*) AS n FROM cto WHERE uid=? AND status IN ('pending','proc')").bind(user.uid).first();
  if (open.n + ps.length > 20 && !user.admin) throw new E("limit", 429);
  await walRow(env, user.uid);
  const total = user.admin ? 0 : ps.reduce((a, p) => a + p.price, 0);
  const now = Date.now(), nonce = rid(8), base = txCode();
  const proof = "EXISTS(SELECT 1 FROM wallet WHERE uid=? AND nonce=?)";
  const codes = ps.map((p, i) => base + (i ? String(i) : ""));
  const title = ps.length === 1 ? ps[0].gname + " - " + ps[0].name : ps[0].gname + " - " + ps.length + " gói";
  const st = [env.DB.prepare("UPDATE wallet SET bal=bal-?, nonce=? WHERE uid=? AND bal>=?").bind(total, nonce, user.uid, total)];
  ps.forEach((p, i) => {
    st.push(env.DB.prepare("INSERT INTO cto(id, uid, gid, pid, gname, pname, price, acc, pw, ck, note, status, created) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ? WHERE " + proof).bind(codes[i], user.uid, p.gid, p.id, p.gname, p.name, user.admin ? 0 : p.price, acc, pw, ck, note, now, user.uid, nonce));
  });
  st.push(env.DB.prepare("INSERT INTO wtx(id, uid, kind, method, amount, status, detail, created, done) SELECT ?, ?, 'buy', 'wallet', ?, 'done', ?, ?, ? WHERE " + proof).bind("W" + base, user.uid, total, JSON.stringify({title, sum: "Cày thuê: " + ps.map(p => p.name).join(", ").slice(0, 200)}), now, now, user.uid, nonce));
  st.push(env.DB.prepare("INSERT INTO nt(uid, text, created) SELECT 'ADMIN', ?, ? WHERE " + proof).bind((user.displayName || "Thành viên") + " đã tạo " + ps.length + " đơn cày thuê (" + title + ", " + ctMoney(total) + " VND), mã " + codes.join(", "), now, user.uid, nonce));
  const rs = await env.DB.batch(st);
  if (!rs[0].meta.changes) throw new E("notenough", 402);
  const w = await env.DB.prepare("SELECT bal FROM wallet WHERE uid=?").bind(user.uid).first();
  return {ok: true, code: codes[0], codes, vnd: w.bal, total};
};

H.ctmy = async ({env, user}) => {
  needLogin(user);
  const r = await env.DB.prepare("SELECT id, gname, pname, price, acc, note, status, reply, created, done FROM cto WHERE uid=? ORDER BY created DESC LIMIT 60").bind(user.uid).all();
  return {items: r.results};
};

H.ctadm = async ({env, q, user}) => {
  needAdmin(user);
  const f = CT_ST.includes(q && q.f) ? q.f : "";
  const sql = "SELECT o.id AS id, o.uid AS uid, o.gname AS gname, o.pname AS pname, o.price AS price, o.acc AS acc, o.pw AS pw, o.ck AS ck, o.note AS note, o.status AS status, o.reply AS reply, o.created AS created, o.done AS done, u.username AS username, u.display AS display FROM cto o LEFT JOIN users u ON u.uid=o.uid" + (f ? " WHERE o.status=?" : "") + " ORDER BY o.created DESC LIMIT 200";
  const r = await (f ? env.DB.prepare(sql).bind(f) : env.DB.prepare(sql)).all();
  const c = await env.DB.prepare("SELECT status, COUNT(*) AS n FROM cto GROUP BY status").all();
  const cnt = {};
  c.results.forEach(x => { cnt[x.status] = x.n; });
  return {items: r.results, cnt};
};

H.ctset = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 40);
  const status = str(q.status, 10);
  const reply = str(q.reply, 300);
  if (!/^[A-Za-z0-9]{4,40}$/.test(id) || !["proc", "done", "cancel"].includes(status)) throw new E("invalid");
  const o = await env.DB.prepare("SELECT id, uid, price, status, gname, pname FROM cto WHERE id=?").bind(id).first();
  if (!o) throw new E("notfound", 404);
  if (o.status === "done" || o.status === "cancel") throw new E("closed", 409);
  const now = Date.now(), nonce = rid(8);
  const fin = status !== "proc";
  const own = "EXISTS(SELECT 1 FROM cto WHERE id=? AND proc=?)";
  const st = [
    env.DB.prepare("UPDATE cto SET status=?, reply=?, proc=?, done=?, pw=CASE WHEN ? THEN '' ELSE pw END, ck=CASE WHEN ? THEN '' ELSE ck END WHERE id=? AND status IN ('pending','proc')").bind(status, reply, nonce, fin ? now : 0, fin ? 1 : 0, fin ? 1 : 0, id),
    env.DB.prepare("UPDATE wallet SET bal=bal+? WHERE uid=? AND ?='cancel' AND ?>0 AND " + own).bind(o.price, o.uid, status, o.price, id, nonce),
    env.DB.prepare("INSERT INTO wtx(id, uid, kind, method, amount, status, detail, created, done) SELECT ?, ?, 'adj', 'admin', ?, 'done', ?, ?, ? WHERE ?='cancel' AND ?>0 AND " + own).bind("R" + id, o.uid, o.price, JSON.stringify({title: "Hoàn tiền đơn " + id, sum: o.gname + " - " + o.pname}), now, now, status, o.price, id, nonce),
    env.DB.prepare("INSERT INTO nt(uid, text, created) SELECT ?, ?, ? WHERE " + own).bind(o.uid, "Đơn cày thuê " + id + " (" + o.gname + " - " + o.pname + ") " + (status === "proc" ? "đang được xử lý" : status === "done" ? "đã hoàn thành" : "đã bị huỷ, " + ctMoney(o.price) + " VND được hoàn lại") + (reply ? ": " + reply : ""), now, id, nonce)
  ];
  const rs = await env.DB.batch(st);
  if (!rs[0].meta.changes) throw new E("closed", 409);
  if (fin) await env.DB.batch([
    env.DB.prepare("DELETE FROM ctm WHERE uid=? AND NOT EXISTS(SELECT 1 FROM cto WHERE uid=? AND status IN ('pending','proc'))").bind(o.uid, o.uid),
    env.DB.prepare("DELETE FROM ctm WHERE uid=? AND ref=?").bind(o.uid, id),
    env.DB.prepare("UPDATE ctc SET ver=ver+1, ru=0, ra=0 WHERE uid=?").bind(o.uid)
  ]);
  return {ok: true};
};

H.ctodel = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 40);
  if (!/^[A-Za-z0-9]{4,40}$/.test(id)) throw new E("invalid");
  await env.DB.prepare("DELETE FROM cto WHERE id=? AND status IN ('done','cancel')").bind(id).run();
  return {ok: true};
};

const CT_EMO = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
const CT_UID = /^[A-Za-z0-9_.:-]{1,64}$/;
const ctWho = (user, q) => {
  if (!user.admin) return {uid: user.uid, side: "u"};
  const uid = str(q.uid, 64);
  if (!CT_UID.test(uid)) throw new E("invalid");
  return {uid, side: "a"};
};
const ctMid = v => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 9007199254740991) throw new E("invalid");
  return n;
};
const ctBump = (env, uid) => env.DB.prepare("INSERT INTO ctc(uid, ver) VALUES(?, 1) ON CONFLICT(uid) DO UPDATE SET ver=ver+1").bind(uid);


const vapidKeys = async env => {
  let row = await env.DB.prepare("SELECT v FROM cfgs WHERE k='vapid'").first();
  if (!row) {
    const kp = /** @type {any} */ (await crypto.subtle.generateKey({name: "ECDSA", namedCurve: "P-256"}, true, ["sign", "verify"]));
    const jwk = await crypto.subtle.exportKey("jwk", kp.privateKey);
    const pub = new Uint8Array(/** @type {any} */ (await crypto.subtle.exportKey("raw", kp.publicKey)));
    await env.DB.prepare("INSERT OR IGNORE INTO cfgs(k, v) VALUES('vapid', ?)").bind(JSON.stringify({jwk, pub: b64u(pub)})).run();
    row = await env.DB.prepare("SELECT v FROM cfgs WHERE k='vapid'").first();
  }
  const o = JSON.parse(/** @type {any} */ (row).v);
  const key = await crypto.subtle.importKey("jwk", o.jwk, {name: "ECDSA", namedCurve: "P-256"}, false, ["sign"]);
  return {key, pub: o.pub};
};
const pushOne = async (env, vk, endpoint) => {
  try {
    const aud = new URL(endpoint).origin;
    const enc = o => b64u(te.encode(JSON.stringify(o)));
    const head = enc({typ: "JWT", alg: "ES256"}) + "." + enc({aud, exp: Math.floor(Date.now() / 1000) + 43200, sub: "mailto:admin@f0ndstore.vercel.app"});
    const sig = new Uint8Array(await crypto.subtle.sign({name: "ECDSA", hash: "SHA-256"}, vk.key, te.encode(head)));
    const r = await fetch(endpoint, {method: "POST", headers: {Authorization: "vapid t=" + head + "." + b64u(sig) + ", k=" + vk.pub, TTL: "86400", Urgency: "high", "Content-Length": "0"}});
    if (r.status === 404 || r.status === 410) await env.DB.prepare("DELETE FROM pushs WHERE endpoint=?").bind(endpoint).run();
  } catch (e) {}
};
const pushTo = async (env, side, uid) => {
  try {
    const rs = side === "u"
      ? await env.DB.prepare("SELECT endpoint FROM pushs WHERE adm=1 LIMIT 40").all()
      : await env.DB.prepare("SELECT endpoint FROM pushs WHERE uid=? AND adm=0 LIMIT 10").bind(uid).all();
    const list = (rs.results || []).map(/** @type {any} */ (r) => r.endpoint);
    if (!list.length) return;
    const vk = await vapidKeys(env);
    await Promise.all(list.map(e => pushOne(env, vk, e)));
  } catch (e) {}
};
H.ctpush = async ({env, q, user}) => {
  needLogin(user);
  const vk = await vapidKeys(env);
  if (q.sub === undefined) return {ok: true, key: vk.pub};
  const ep = typeof q.sub === "string" ? q.sub.trim() : "";
  if (!/^https:\/\/[^\s]{10,1000}$/.test(ep)) throw new E("invalid");
  if (q.on === false) { await env.DB.prepare("DELETE FROM pushs WHERE endpoint=? AND uid=?").bind(ep, user.uid).run(); return {ok: true}; }
  await env.DB.prepare("INSERT INTO pushs(endpoint, uid, adm, created) VALUES(?, ?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET uid=excluded.uid, adm=excluded.adm").bind(ep, user.uid, user.admin ? 1 : 0, Date.now()).run();
  return {ok: true};
};
H.ctcsend = async ({env, q, user, wait}) => {
  needLogin(user);
  await tabGate(env, user, "chat");
  const {uid, side} = ctWho(user, q);
  const body = typeof q.body === "string" ? q.body.replace(/\r/g, "").trim() : "";
  if (body.length > 20000) throw new E("invalid");
  let ref = "", reft = "";
  if (q.ref) {
    const oid = str(q.ref, 40);
    if (!/^[A-Za-z0-9]{4,40}$/.test(oid)) throw new E("invalid");
    const o = await env.DB.prepare("SELECT id, gname, pname, price, status FROM cto WHERE id=? AND uid=?").bind(oid, uid).first();
    if (!o) throw new E("notfound", 404);
    ref = o.id;
    reft = JSON.stringify({t: o.gname + " - " + o.pname, p: o.price, s: o.status});
  }
  if (!body && !ref) throw new E("invalid");
  let rep = 0, rept = "";
  if (q.rep) {
    const m = await env.DB.prepare("SELECT id, body, reft FROM ctm WHERE id=? AND uid=?").bind(ctMid(q.rep), uid).first();
    if (m) { rep = m.id; rept = (m.body || "").slice(0, 120) || "Đơn hàng"; }
  }
  if (side === "u") await limit(env, "ctm:" + uid, 1, 5);
  else await limit(env, "ctma:" + user.uid, 40, 10);
  const now = Date.now();
  const rs = await env.DB.batch([
    env.DB.prepare("INSERT INTO ctm(uid, side, body, ref, reft, rep, rept, created) VALUES(?, ?, ?, ?, ?, ?, ?, ?)").bind(uid, side, body, ref, reft, rep, rept, now),
    env.DB.prepare("INSERT INTO ctc(uid, ver, last) VALUES(?, 1, ?) ON CONFLICT(uid) DO UPDATE SET ver=ver+1, last=?").bind(uid, now, now)
  ]);
  const col = side === "u" ? "nta" : "ntu";
  const r = await env.DB.prepare("UPDATE ctc SET " + col + "=? WHERE uid=? AND " + col + "<?").bind(now, uid, now - 600000).run();
  if (r.meta.changes) {
    await env.DB.prepare("INSERT INTO nt(uid, text, created) VALUES(?, ?, ?)").bind(side === "u" ? "ADMIN" : uid, side === "u" ? (user.displayName || "Thành viên") + " đã nhắn tin ở mục Dịch Vụ Blox Fruits" : "Admin đã trả lời bạn ở mục Dịch Vụ Blox Fruits", now).run();
  }
  if (wait) wait(pushTo(env, side, uid));
  return {ok: true, id: rs[0].meta.last_row_id};
};

H.ctcget = async ({env, q, user}) => {
  needLogin(user);
  await tabGate(env, user, "chat");
  const {uid, side} = ctWho(user, q);
  const c = await env.DB.prepare("SELECT ver, ru, ra FROM ctc WHERE uid=?").bind(uid).first();
  const ver = c ? c.ver : 0;
  if (c && Number(q.ver) === ver) return {same: true, ver};
  const rs = await env.DB.prepare("SELECT id, side, body, ref, reft, rep, rept, pin, edited, ru, ra, created FROM ctm WHERE uid=? ORDER BY id DESC LIMIT 150").bind(uid).all();
  const items = rs.results.reverse();
  if (items.length) {
    const max = items[items.length - 1].id;
    await env.DB.prepare("UPDATE ctc SET " + (side === "u" ? "ru" : "ra") + "=? WHERE uid=?").bind(max, uid).run();
  }
  let who = null;
  if (side === "a") who = await env.DB.prepare("SELECT display, username FROM users WHERE uid=?").bind(uid).first();
  return {items, ver, peer: c ? (side === "u" ? c.ra : c.ru) : 0, who};
};

H.ctcedit = async ({env, q, user}) => {
  needLogin(user);
  const {uid, side} = ctWho(user, q);
  const body = typeof q.body === "string" ? q.body.replace(/\r/g, "").trim() : "";
  if (!body || body.length > 20000) throw new E("invalid");
  const r = await env.DB.prepare("UPDATE ctm SET body=?, edited=1 WHERE id=? AND uid=? AND side=?").bind(body, ctMid(q.id), uid, side).run();
  if (!r.meta.changes) throw new E("notfound", 404);
  await ctBump(env, uid).run();
  return {ok: true};
};

H.ctcdel = async ({env, q, user}) => {
  needLogin(user);
  const {uid, side} = ctWho(user, q);
  const r = side === "a"
    ? await env.DB.prepare("DELETE FROM ctm WHERE id=? AND uid=?").bind(ctMid(q.id), uid).run()
    : await env.DB.prepare("DELETE FROM ctm WHERE id=? AND uid=? AND side='u'").bind(ctMid(q.id), uid).run();
  if (!r.meta.changes) throw new E("notfound", 404);
  await ctBump(env, uid).run();
  return {ok: true};
};

H.ctcpin = async ({env, q, user}) => {
  needLogin(user);
  const {uid} = ctWho(user, q);
  const r = await env.DB.prepare("UPDATE ctm SET pin=? WHERE id=? AND uid=?").bind(q.on ? 1 : 0, ctMid(q.id), uid).run();
  if (!r.meta.changes) throw new E("notfound", 404);
  await ctBump(env, uid).run();
  return {ok: true};
};

H.ctcreact = async ({env, q, user}) => {
  needLogin(user);
  const {uid, side} = ctWho(user, q);
  const e = typeof q.e === "string" ? q.e : "";
  if (e && !CT_EMO.includes(e)) throw new E("invalid");
  const r = await env.DB.prepare("UPDATE ctm SET " + (side === "u" ? "ru" : "ra") + "=? WHERE id=? AND uid=?").bind(e, ctMid(q.id), uid).run();
  if (!r.meta.changes) throw new E("notfound", 404);
  await ctBump(env, uid).run();
  return {ok: true};
};

H.ctcclear = async ({env, q, user}) => {
  needLogin(user);
  const {uid} = ctWho(user, q);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM ctm WHERE uid=?").bind(uid),
    env.DB.prepare("INSERT INTO ctc(uid, ver) VALUES(?, 1) ON CONFLICT(uid) DO UPDATE SET ver=ver+1, ru=0, ra=0").bind(uid)
  ]);
  return {ok: true};
};

H.ctcbox = async ({env, user}) => {
  needAdmin(user);
  const r = await env.DB.prepare("SELECT c.uid AS uid, c.last AS last, u.display AS display, u.username AS username, (SELECT body FROM ctm WHERE uid=c.uid ORDER BY id DESC LIMIT 1) AS lb, (SELECT ref FROM ctm WHERE uid=c.uid ORDER BY id DESC LIMIT 1) AS lr, (SELECT side FROM ctm WHERE uid=c.uid ORDER BY id DESC LIMIT 1) AS ls, (SELECT COUNT(*) FROM ctm WHERE uid=c.uid AND side='u' AND id>c.ra) AS un FROM ctc c LEFT JOIN users u ON u.uid=c.uid WHERE EXISTS(SELECT 1 FROM ctm WHERE uid=c.uid) ORDER BY c.last DESC LIMIT 100").all();
  return {items: r.results};
};

async function ctAdminInfo(env) {
  const em = adminEmails(env);
  if (!em.length) return {name: "Admin", avatar: ""};
  const r = await env.DB.prepare("SELECT display, avatar FROM users WHERE lower(email) IN (" + em.map(() => "?").join(",") + ") ORDER BY last_seen DESC LIMIT 1").bind(...em).first();
  return r ? {name: r.display || "Admin", avatar: r.avatar || ""} : {name: "Admin", avatar: ""};
}

H.ctcpeer = async ({env, q, user}) => {
  needLogin(user);
  if (!user.admin) return await ctAdminInfo(env);
  const {uid} = ctWho(user, q);
  const r = await env.DB.prepare("SELECT display, username, avatar FROM users WHERE uid=?").bind(uid).first();
  if (!r) throw new E("notfound", 404);
  return {name: r.display || "Khách", username: r.username || "", avatar: r.avatar || ""};
};

H.ctcun = async ({env, user}) => {
  needLogin(user);
  const r = user.admin
    ? await env.DB.prepare("SELECT COUNT(*) AS n FROM ctm m JOIN ctc c ON c.uid=m.uid WHERE m.side='u' AND m.id>c.ra").first()
    : await env.DB.prepare("SELECT COUNT(*) AS n FROM ctm m JOIN ctc c ON c.uid=m.uid WHERE m.uid=? AND m.side='a' AND m.id>c.ru").bind(user.uid).first();
  return {n: r.n};
};

H.pkimg = async ({env, q}) => {
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  const r = await env.DB.prepare("SELECT img FROM packs WHERE id=?").bind(id).first();
  return {data: r ? r.img : ""};
};

H.pksave = async ({env, q, user}) => {
  needAdmin(user);
  const title = str(q.title, 80), descr = str(q.descr, 1500);
  if (!title || !intIn(q.price, 1000, AMT_MAX) || !PK_DUR.includes(q.dur)) throw new E("invalid");
  const perks = Array.isArray(q.perks) && q.dur !== "once" ? PK_PERKS.filter(k => q.perks.includes(k)) : [];
  const ptok = q.tok === undefined ? 0 : q.tok;
  if (!intIn(ptok, 0, 1000000)) throw new E("invalid");
  let img = null;
  if (q.img !== undefined) {
    if (typeof q.img !== "string") throw new E("invalid");
    if (q.img !== "" && (!IMG_RE.test(q.img) || q.img.length > 700000)) throw new E("invalid");
    img = q.img;
  }
  if (q.id) {
    const id = str(q.id, 40);
    if (!PID.test(id)) throw new E("notfound", 404);
    const ex = await env.DB.prepare("SELECT id FROM packs WHERE id=?").bind(id).first();
    if (!ex) throw new E("notfound", 404);
    if (img === null) await env.DB.prepare("UPDATE packs SET title=?, descr=?, price=?, dur=?, perks=?, tok=? WHERE id=?").bind(title, descr, q.price, q.dur, JSON.stringify(perks), ptok, id).run();
    else await env.DB.prepare("UPDATE packs SET title=?, descr=?, price=?, dur=?, perks=?, tok=?, img=? WHERE id=?").bind(title, descr, q.price, q.dur, JSON.stringify(perks), ptok, img, id).run();
    return {ok: true, id};
  }
  const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM packs").first();
  if (c.n >= 30) throw new E("limit", 400);
  const id = rid(6);
  await env.DB.prepare("INSERT INTO packs(id, title, descr, price, dur, perks, tok, img, created, ord) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, (SELECT COALESCE(MAX(ord), 0) + 1 FROM packs))").bind(id, title, descr, q.price, q.dur, JSON.stringify(perks), ptok, img || "", Date.now()).run();
  return {ok: true, id};
};

H.pkorder = async ({env, q, user}) => {
  needAdmin(user);
  if (!Array.isArray(q.ids) || q.ids.length < 1 || q.ids.length > 30) throw new E("invalid");
  const ids = q.ids.map(x => str(x, 40));
  if (ids.some(x => !PID.test(x)) || new Set(ids).size !== ids.length) throw new E("invalid");
  await env.DB.batch(ids.map((id, i) => env.DB.prepare("UPDATE packs SET ord=? WHERE id=?").bind(i + 1, id)));
  return {ok: true};
};

H.pkdel = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  await env.DB.prepare("DELETE FROM packs WHERE id=?").bind(id).run();
  return {ok: true};
};

H.pkbuy = async ({env, q, user}) => {
  throw new E("off", 403);
  needLogin(user);
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  await limit(env, "pkb:" + user.uid, 12, 3600);
  const p = await env.DB.prepare("SELECT id, title, price, dur, perks, tok FROM packs WHERE id=?").bind(id).first();
  if (!p) throw new E("notfound", 404);
  await walRow(env, user.uid);
  await tkRow(env, user.uid);
  const cost = user.admin ? 0 : p.price;
  const now = Date.now(), nonce = rid(8), code = txCode(), sid = rid(6);
  const once = p.dur === "once";
  const old = once ? null : await env.DB.prepare("SELECT id, exp FROM subs WHERE uid=? AND pack=? AND exp>? ORDER BY exp DESC LIMIT 1").bind(user.uid, p.id, now).first();
  const start = old ? old.exp : now, exp = once ? 0 : addDur(start, p.dur);
  const proof = "EXISTS(SELECT 1 FROM wallet WHERE uid=? AND nonce=?)";
  const st = [
    env.DB.prepare("UPDATE wallet SET bal=bal-?, nonce=? WHERE uid=? AND bal>=?").bind(cost, nonce, user.uid, cost),
    once ? null : old
      ? env.DB.prepare("UPDATE subs SET exp=? WHERE id=? AND " + proof).bind(exp, old.id, user.uid, nonce)
      : env.DB.prepare("INSERT INTO subs(id, uid, pack, title, perks, start, exp) SELECT ?, ?, ?, ?, ?, ?, ? WHERE " + proof).bind(sid, user.uid, p.id, p.title, p.perks, now, exp, user.uid, nonce),
    env.DB.prepare("INSERT INTO wtx(id, uid, kind, method, amount, status, detail, created, done) SELECT ?, ?, 'buy', 'wallet', ?, 'done', ?, ?, ? WHERE " + proof).bind(code, user.uid, cost, JSON.stringify({title: p.title}), now, now, user.uid, nonce),
    env.DB.prepare("INSERT INTO nt(uid, text, created) SELECT 'ADMIN', ?, ? WHERE " + proof).bind((user.displayName || "Thành viên") + " đã mua gói " + p.title + " (" + p.price.toLocaleString("en-US").replace(/,/g, ".") + " VND), mã " + code, now, user.uid, nonce),
    env.DB.prepare("UPDATE tokens SET bal=bal+? WHERE uid=? AND ?>0 AND " + proof).bind(p.tok, user.uid, p.tok, user.uid, nonce)
  ];
  const rs = await env.DB.batch(st.filter(Boolean));
  if (!rs[0].meta.changes) throw new E("notenough", 402);
  if (!user.admin) {
    await cntQ(env, "pkb", 1);
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO bb(ym, uid) VALUES('B', ?)").bind(user.uid),
      env.DB.prepare("INSERT OR IGNORE INTO bb(ym, uid) VALUES(?, ?)").bind("B:" + ymOf(now), user.uid)
    ]).catch(() => {});
  }
  await cntQ(env, "tkg", Math.min(p.tok || 0, 1e12));
  const w = await env.DB.prepare("SELECT bal FROM wallet WHERE uid=?").bind(user.uid).first();
  return {ok: true, code, vnd: w.bal, exp, tok: p.tok};
};

H.pkgift = async ({env, q, user}) => {
  throw new E("off", 403);
  needAdmin(user);
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  await limit(env, "pkg:" + user.uid, 60, 3600);
  const t = await loadUser(env, str(q.to, 40));
  if (!t) throw new E("notfound", 404);
  const p = await env.DB.prepare("SELECT id, title, dur, perks, tok FROM packs WHERE id=?").bind(id).first();
  if (!p) throw new E("notfound", 404);
  await tkRow(env, t.uid);
  const now = Date.now(), once = p.dur === "once";
  const old = once ? null : await env.DB.prepare("SELECT id, exp FROM subs WHERE uid=? AND pack=? AND exp>? ORDER BY exp DESC LIMIT 1").bind(t.uid, p.id, now).first();
  const exp = once ? 0 : addDur(old ? old.exp : now, p.dur);
  const st = [
    once ? null : old
      ? env.DB.prepare("UPDATE subs SET exp=? WHERE id=?").bind(exp, old.id)
      : env.DB.prepare("INSERT INTO subs(id, uid, pack, title, perks, start, exp) VALUES(?, ?, ?, ?, ?, ?, ?)").bind(rid(6), t.uid, p.id, p.title, p.perks, now, exp),
    p.tok > 0 ? env.DB.prepare("UPDATE tokens SET bal=bal+? WHERE uid=?").bind(p.tok, t.uid) : null,
    env.DB.prepare("INSERT OR IGNORE INTO tkp(uid) VALUES(?)").bind(t.uid),
    env.DB.prepare("INSERT INTO nt(uid, text, created) VALUES(?, ?, ?)").bind(t.uid, "🎁 Admin đã tặng bạn gói " + p.title + (p.tok > 0 ? " (+" + p.tok + " Token)" : "") + ".", now)
  ];
  await env.DB.batch(st.filter(Boolean));
  if (p.tok > 0) await cntQ(env, "tkg", Math.min(p.tok, 1e12));
  return {ok: true, exp, name: t.displayName || t.username || ""};
};

H.ntlist = async ({env, user}) => {
  needLogin(user);
  const w = await walRow(env, user.uid);
  const r = await env.DB.prepare("SELECT n.id AS id, n.uid AS uid, n.text AS text, n.created AS created FROM nt n WHERE n.uid IN (?, '*', ?) AND NOT EXISTS(SELECT 1 FROM ntd d WHERE d.uid=? AND d.nid=n.id) ORDER BY n.created DESC, n.id DESC LIMIT 60").bind(user.uid, user.admin ? "ADMIN" : user.uid, user.uid).all();
  await env.DB.prepare("UPDATE wallet SET nseen=? WHERE uid=?").bind(Date.now(), user.uid).run();
  return {seen: w.nseen, items: r.results.map(x => ({id: x.id, text: x.text, created: x.created, all: x.uid === "*"}))};
};

H.ntsend = async ({env, q, user}) => {
  needAdmin(user);
  const text = str(q.text, 2000);
  if (!text) throw new E("invalid");
  let to = "*";
  if (q.to && q.to !== "*") {
    const t = await loadUser(env, str(q.to, 40));
    if (!t) throw new E("notfound", 404);
    to = t.uid;
  }
  await env.DB.prepare("INSERT INTO nt(uid, text, created) VALUES(?, ?, ?)").bind(to, text, Date.now()).run();
  return {ok: true};
};

H.ntdel = async ({env, q, user}) => {
  needLogin(user);
  if (q.all === true) {
    const st = [
      env.DB.prepare("DELETE FROM nt WHERE uid=?").bind(user.uid),
      env.DB.prepare("INSERT OR IGNORE INTO ntd(uid, nid) SELECT ?, id FROM nt WHERE uid='*'").bind(user.uid)
    ];
    if (user.admin) st.push(env.DB.prepare("DELETE FROM nt WHERE uid='ADMIN'"));
    await env.DB.batch(st);
    return {ok: true};
  }
  const id = Number(q.id);
  if (!Number.isInteger(id) || id <= 0) throw new E("invalid");
  const r = await env.DB.prepare("SELECT uid FROM nt WHERE id=?").bind(id).first();
  if (!r) return {ok: true};
  if (r.uid === user.uid || (user.admin && (r.uid === "ADMIN" || r.uid === "*"))) {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM nt WHERE id=?").bind(id),
      env.DB.prepare("DELETE FROM ntd WHERE nid=?").bind(id)
    ]);
  } else if (r.uid === "*") {
    await env.DB.prepare("INSERT OR IGNORE INTO ntd(uid, nid) VALUES(?, ?)").bind(user.uid, id).run();
  } else throw new E("forbidden", 403);
  return {ok: true};
};

H.wpend = async ({env, q, user}) => {
  needAdmin(user);
  const all = q.all === true || q.all === "1";
  const sql = "SELECT t.id AS id, t.uid AS uid, t.method AS method, t.amount AS amount, t.status AS status, t.detail AS detail, t.created AS created, t.done AS done, u.display AS display, u.account_id AS account_id FROM wtx t LEFT JOIN users u ON u.uid=t.uid WHERE t.kind='topup'" + (all ? "" : " AND t.status='pending'") + " ORDER BY t.created DESC LIMIT 100";
  const r = await env.DB.prepare(sql).all();
  return {items: r.results.map(x => {
    let d = {};
    try { d = JSON.parse(x.detail) || {}; } catch (e) { d = {}; }
    return {id: x.id, uid: x.uid, name: x.display || "", accountId: x.account_id || "", method: x.method, amount: x.amount, status: x.status, created: x.created, done: x.done, serial: d.serial || "", pin: d.pin || "", note: d.note || ""};
  })};
};

H.wproc = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 20);
  if (!/^NT[A-Z0-9]{8}$/.test(id) || typeof q.ok !== "boolean") throw new E("invalid");
  const ok = q.ok, now = Date.now(), proc = rid(8), status = ok ? "done" : "rejected";
  const tr = await env.DB.prepare("SELECT amount, method FROM wtx WHERE id=? AND kind='topup' AND status='pending'").bind(id).first();
  const proof = "id=? AND proc=?";
  const st = [env.DB.prepare("UPDATE wtx SET status=?, done=?, proc=? WHERE id=? AND kind='topup' AND status='pending'").bind(status, now, proc, id)];
  if (ok) {
    st.push(
      env.DB.prepare("INSERT OR IGNORE INTO wallet(uid) SELECT uid FROM wtx WHERE " + proof).bind(id, proc),
      env.DB.prepare("UPDATE wallet SET bal=bal+COALESCE((SELECT " + CARD_SQL + " FROM wtx WHERE " + proof + "), 0) WHERE uid=(SELECT uid FROM wtx WHERE " + proof + ")").bind(id, proc, id, proc)
    );
  }
  st.push(env.DB.prepare("INSERT INTO nt(uid, text, created) SELECT uid, ?, ? FROM wtx WHERE " + proof).bind(ok ? "Giao dịch " + id + " đã được xử lý, số tiền đã được cộng vào tài khoản." : "Giao dịch " + id + " đã bị từ chối.", now, id, proc));
  const rs = await env.DB.batch(st);
  if (!rs[0].meta.changes) throw new E("done", 409);
  await cntQ(env, ok ? "txo" : "txf", 1);
  if (ok && tr) await cntQ(env, "txs", Math.min((tr.method === "card" ? CARD_NET[tr.amount] : 0) || tr.amount || 0, 1e12));
  return {ok: true, status};
};

H.wusers = async ({env, q, user}) => {
  needAdmin(user);
  const cur = Math.max(0, parseInt(q.cursor, 10) || 0), lim = 30, s = str(q.q, 40).replace(/[%_]/g, "");
  const like = "%" + s + "%";
  const r = await env.DB.prepare("SELECT u.uid AS uid, u.username AS username, u.display AS display, u.account_id AS account_id, u.email AS email, CAST(COALESCE(w.bal, 0) AS TEXT) AS vnd, CAST(COALESCE(t.bal, 0) AS TEXT) AS tok FROM users u LEFT JOIN wallet w ON w.uid=u.uid LEFT JOIN tokens t ON t.uid=u.uid WHERE (?='' OR u.display LIKE ? OR u.username LIKE ? OR u.account_id LIKE ?) ORDER BY u.last_seen DESC, u.created DESC LIMIT ? OFFSET ?").bind(s, like, like, like, lim, cur).all();
  return {users: r.results.map(x => ({id: x.uid, name: x.display, username: x.email ? "" : x.username, accountId: x.account_id, vnd: nv(x.vnd), tok: nv(x.tok)})), next: r.results.length === lim ? cur + lim : null};
};

H.wuser = async ({env, q, user}) => {
  needAdmin(user);
  const t = await loadUser(env, str(q.uid, 40));
  if (!t) throw new E("notfound", 404);
  await walRow(env, t.uid);
  await tkRow(env, t.uid);
  const w = await env.DB.prepare("SELECT CAST(bal AS TEXT) AS bal FROM wallet WHERE uid=?").bind(t.uid).first(), k = await env.DB.prepare("SELECT CAST(bal AS TEXT) AS bal FROM tokens WHERE uid=?").bind(t.uid).first();
  const cn = await env.DB.prepare("SELECT bal FROM coinw WHERE uid=?").bind(t.uid).first();
  return {id: t.uid, name: t.displayName || "", accountId: t.accountId || "", vnd: nv(w.bal), tok: nv(k.bal), coin: cn ? cn.bal : 0};
};

const I64 = 9223372036854775807n;
const big = v => {
  if (v === undefined || v === null || v === "") return 0n;
  const x = typeof v === "number" ? (Number.isFinite(v) && Number.isInteger(v) ? String(BigInt(v)) : null) : typeof v === "string" ? v.trim() : null;
  if (x === null || !/^[+-]?\d{1,40}$/.test(x)) throw new E("invalid");
  const n = BigInt(x);
  return n > I64 ? I64 : n < -I64 ? -I64 : n;
};
const nv = s => { const b = BigInt(s); return b > 9007199254740991n || b < -9007199254740991n ? String(s) : Number(b); };
const adjSql = tb => "UPDATE " + tb + " SET bal=CASE WHEN CAST(? AS INTEGER)>=0 THEN (CASE WHEN bal>9223372036854775807-CAST(? AS INTEGER) THEN 9223372036854775807 ELSE bal+CAST(? AS INTEGER) END) ELSE (CASE WHEN bal+CAST(? AS INTEGER)<0 THEN 0 ELSE bal+CAST(? AS INTEGER) END) END WHERE uid=?";
const fmtBig = n => (n > 0n ? "+" : "") + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

H.wadj = async ({env, q, user}) => {
  needAdmin(user);
  const t = await loadUser(env, str(q.uid, 40));
  if (!t) throw new E("notfound", 404);
  const vnd = big(q.vnd), tok = big(q.tok);
  if (vnd === 0n && tok === 0n) throw new E("invalid");
  await walRow(env, t.uid);
  await tkRow(env, t.uid);
  const now = Date.now(), st = [];
  if (vnd !== 0n) { const d = vnd.toString(); st.push(env.DB.prepare(adjSql("wallet")).bind(d, d, d, d, d, t.uid)); }
  if (tok !== 0n) { const d = tok.toString(); st.push(env.DB.prepare(adjSql("tokens")).bind(d, d, d, d, d, t.uid)); }
  await env.DB.batch(st);
  const rec = [], parts = [];
  if (vnd !== 0n) {
    rec.push(env.DB.prepare("INSERT INTO wtx(id, uid, kind, method, amount, status, detail, created, done) VALUES(?, ?, 'adj', 'admin', CAST(? AS INTEGER), 'done', '{}', ?, ?)").bind(txCode(), t.uid, vnd.toString(), now, now));
    parts.push(fmtBig(vnd) + " VND");
  }
  if (tok !== 0n) {
    rec.push(env.DB.prepare("INSERT INTO wtx(id, uid, kind, method, amount, status, detail, created, done) VALUES(?, ?, 'tok', 'admin', CAST(? AS INTEGER), 'done', '{}', ?, ?)").bind(txCode(), t.uid, tok.toString(), now, now));
    parts.push(fmtBig(tok) + " Token");
  }
  rec.push(env.DB.prepare("INSERT INTO nt(uid, text, created) VALUES(?, ?, ?)").bind(t.uid, "Admin đã điều chỉnh tài khoản của bạn: " + parts.join(", ") + ".", now));
  await env.DB.batch(rec);
  if (tok > 0n) await cntQ(env, "tkg", Number(tok > 1000000000000n ? 1000000000000n : tok));
  const w = await env.DB.prepare("SELECT CAST(bal AS TEXT) AS bal FROM wallet WHERE uid=?").bind(t.uid).first(), k = await env.DB.prepare("SELECT CAST(bal AS TEXT) AS bal FROM tokens WHERE uid=?").bind(t.uid).first();
  return {ok: true, vnd: nv(w.bal), tok: nv(k.bal)};
};

const HEXC = /^#[0-9a-fA-F]{6}$/;
const FONTS = ["system", "sans", "serif", "mono"];
function cleanPrefs(p) {
  const o = {};
  if (!p || typeof p !== "object") return o;
  const z = Math.round(Number(p.zoom));
  if (z >= 50 && z <= 150) o.zoom = z;
  if (p.font && typeof p.font === "object") {
    const f = {};
    if (FONTS.includes(p.font.fam)) f.fam = p.font.fam;
    const sz = Math.round(Number(p.font.size));
    if (sz >= 70 && sz <= 150) f.size = sz;
    if (typeof p.font.color === "string" && HEXC.test(p.font.color)) f.color = p.font.color.toLowerCase();
    if (Object.keys(f).length) o.font = f;
  }
  if (p.theme && typeof p.theme === "object") {
    const t = {};
    if (["light", "dark", "custom"].includes(p.theme.mode)) t.mode = p.theme.mode;
    if (["light", "dark"].includes(p.theme.base)) t.base = p.theme.base;
    ["accent", "panel", "bg"].forEach(k => { if (typeof p.theme[k] === "string" && HEXC.test(p.theme[k])) t[k] = p.theme[k].toLowerCase(); });
    if (Object.keys(t).length) o.theme = t;
  }
  if (p.anim && typeof p.anim === "object") {
    const a = {on: p.anim.on !== false}, l = Math.round(Number(p.anim.lvl));
    if (l >= 10 && l <= 100) a.lvl = l;
    o.anim = a;
  }
  return o;
}
H.prget = async ({env, user}) => {
  needLogin(user);
  const r = await env.DB.prepare("SELECT j FROM prefs WHERE uid=?").bind(user.uid).first();
  let p = null;
  if (r) { try { p = cleanPrefs(JSON.parse(r.j)); } catch (e) { p = null; } }
  return {p};
};
H.prset = async ({env, q, user}) => {
  needLogin(user);
  await limit(env, "prs:" + user.uid, 40, 60);
  const o = cleanPrefs(q.p);
  await env.DB.prepare("INSERT INTO prefs(uid, j, t) VALUES(?, ?, ?) ON CONFLICT(uid) DO UPDATE SET j=excluded.j, t=excluded.t").bind(user.uid, JSON.stringify(o), Date.now()).run();
  return {p: o};
};

const BP_BASE = "https://baconbypass.xyz/lootlabs?url=", BP_MAIN = "https://baconbypass.xyz/?url=";
const BP_LOOT = /(^|\.)(lootlabs\.gg|loot-links?\.com|lootdest\.(org|com|info)|links-loot\.com|lootlinks?\.(co|com|gg)|loot\.gg)$/i;
async function bpCfg(env) {
  const r = await env.DB.prepare("SELECT k, v FROM cfgs WHERE k IN ('bplim','bpcost','bpgap')").all();
  const m = {};
  for (const x of r.results || []) m[x.k] = x.v;
  const cost = parseInt(m.bpcost, 10), gap = parseInt(m.bpgap, 10);
  return {limit: m.bplim === "1", cost: cost >= 0 && cost <= 1000 ? cost : 5, gap: gap >= 1 && gap <= 10080 ? gap : 300};
}
H.bpcfgget = async ({env, user}) => { needAdmin(user); return await bpCfg(env); };
H.bpcfgset = async ({env, q, user}) => {
  needAdmin(user);
  if (typeof q.limit !== "boolean" || !Number.isInteger(q.cost) || q.cost < 0 || q.cost > 1000 || !Number.isInteger(q.gap) || q.gap < 1 || q.gap > 10080) throw new E("invalid");
  const sql = "INSERT INTO cfgs(k, v) VALUES(?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v";
  await env.DB.batch([env.DB.prepare(sql).bind("bplim", q.limit ? "1" : "0"), env.DB.prepare(sql).bind("bpcost", String(q.cost)), env.DB.prepare(sql).bind("bpgap", String(q.gap))]);
  return {ok: true, ...(await bpCfg(env))};
};
H.bpinfo = async ({env, user}) => {
  const c = await bpCfg(env);
  if (!user) {
    let g = null;
    try { const x = await env.DB.prepare("SELECT v FROM cfgs WHERE k='bpcrop'").first(); if (x) g = JSON.parse(x.v); } catch (e) {}
    return {free: !c.limit, limit: c.limit, wait: 0, cost: 0, gap: c.gap, bal: 0, admin: false, guest: true, now: Date.now(), crop: g};
  }
  const r = await env.DB.prepare("SELECT last FROM bp WHERE uid=?").bind(user.uid).first();
  const now = Date.now(), gap = c.gap * 60000, at = r ? r.last + gap : 0;
  const t = await tkRow(env, user.uid);
  let crop = null;
  try { const x = await env.DB.prepare("SELECT v FROM cfgs WHERE k='bpcrop'").first(); if (x) crop = JSON.parse(x.v); } catch (e) {}
  const free = user.admin || !c.limit || at <= now;
  return {free, limit: c.limit && !user.admin, wait: free ? 0 : Math.max(0, at - now), cost: 0, gap: c.gap, bal: 0, admin: !!user.admin, now, crop};
};
const bpNum = (v, lo, hi) => { v = Math.round(Number(v)); if (!Number.isFinite(v)) throw new E("invalid"); return Math.min(hi, Math.max(lo, v)); };
const bpMode = m => {
  if (!m || typeof m !== "object" || !Array.isArray(m.hole) || m.hole.length !== 4) throw new E("invalid");
  return {top: bpNum(m.top, 0, 4000), h: bpNum(m.h, 80, 1400), hole: [bpNum(m.hole[0], 0, 800), bpNum(m.hole[1], 0, 1400), bpNum(m.hole[2], 0, 800), bpNum(m.hole[3], 0, 1400)]};
};
H.bpcropset = async ({env, q, user}) => {
  needAdmin(user);
  if (q.reset === true) { await env.DB.prepare("DELETE FROM cfgs WHERE k='bpcrop'").run(); return {ok: true, crop: null}; }
  const crop = {w: bpNum(q.w, 280, 700), fh: bpNum(q.fh, 600, 4000), loot: bpMode(q.loot), main: bpMode(q.main)};
  await env.DB.prepare("INSERT INTO cfgs(k, v) VALUES('bpcrop', ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(JSON.stringify(crop)).run();
  return {ok: true, crop};
};
H.bpstart = async ({env, q, user, ip}) => {
  const c = await bpCfg(env);
  if (!user && c.limit) throw new E("login", 401);
  await limit(env, "bps:" + (user ? user.uid : "ip" + ip), user ? 20 : 12, 600);
  const link = typeof q.link === "string" ? q.link.trim() : "";
  let u = null;
  try { u = new URL(link); } catch (e) { u = null; }
  if (!u || !/^https?:$/.test(u.protocol) || link.length > 2000 || !u.hostname.includes(".")) throw new E("badlink");
  const loot = BP_LOOT.test(u.hostname);
  const url = (loot ? BP_BASE : BP_MAIN) + encodeURIComponent(link), kind = loot ? "loot" : "main";
  if (!user || user.admin || !c.limit) return {url, kind, via: !user ? "open" : user.admin ? "admin" : "open"};
  const gap = c.gap * 60000, now = Date.now();
  const f = await env.DB.prepare("INSERT INTO bp(uid, last, n) VALUES(?, ?, 1) ON CONFLICT(uid) DO UPDATE SET last=excluded.last, n=bp.n+1 WHERE bp.last<=?").bind(user.uid, now, now - gap).run();
  if (f.meta.changes) return {url, kind, via: "free", wait: gap};
  throw new E("bpwait", 429);
};
const CODE_RE = /^[A-Za-z0-9_-]{3,32}$/;
const CD_DUR = ["3d", "7d", "1m", "3m", "7m", "1y"];
const DUR_TXT = {"3d": "3 ngày", "7d": "7 ngày", "1m": "1 tháng", "3m": "3 tháng", "7m": "7 tháng", "1y": "1 năm"};
const vnNum = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
function cleanReward(q) {
  const num = (v, mx) => {
    if (v === undefined || v === null || v === "") return 0;
    const x = typeof v === "number" ? v : /^\d{1,15}$/.test(String(v).trim()) ? Number(String(v).trim()) : NaN;
    if (!Number.isInteger(x) || x < 0 || x > mx) throw new E("invalid");
    return x;
  };
  const r = {}, vnd = num(q.vnd, 1e12), tok = num(q.tok, 1e12), free = num(q.free, 100000);
  if (vnd) r.vnd = vnd;
  if (tok) r.tok = tok;
  if (free) r.free = free;
  if (q.noads) {
    if (!CD_DUR.includes(q.noads)) throw new E("invalid");
    r.noads = q.noads;
  }
  if (q.pack) {
    const p = str(q.pack, 40);
    if (!PID.test(p)) throw new E("invalid");
    r.pack = p;
  }
  if (!Object.keys(r).length) throw new E("invalid");
  return r;
}
H.cdsave = async ({env, q, user}) => {
  needAdmin(user);
  const code = str(q.code, 40).toUpperCase();
  if (!CODE_RE.test(code)) throw new E("invalid");
  const rw = cleanReward(q);
  if (rw.pack && !(await env.DB.prepare("SELECT id FROM packs WHERE id=?").bind(rw.pack).first())) throw new E("notfound", 404);
  const lim = q.lim === undefined || q.lim === null || q.lim === "" ? 0 : Number(q.lim);
  if (!Number.isInteger(lim) || lim < 0 || lim > 1e9) throw new E("invalid");
  const exp = q.exp === undefined || q.exp === null || q.exp === "" || q.exp === 0 ? 0 : Number(q.exp);
  if (!Number.isInteger(exp) || exp < 0 || exp > 4e12) throw new E("invalid");
  if (q.edit === true) {
    const r = await env.DB.prepare("UPDATE codes SET reward=?, lim=?, exp=? WHERE code=?").bind(JSON.stringify(rw), lim, exp, code).run();
    if (!r.meta.changes) throw new E("notfound", 404);
    return {ok: true, code};
  }
  const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM codes").first();
  if (c.n >= 500) throw new E("limit");
  if (await env.DB.prepare("SELECT 1 AS x FROM codes WHERE code=?").bind(code).first()) throw new E("exists", 409);
  await env.DB.prepare("INSERT INTO codes(code, reward, lim, used, exp, created) VALUES(?, ?, ?, 0, ?, ?)").bind(code, JSON.stringify(rw), lim, exp, Date.now()).run();
  return {ok: true, code};
};
H.cdlist = async ({env, user}) => {
  needAdmin(user);
  const r = await env.DB.prepare("SELECT code, reward, lim, used, exp, created FROM codes ORDER BY created DESC LIMIT 200").all();
  const packs = await env.DB.prepare("SELECT id, title FROM packs ORDER BY created ASC").all();
  return {
    items: r.results.map(x => {
      let rw = {};
      try { rw = JSON.parse(x.reward) || {}; } catch (e) { rw = {}; }
      return {code: x.code, reward: rw, lim: x.lim, used: x.used, exp: x.exp, created: x.created};
    }),
    packs: packs.results.map(p => ({id: p.id, title: p.title}))
  };
};
H.cddel = async ({env, q, user}) => {
  needAdmin(user);
  const code = str(q.code, 40).toUpperCase();
  if (!CODE_RE.test(code)) throw new E("invalid");
  await env.DB.batch([
    env.DB.prepare("DELETE FROM codes WHERE code=?").bind(code),
    env.DB.prepare("DELETE FROM code_uses WHERE code=?").bind(code)
  ]);
  return {ok: true};
};
H.cdredeem = async ({env, q, user, ip}) => {
  needLogin(user);
  await limit(env, "cdr:" + user.uid, 10, 600);
  await limit(env, "cdi:" + (await ipHash(env, ip)), 40, 600);
  const code = str(q.code, 40).toUpperCase();
  if (!CODE_RE.test(code)) throw new E("cdnone", 404);
  const row = await env.DB.prepare("SELECT code, reward, lim, used, exp FROM codes WHERE code=?").bind(code).first();
  if (!row) throw new E("cdnone", 404);
  const now = Date.now();
  if (row.exp > 0 && row.exp <= now) throw new E("cdexp", 410);
  if (row.lim > 0 && row.used >= row.lim) throw new E("cdfull", 410);
  if (await env.DB.prepare("SELECT 1 AS x FROM code_uses WHERE code=? AND uid=?").bind(code, user.uid).first()) throw new E("cdused", 409);
  let rw = {};
  try { rw = JSON.parse(row.reward) || {}; } catch (e) { rw = {}; }
  await walRow(env, user.uid);
  await tkRow(env, user.uid);
  const pk = rw.pack ? await env.DB.prepare("SELECT id, title, dur, perks, tok FROM packs WHERE id=?").bind(rw.pack).first() : null;
  const nonce = rid(8), proof = "EXISTS(SELECT 1 FROM code_uses WHERE code=? AND uid=? AND nonce=?)", pa = [code, user.uid, nonce];
  const st = [
    env.DB.prepare("INSERT INTO code_uses(code, uid, t, nonce) SELECT ?, ?, ?, ? WHERE EXISTS(SELECT 1 FROM codes WHERE code=? AND (lim=0 OR used<lim) AND (exp=0 OR exp>?))").bind(code, user.uid, now, nonce, code, now),
    env.DB.prepare("UPDATE codes SET used=used+1 WHERE code=? AND " + proof).bind(code, ...pa)
  ];
  const parts = [];
  const vnd = rw.vnd || 0, tokTotal = (rw.tok || 0) + (pk ? pk.tok || 0 : 0), free = rw.free || 0;
  if (vnd > 0) {
    st.push(env.DB.prepare("UPDATE wallet SET bal=bal+? WHERE uid=? AND " + proof).bind(vnd, user.uid, ...pa));
    parts.push("+" + vnNum(vnd) + " VND");
  }
  if (tokTotal > 0 || free > 0) {
    st.push(env.DB.prepare("UPDATE tokens SET bal=bal+?, fu=fu+? WHERE uid=? AND " + proof).bind(tokTotal, free, user.uid, ...pa));
    if (tokTotal > 0) parts.push("+" + vnNum(tokTotal) + " Token");
    if (free > 0) parts.push(vnNum(free) + " lượt dùng chuyển hướng miễn phí");
  }
  const subFor = async (packId, title, perks, dur) => {
    const old = await env.DB.prepare("SELECT id, exp FROM subs WHERE uid=? AND pack=? AND exp>? ORDER BY exp DESC LIMIT 1").bind(user.uid, packId, now).first();
    const start = old ? old.exp : now, exp = addDur(start, dur);
    if (old) st.push(env.DB.prepare("UPDATE subs SET exp=? WHERE id=? AND " + proof).bind(exp, old.id, ...pa));
    else st.push(env.DB.prepare("INSERT INTO subs(id, uid, pack, title, perks, start, exp) SELECT ?, ?, ?, ?, ?, ?, ? WHERE " + proof).bind(rid(6), user.uid, packId, title, perks, now, exp, ...pa));
    return exp;
  };
  if (rw.noads && CD_DUR.includes(rw.noads)) {
    await subFor("c:noads:" + rw.noads, "Không quảng cáo (mã thưởng)", JSON.stringify(["noads"]), rw.noads);
    parts.push("Không quảng cáo " + DUR_TXT[rw.noads]);
  }
  if (pk) {
    if (pk.dur !== "once" && CD_DUR.includes(pk.dur)) await subFor(pk.id, pk.title, pk.perks, pk.dur);
    parts.push("Gói " + pk.title);
  }
  const sum = parts.join(", ") || "Phần thưởng";
  st.push(
    env.DB.prepare("INSERT INTO wtx(id, uid, kind, method, amount, status, detail, created, done) SELECT ?, ?, 'code', 'code', ?, 'done', ?, ?, ? WHERE " + proof).bind(txCode(), user.uid, vnd, JSON.stringify({title: "Mã thưởng " + code, sum}), now, now, ...pa),
    env.DB.prepare("INSERT INTO nt(uid, text, created) SELECT ?, ?, ? WHERE " + proof).bind(user.uid, "Bạn đã nhập mã thưởng " + code + ": " + sum + ".", now, ...pa)
  );
  let rs;
  try {
    rs = await env.DB.batch(st);
  } catch (e) {
    throw new E("cdused", 409);
  }
  if (!rs[0].meta.changes) throw new E("cdfull", 410);
  await cntQ(env, "tkg", Math.min(tokTotal, 1e12));
  return {ok: true, sum};
};

let gvAt = 0;
async function gvFinish(env, force) {
  const now = Date.now();
  if (!force && now - gvAt < 8000) return;
  gvAt = now;
  try {
    const r = await env.DB.prepare("SELECT id, name, prize, winners FROM gv WHERE status='open' AND t1<=? LIMIT 5").bind(now).all();
    for (const e of r.results || []) {
      const c = await env.DB.prepare("UPDATE gv SET status='drawing' WHERE id=? AND status='open'").bind(e.id).run();
      if (!c.meta.changes) continue;
      const w = await env.DB.prepare("SELECT p.uid AS uid, u.display AS name, u.account_id AS aid FROM gv_p p JOIN users u ON u.uid=p.uid WHERE p.gid=? ORDER BY RANDOM() LIMIT ?").bind(e.id, e.winners).all();
      const win = (w.results || []).map(x => ({uid: x.uid, name: x.name, aid: x.aid}));
      const t = Date.now();
      const all = "Giveaway " + e.name + " đã kết thúc" + (win.length ? "\n" + win.map(x => "Người dùng " + x.name + " · ID #" + x.aid + " đã chiến thắng").join("\n") : "\nKhông có người tham gia nên chưa có người chiến thắng");
      const adm = "Giveaway " + e.name + " đã kết thúc. " + (win.length ? "Người chiến thắng: " + win.map(x => x.name + " #" + x.aid).join(", ") + ". Hãy trao phần thưởng: " + e.prize : "Không có người tham gia.");
      const st = [
        env.DB.prepare("UPDATE gv SET status='done', res=? WHERE id=?").bind(JSON.stringify(win.map(x => ({name: x.name, aid: x.aid}))), e.id),
        env.DB.prepare("INSERT INTO nt(uid, text, created) VALUES('*', ?, ?)").bind(all, t),
        env.DB.prepare("INSERT INTO nt(uid, text, created) VALUES('ADMIN', ?, ?)").bind(adm, t)
      ];
      win.forEach(x => st.push(env.DB.prepare("INSERT INTO nt(uid, text, created) VALUES(?, ?, ?)").bind(x.uid, "Chúc mừng, bạn đã chiến thắng giveaway " + e.name + ". Phần thưởng: " + e.prize + ". Admin sẽ trao quà cho bạn.", t)));
      await env.DB.batch(st);
    }
  } catch (e) {}
}
H.gvlist = async ({env, user}) => {
  needLogin(user);
  await gvFinish(env, true);
  const r = await env.DB.prepare("SELECT g.id AS id, g.name AS name, g.prize AS prize, g.winners AS winners, g.t0 AS t0, g.t1 AS t1, g.status AS status, g.res AS res, (SELECT COUNT(*) FROM gv_p p WHERE p.gid=g.id) AS n, EXISTS(SELECT 1 FROM gv_p p WHERE p.gid=g.id AND p.uid=?) AS j FROM gv g ORDER BY CASE WHEN g.status='done' THEN 1 ELSE 0 END, g.t1 DESC LIMIT 40").bind(user.uid).all();
  return {
    items: r.results.map(x => {
      let res = [];
      try { res = JSON.parse(x.res) || []; } catch (e) { res = []; }
      return {id: x.id, name: x.name, prize: x.prize, winners: x.winners, start: x.t0, end: x.t1, status: x.status, count: x.n, joined: x.j === 1, res};
    })
  };
};
H.gvjoin = async ({env, q, user}) => {
  needLogin(user);
  if (user.admin) throw new E("admin", 403);
  await limit(env, "gvj:" + user.uid, 30, 600);
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  const now = Date.now();
  const g = await env.DB.prepare("SELECT status, t1 FROM gv WHERE id=?").bind(id).first();
  if (!g) throw new E("notfound", 404);
  if (g.status !== "open" || g.t1 <= now) throw new E("gvend", 410);
  await env.DB.prepare("INSERT OR IGNORE INTO gv_p(gid, uid, t) VALUES(?, ?, ?)").bind(id, user.uid, now).run();
  return {ok: true};
};
H.gvsave = async ({env, q, user}) => {
  needAdmin(user);
  const name = str(q.name, 80), prize = str(q.prize, 300);
  const winners = Number(q.winners), end = Number(q.end), now = Date.now();
  if (!name || !prize || !Number.isInteger(winners) || winners < 1 || winners > 1000) throw new E("invalid");
  if (!Number.isInteger(end) || end <= now || end > now + 400 * DAY) throw new E("gvtime");
  if (q.id) {
    const id = str(q.id, 40);
    if (!PID.test(id)) throw new E("notfound", 404);
    const r = await env.DB.prepare("UPDATE gv SET name=?, prize=?, winners=?, t1=? WHERE id=? AND status='open'").bind(name, prize, winners, end, id).run();
    if (!r.meta.changes) throw new E("notfound", 404);
    return {ok: true, id};
  }
  const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM gv").first();
  if (c.n >= 200) throw new E("limit");
  const id = rndHex(6);
  await env.DB.prepare("INSERT INTO gv(id, name, prize, winners, t0, t1, status, res) VALUES(?, ?, ?, ?, ?, ?, 'open', '[]')").bind(id, name, prize, winners, now, end).run();
  return {ok: true, id};
};
H.gvdel = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 40);
  if (!PID.test(id)) throw new E("notfound", 404);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM gv WHERE id=?").bind(id),
    env.DB.prepare("DELETE FROM gv_p WHERE gid=?").bind(id)
  ]);
  return {ok: true};
};

H.hv = async ({env, q, ip}) => {
  if (!(await tsLive(env))) return {hv: "", off: true};
  const r = typeof q.r === "string" ? q.r : "";
  if (!r || r.length > 2100) throw new E("hvfail", 403);
  const fd = new URLSearchParams({secret: env.TURNSTILE_SECRET, response: r});
  if (IP_RE.test(ip)) fd.set("remoteip", ip);
  let j = null;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {method: "POST", body: fd});
    j = await res.json();
  } catch (e) { throw new E("hvnet", 503); }
  if (!j || !j.success) throw new E("hvfail", 403);
  return {hv: await hvMake(env, ip, "h")};
};

H.uips = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 40);
  if (!/^[0-9a-f]{24}$/.test(id)) throw new E("invalid");
  const r = await env.DB.prepare("SELECT l.ip AS ip, l.ft AS ft, l.lt AS lt, l.n AS n, EXISTS(SELECT 1 FROM ipb b WHERE b.ip=l.ip) AS bn FROM ipl l WHERE l.uid=? ORDER BY l.lt DESC LIMIT 40").bind(id).all();
  const rows = r.results || [], sh = {};
  if (rows.length) {
    const o = await env.DB.prepare("SELECT l.ip AS ip, u.display AS d, u.username AS u, u.account_id AS a FROM ipl l JOIN users u ON u.uid=l.uid WHERE l.uid<>? AND l.ip IN (" + rows.map(() => "?").join(",") + ") ORDER BY l.lt DESC LIMIT 300").bind(id, ...rows.map(x => x.ip)).all();
    for (const x of o.results || []) (sh[x.ip] = sh[x.ip] || []).push({d: x.d, u: x.u, a: x.a});
  }
  return {ips: rows.map(x => ({ip: x.ip, ft: x.ft, lt: x.lt, n: x.n, bn: !!x.bn, sh: (sh[x.ip] || []).slice(0, 8)}))};
};

H.ipban = async ({env, q, user, ip}) => {
  needAdmin(user);
  const t = str(q.ip, 45);
  if (!IP_RE.test(t) || typeof q.on !== "boolean") throw new E("invalid");
  if (q.on) {
    if (t === ip) throw new E("ipself");
    await env.DB.prepare("INSERT INTO ipb(ip, at, note) VALUES(?, ?, ?) ON CONFLICT(ip) DO UPDATE SET at=excluded.at, note=excluded.note").bind(t, Date.now(), str(q.note, 80)).run();
  } else await env.DB.prepare("DELETE FROM ipb WHERE ip=?").bind(t).run();
  memC.delete("ipb");
  return {ok: true};
};

H.iplist = async ({env, user}) => {
  needAdmin(user);
  const r = await env.DB.prepare("SELECT b.ip AS ip, b.at AS at, b.note AS note, (SELECT COUNT(DISTINCT uid) FROM ipl WHERE ip=b.ip) AS ac FROM ipb b ORDER BY b.at DESC LIMIT 200").all();
  return {list: (r.results || []).map(x => ({ip: x.ip, at: x.at, note: x.note, ac: x.ac}))};
};

{
  const s0 = H.stats, b0 = H.bizlive, a0 = H.all;
  H.stats = async c => { needAdmin(c.user); return memo("stats", 90000, () => s0(c)); };
  H.bizlive = async c => { needAdmin(c.user); return memo("bizlive", 45000, () => b0(c)); };
  H.all = async c => memo("all:" + (parseInt(c.q && c.q.cursor, 10) || 0) + ":" + (parseInt(c.q && c.q.since, 10) || 0), 30000, () => a0(c));
}

const AUTH_A = new Set(["login", "register", "glogin", "fnetreg", "fnetice"]);
const PV_MUT = new Set(["psavepost", "phide", "ptag", "ppin", "pverify", "pdelpost", "tagadd"]);
const GET_OK = new Set(["pv", "all", "list", "post", "cover", "vid", "check", "cfg", "tags", "nlist", "vpn", "pklist", "pkimg", "ctgames", "ctpacks"]);

const BG_HOSTS = new Set(["picsum.photos", "fastly.picsum.photos", "api.openverse.org"]);
const bgHostOk = n => BG_HOSTS.has(n) || /(^|\.)(staticflickr\.com|wikimedia\.org)$/.test(n);
async function bgProxy(req, ctx) {
  const h = {"Access-Control-Allow-Origin": "*", "Cross-Origin-Resource-Policy": "cross-origin", "X-Content-Type-Options": "nosniff"};
  const bad = c => new Response("x", {status: c, headers: h});
  let t;
  try { t = new URL(new URL(req.url).searchParams.get("u") || ""); } catch (e) { return bad(400); }
  if (t.protocol !== "https:" || !bgHostOk(t.hostname) || t.href.length > 600) return bad(400);
  const cache = /** @type {any} */ (caches).default, ck = new Request("https://edge.invalid/bg?" + encodeURIComponent(t.href));
  try { const hit = await cache.match(ck); if (hit) return hit; } catch (e) {}
  let r;
  try { r = await fetch(t.href, {redirect: "follow", headers: {"User-Agent": "f0nd-store"}, cf: {cacheEverything: true, cacheTtl: 604800}}); } catch (e) { return bad(502); }
  const ct = r.headers.get("Content-Type") || "", cl = +(r.headers.get("Content-Length") || 0);
  if (!r.ok || !/^(image\/|application\/json)/.test(ct) || cl > 6000000) return bad(502);
  const out = new Response(r.body, {status: 200, headers: {...h, "Content-Type": ct, "Cache-Control": "public, max-age=86400, s-maxage=604800"}});
  try { ctx.waitUntil(cache.put(ck, out.clone())); } catch (e) {}
  return out;
}

const HUB_MAX = 300;
const HUB_RE = /(local function Them\(t\)[^\n]*\n)[\s\S]*?(?=local Players\s*=)/;
const luaQ = s => '"' + String(s).replace(/\r/g, "").replace(/[\\"]/g, "\\$&").replace(/\n/g, "\\n").replace(/[\u0000-\u001f\u007f]/g, c => "\\" + String(c.charCodeAt(0)).padStart(3, "0")) + '"';
const luaS = s => /^[^'\\\u0000-\u001f\u007f]*$/.test(s) ? "'" + s + "'" : luaQ(s);
const hubRnd = n => { const b = crypto.getRandomValues(new Uint8Array(n)); return Array.from(b, x => (x % 36).toString(36)).join(""); };
async function hubGet(env, k) { const r = await env.DB.prepare("SELECT v FROM cfgs WHERE k=?").bind(k).first(); return r ? r.v : null; }
async function hubPut(env, k, v) {
  if (v === null) await env.DB.prepare("DELETE FROM cfgs WHERE k=?").bind(k).run();
  else await env.DB.prepare("INSERT INTO cfgs(k, v) VALUES(?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(k, v).run();
}
async function hubEnts(env) {
  try { const a = JSON.parse(await hubGet(env, "hubents") || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
async function hubTok(env, regen) {
  let t = regen ? null : await hubGet(env, "hubtok");
  if (!t || !/^[a-z0-9]{32}$/.test(t)) { t = hubRnd(32); await hubPut(env, "hubtok", t); }
  return t;
}
const hubNorm = s => {
  s = String(s || "").replace(/\s*[\r\n]+\s*/g, " ").trim();
  return /^https?:\/\/\S+$/i.test(s) ? 'loadstring(game:HttpGet(' + luaQ(s) + '))()' : s;
};
function hubSorted(ents) {
  return ents.map((e, i) => [e, i]).sort((a, b) => String(a[0].tab).localeCompare(String(b[0].tab), "vi") || a[0].vitri - b[0].vitri || a[1] - b[1]).map(x => x[0]);
}
function hubLua(tpl, ents, pub, tok) {
  const body = hubSorted(ents).map(e => (e = e.own ? {...e, loadstring: 'loadstring(game:HttpGet(' + luaQ(pub + "/" + tok + "/" + e.id + ".lua") + '))()'} : e) &&
    "Them{\n    ten        = " + luaQ(e.ten) + ",\n    vitri      = " + (e.vitri | 0) + ",\n    loadstring = " + luaS(hubNorm(e.loadstring)) + ",\n    dich       = " + (e.dich ? "true" : "false") + ",\n    tab        = " + luaQ(e.tab) + (e.sandbox === false ? ",\n    sandbox    = false" : "") + ",\n}\n").join("\n");
  const hubUrl = pub + "/" + tok + ".lua";
  tpl = tpl.replace(/@@HUB_URL@@/g, () => hubUrl);
  if (tpl.includes("--@@ENTRIES@@")) return tpl.replace("--@@ENTRIES@@", () => body);
  return tpl.replace(HUB_RE, (m, a) => a + "\n" + body + "\n");
}
async function hubView(env, withTpl) {
  const ents = await hubEnts(env), cust = await hubGet(env, "hubtpl");
  const o = {ents: ents.map(e => e.own ? {...e, loadstring: ""} : e), tok: await hubTok(env), custom: !!cust, base: await hubGet(env, "hubbase") || "", hkh: await hkHours(env)};
  if (withTpl) o.tpl = cust || "";
  return o;
}

// ===================== COIN / LINK4M / KEY HUB =====================
const PS_COST = 2, PS_SRC_MAX = 260000, S2S_MONEY = 200, COIN_MONEY = 150, WD_MIN = 2000, COIN_RW = 1, COIN_LIM = 2, COIN_MIN = 15000, CP_COST = 1, CP_MS = 30 * 60000, HC_HOURS = 12, HC_NAME_MAX = 40;
const PS_VND_COST = 10000;
const coinUsed = async (env, uid, iph, now, kinds) => {
  const kl = kinds === "s2s" ? "'s2s'" : "'coin','key'";
  const r = await env.DB.prepare("SELECT ts FROM clnk WHERE kind IN (" + kl + ") AND status='done' AND ts>? AND (uid=? OR (hwid<>'' AND hwid=?)) ORDER BY ts ASC").bind(now - 86400000, uid, iph).all();
  return (r.results || []).map(x => x.ts);
};
const s2sApi = env => String(env.SITE2S_API || "");
const l4mApi = env => String(env.LINK4M_API || "");
const siteUrl = env => String(env.SITE_URL || "https://f0ndstore.vercel.app").replace(/\/+$/, "");
const rndId = n => {
  const a = new Uint8Array(n); crypto.getRandomValues(a);
  const c = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let s = ""; for (const x of a) s += c[x % 62];
  return s;
};
const rndKey = () => {
  const a = new Uint8Array(12); crypto.getRandomValues(a);
  const c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = ""; for (const x of a) s += c[x % c.length];
  return "F0ND-" + s.slice(0, 4) + "-" + s.slice(4, 8) + "-" + s.slice(8, 12);
};
async function l4mShort(env, dest) {
  if (!l4mApi(env)) throw new E("l4m", 503);
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch("https://link4m.co/api-shorten/v2?api=" + encodeURIComponent(l4mApi(env)) + "&url=" + encodeURIComponent(dest), {signal: ctl.signal, headers: {"User-Agent": "Mozilla/5.0 (compatible; f0ndstore)"}});
    const j = await r.json();
    if (j && j.status === "success" && typeof j.shortenedUrl === "string" && /^https:\/\/[^\s]{6,300}$/.test(j.shortenedUrl)) return j.shortenedUrl;
  } catch (e) {} finally { clearTimeout(t); }
  throw new E("l4m", 502);
}
async function s2sShort(env, dest) {
  if (!s2sApi(env)) throw new E("s2s", 503);
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch("https://site2s.com/api?api=" + encodeURIComponent(s2sApi(env)) + "&url=" + encodeURIComponent(dest) + "&type=0", {signal: ctl.signal, headers: {"User-Agent": "Mozilla/5.0 (compatible; f0ndstore)"}});
    const j = await r.json();
    if (j && j.status === "success" && typeof j.shortenedUrl === "string" && /^https:\/\/[^\s]{6,300}$/.test(j.shortenedUrl)) return j.shortenedUrl;
  } catch (e) {} finally { clearTimeout(t); }
  throw new E("s2s", 502);
}
const hkHours = async env => { const h = parseInt(await hubGet(env, "hkhours"), 10); return h >= 1 && h <= 720 ? h : 24; };
async function adminKeyOf(env) {
  if (!env.SESSION_SECRET) return "";
  const raw = unb64u(await hmac(env, "f0nd-admin-key-v1"));
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let t = "";
  for (let i = 0; i < 12; i++) t += A[raw[i] % 36];
  return "F0ND-" + t.slice(0, 4) + "-" + t.slice(4, 8) + "-" + t.slice(8, 12);
}
async function hkValid(env, k, h, pid) {
  k = String(k || "").trim().toUpperCase();
  if (!/^F0ND(-[A-Z0-9]{4}){3}$/.test(k) || !/^[A-Za-z0-9]{8,64}$/.test(h || "")) return null;
  if (k === await adminKeyOf(env)) return {exp: Date.now() + 3650 * 86400000};
  return await env.DB.prepare("SELECT exp FROM hkey WHERE k=? AND hwid=? AND pid=? AND exp>?").bind(k, h, pid, Date.now()).first();
}
const WD_BANK = /^[\p{L}\p{N} .&'()-]{2,40}$/u;
H.wdpget = async ({env, user}) => {
  needLogin(user);
  const r = await env.DB.prepare("SELECT acc, name, bank, qr FROM wdp WHERE uid=?").bind(user.uid).first();
  return {p: r || null};
};
H.wdpset = async ({env, q, user}) => {
  needLogin(user);
  await limit(env, "wdp:" + user.uid, 20, 3600);
  const acc = str(q.acc, 30).replace(/\s/g, ""), name = str(q.name, 60).replace(/\s+/g, " "), bank = str(q.bank, 40).replace(/\s+/g, " ");
  let qr = typeof q.qr === "string" ? q.qr : "";
  if (!/^\d{6,20}$/.test(acc) || !/^[\p{L} .'-]{2,60}$/u.test(name) || !WD_BANK.test(bank)) throw new E("invalid");
  if (qr) { if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(qr) || qr.length > 720000) throw new E("invalid"); }
  else {
    const o = await env.DB.prepare("SELECT qr FROM wdp WHERE uid=?").bind(user.uid).first();
    if (!o || !o.qr) throw new E("invalid");
    qr = o.qr;
  }
  await env.DB.prepare("INSERT INTO wdp(uid, acc, name, bank, qr, ts) VALUES(?, ?, ?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET acc=excluded.acc, name=excluded.name, bank=excluded.bank, qr=excluded.qr, ts=excluded.ts").bind(user.uid, acc, name, bank, qr, Date.now()).run();
  return {ok: true};
};
H.wdreq = async ({env, q, user}) => {
  needLogin(user);
  await limit(env, "wdr:" + user.uid, 10, 3600);
  const amount = q.amount;
  if (!intIn(amount, WD_MIN, 1e12)) throw new E("wdmin", 400);
  const p = await env.DB.prepare("SELECT acc, name, bank, (qr<>'') AS hq FROM wdp WHERE uid=?").bind(user.uid).first();
  if (!p || !p.acc || !p.name || !p.bank || !p.hq) throw new E("noprof", 400);
  const pc = await env.DB.prepare("SELECT COUNT(*) AS n FROM wtx WHERE uid=? AND kind='wd' AND status='pending'").bind(user.uid).first();
  if (pc.n >= 3) throw new E("pending", 429);
  await walRow(env, user.uid);
  const now = Date.now(), id = txCode(), det = JSON.stringify({acc: p.acc, name: p.name, bank: p.bank});
  const ok = "EXISTS(SELECT 1 FROM wtx WHERE id=? AND uid=? AND kind='wd')";
  const rs = await env.DB.batch([
    env.DB.prepare("INSERT INTO wtx(id, uid, kind, method, amount, status, detail, created) SELECT ?, ?, 'wd', 'bank', ?, 'pending', ?, ? WHERE (SELECT bal FROM wallet WHERE uid=?)>=? AND COALESCE((SELECT amt FROM earn WHERE uid=?),0)>=?").bind(id, user.uid, amount, det, now, user.uid, amount, user.uid, amount),
    env.DB.prepare("UPDATE wallet SET bal=bal-? WHERE uid=? AND " + ok).bind(amount, user.uid, id, user.uid),
    env.DB.prepare("UPDATE earn SET amt=amt-? WHERE uid=? AND " + ok).bind(amount, user.uid, id, user.uid),
    env.DB.prepare("INSERT INTO nt(uid, text, created) SELECT 'ADMIN', ?, ? WHERE " + ok).bind((user.displayName || "Thành viên") + " gửi yêu cầu rút " + amount.toLocaleString("en-US").replace(/,/g, ".") + " VND", now, id, user.uid)
  ]);
  if (!rs[0].meta.changes) throw new E("notenough", 400);
  return {ok: true, id, created: now};
};
H.wdpend = async ({env, q, user}) => {
  needAdmin(user);
  const all = q.all === true || q.all === "1";
  const r = await env.DB.prepare("SELECT t.id AS id, t.uid AS uid, t.amount AS amount, t.status AS status, t.detail AS detail, t.created AS created, t.done AS done, u.display AS display, u.account_id AS account_id FROM wtx t LEFT JOIN users u ON u.uid=t.uid WHERE t.kind='wd'" + (all ? "" : " AND t.status='pending'") + " ORDER BY t.created DESC LIMIT 100").all();
  return {items: r.results.map(x => {
    let d = {};
    try { d = JSON.parse(x.detail) || {}; } catch (e) { d = {}; }
    return {id: x.id, uid: x.uid, name: x.display || "", accountId: x.account_id || "", amount: x.amount, status: x.status, created: x.created, done: x.done, acc: d.acc || "", holder: d.name || "", bank: d.bank || ""};
  })};
};
H.wdview = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 20);
  const x = await env.DB.prepare("SELECT t.uid AS uid, t.amount AS amount, t.status AS status, t.detail AS detail, t.created AS created, t.done AS done, u.display AS display, u.account_id AS account_id, p.qr AS qr, CAST(COALESCE(w.bal, 0) AS TEXT) AS vnd FROM wtx t LEFT JOIN users u ON u.uid=t.uid LEFT JOIN wdp p ON p.uid=t.uid LEFT JOIN wallet w ON w.uid=t.uid WHERE t.id=? AND t.kind='wd'").bind(id).first();
  if (!x) throw new E("notfound", 404);
  let d = {};
  try { d = JSON.parse(x.detail) || {}; } catch (e) { d = {}; }
  return {id, uid: x.uid, name: x.display || "", accountId: x.account_id || "", amount: x.amount, status: x.status, created: x.created, done: x.done, acc: d.acc || "", holder: d.name || "", bank: d.bank || "", qr: x.qr || "", vnd: nv(x.vnd)};
};
H.wdproc = async ({env, q, user}) => {
  needAdmin(user);
  const id = str(q.id, 20);
  if (!/^NT[A-Z0-9]{8}$/.test(id) || typeof q.ok !== "boolean") throw new E("invalid");
  const ok = q.ok, now = Date.now(), proc = rid(8), status = ok ? "done" : "rejected", proof = "id=? AND proc=?";
  const st = [env.DB.prepare("UPDATE wtx SET status=?, done=?, proc=? WHERE id=? AND kind='wd' AND status='pending'").bind(status, now, proc, id)];
  if (!ok) st.push(
    env.DB.prepare("INSERT OR IGNORE INTO wallet(uid) SELECT uid FROM wtx WHERE " + proof).bind(id, proc),
    env.DB.prepare("UPDATE wallet SET bal=bal+(SELECT amount FROM wtx WHERE " + proof + ") WHERE uid=(SELECT uid FROM wtx WHERE " + proof + ")").bind(id, proc, id, proc),
    env.DB.prepare("INSERT OR IGNORE INTO earn(uid, amt) SELECT uid, 0 FROM wtx WHERE " + proof).bind(id, proc),
    env.DB.prepare("UPDATE earn SET amt=amt+(SELECT amount FROM wtx WHERE " + proof + ") WHERE uid=(SELECT uid FROM wtx WHERE " + proof + ")").bind(id, proc, id, proc)
  );
  st.push(env.DB.prepare("INSERT INTO nt(uid, text, created) SELECT uid, ?, ? FROM wtx WHERE " + proof).bind(ok ? "Yêu cầu rút tiền " + id + " đã được duyệt, tiền đã được chuyển vào tài khoản ngân hàng của bạn." : "Yêu cầu rút tiền " + id + " đã bị từ chối, số tiền đã được hoàn lại vào số dư của bạn.", now, id, proc));
  const rs = await env.DB.batch(st);
  if (!rs[0].meta.changes) throw new E("done", 409);
  return {ok: true, status};
};
function psSlug(name) {
  let s = String(name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d");
  s = s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24);
  return s || "user";
}
function ghRawUrl(s) {
  s = String(s || "").trim();
  let u;
  try { u = new URL(s); } catch (e) { return ""; }
  if (u.protocol !== "https:" || s.length > 600) return "";
  if (u.hostname === "raw.githubusercontent.com" || u.hostname === "gist.githubusercontent.com") return u.href;
  if (u.hostname === "github.com") {
    const m = /^\/([^\/]+)\/([^\/]+)\/blob\/([^\/]+)\/(.+)$/.exec(u.pathname);
    if (m) return "https://raw.githubusercontent.com/" + m[1] + "/" + m[2] + "/" + m[3] + "/" + m[4];
  }
  return "";
}
function hubcookSlug(name) {
  let s = String(name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d");
  s = s.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 12);
  return s || "hub";
}
const psTicket = async (env, code, ts) => (await hmac(env, "ps|" + code + "|" + ts)).slice(0, 32);
H.psmine = async ({env, user}) => {
  needLogin(user);
  const r = await env.DB.prepare("SELECT code, slug, title, src, obf, created, hits FROM pscr WHERE uid=? ORDER BY created DESC LIMIT 100").bind(user.uid).all();
  const items = (r.results || []).map(x => ({code: x.code, slug: x.slug, title: x.title, src: x.src, obf: !!x.obf, created: x.created, hits: x.hits, url: siteUrl(env) + "/" + x.slug + "/" + x.code}));
  const cn = await env.DB.prepare("SELECT bal FROM coinw WHERE uid=?").bind(user.uid).first();
  const wl = await env.DB.prepare("SELECT bal FROM wallet WHERE uid=?").bind(user.uid).first();
  return {items, cost: PS_COST, max: PS_SRC_MAX, vndCost: PS_VND_COST, bal: cn ? cn.bal : 0, vnd: wl ? nv(wl.bal) : 0};
};
H.psprotect = async ({env, user, q}) => {
  needLogin(user);
  await limit(env, "ps:" + user.uid, 20, 3600);
  const title = str(q.title, 60) || "Script khong ten";
  const src = ghRawUrl(typeof q.src === "string" ? q.src : "");
  if (!src) throw new E("psgh", 400);
  let ghLen = 0;
  try {
    const gr = await fetch(src, {headers: {"User-Agent": "f0nd-store"}});
    if (!gr.ok) throw 0;
    ghLen = (await gr.text()).length;
  } catch (e) { throw new E("psghfetch", 400); }
  if (ghLen > PS_SRC_MAX) throw new E("pstoobig", 413);
  const obf = q.obf ? 1 : 0;
  const slug = psSlug(user.username || user.name || user.email || user.uid);
  const code = rndId(24);
  const now = Date.now();
  let paidVia = "coin";
  let u = await env.DB.prepare("UPDATE coinw SET bal=bal-? WHERE uid=? AND bal>=?").bind(PS_COST, user.uid, PS_COST).run();
  if (!u.meta || u.meta.changes !== 1) {
    paidVia = "vnd";
    u = await env.DB.prepare("UPDATE wallet SET bal=bal-? WHERE uid=? AND bal>=?").bind(PS_VND_COST, user.uid, PS_VND_COST).run();
    if (!u.meta || u.meta.changes !== 1) throw new E("pscoin", 402);
  }
  try {
    await env.DB.prepare("INSERT INTO pscr(code, uid, slug, title, src, obf, created, hits) VALUES(?, ?, ?, ?, ?, ?, ?, 0)").bind(code, user.uid, slug, title, src, obf, now).run();
  } catch (e) {
    if (paidVia === "coin") await env.DB.prepare("INSERT INTO coinw(uid, bal) VALUES(?, ?) ON CONFLICT(uid) DO UPDATE SET bal=bal+excluded.bal").bind(user.uid, PS_COST).run();
    else await env.DB.prepare("UPDATE wallet SET bal=bal+? WHERE uid=?").bind(PS_VND_COST, user.uid).run();
    throw e;
  }
  const b = await env.DB.prepare("SELECT bal FROM coinw WHERE uid=?").bind(user.uid).first();
  const wl = await env.DB.prepare("SELECT bal FROM wallet WHERE uid=?").bind(user.uid).first();
  return {ok: true, code, slug, url: siteUrl(env) + "/" + slug + "/" + code, bal: b ? b.bal : 0, vnd: wl ? nv(wl.bal) : 0, paidVia};
};
H.psdel = async ({env, user, q}) => {
  needLogin(user);
  const code = str(q.code, 32);
  if (!code) throw new E("pscode", 400);
  const r = await env.DB.prepare("DELETE FROM pscr WHERE code=? AND uid=?").bind(code, user.uid).run();
  if (!r.meta || r.meta.changes !== 1) throw new E("notfound", 404);
  return {ok: true};
};
function hcNorm(s) {
  s = String(s || "").trim();
  const m = /loadstring\s*\(\s*game\s*:\s*HttpGet\s*\(\s*(["'])(https?:\/\/[^"']+)\1/i.exec(s);
  if (m) return s;
  if (/^https?:\/\//i.test(s) && !/\s/.test(s)) return 'loadstring(game:HttpGet("' + s + '"))()';
  return s;
}
H.hccook = async ({env, user, q}) => {
  needAdmin(user);
  const name = str(q.name, HC_NAME_MAX);
  if (!name) throw new E("hcname", 400);
  const srcRaw = typeof q.src === "string" ? q.src.trim() : "";
  if (!srcRaw) throw new E("hcsrc", 400);
  if (srcRaw.length > PS_SRC_MAX) throw new E("pstoobig", 413);
  const src = hcNorm(srcRaw);
  const dich = q.dich ? 1 : 0;
  let id = rndHex(16);
  while (await env.DB.prepare("SELECT 1 FROM hubcook WHERE id=?").bind(id).first()) id = rndHex(16);
  const now = Date.now();
  await env.DB.prepare("INSERT INTO hubcook(id, uid, name, src, created, hits, dich) VALUES(?, ?, ?, ?, ?, 0, ?)").bind(id, user.uid, name, src, now, dich).run();
  return {ok: true, id, name, dich: !!dich, url: siteUrl(env) + "/api-hub/" + id + ".lua"};
};
H.hclist = async ({env, user}) => {
  needAdmin(user);
  const r = await env.DB.prepare("SELECT id, name, src, created, hits, dich FROM hubcook ORDER BY created DESC LIMIT 300").all();
  const items = (r.results || []).map(x => ({id: x.id, name: x.name, src: x.src, created: x.created, hits: x.hits, dich: !!x.dich, url: siteUrl(env) + "/api-hub/" + x.id + ".lua"}));
  return {items};
};
H.hcedit = async ({env, user, q}) => {
  needAdmin(user);
  const id = str(q.id, 32);
  if (!id) throw new E("hcid", 400);
  const row = await env.DB.prepare("SELECT id FROM hubcook WHERE id=?").bind(id).first();
  if (!row) throw new E("notfound", 404);
  const sets = [], bind = [];
  if (typeof q.name === "string" && q.name.trim()) { sets.push("name=?"); bind.push(str(q.name, HC_NAME_MAX)); }
  if (typeof q.src === "string" && q.src.trim()) {
    if (q.src.trim().length > PS_SRC_MAX) throw new E("pstoobig", 413);
    sets.push("src=?"); bind.push(hcNorm(q.src.trim()));
  }
  if (typeof q.dich !== "undefined") { sets.push("dich=?"); bind.push(q.dich ? 1 : 0); }
  if (!sets.length) return {ok: true};
  bind.push(id);
  await env.DB.prepare("UPDATE hubcook SET " + sets.join(", ") + " WHERE id=?").bind(...bind).run();
  return {ok: true};
};
H.hcdel = async ({env, user, q}) => {
  needAdmin(user);
  const id = str(q.id, 32);
  if (!id) throw new E("hcid", 400);
  await env.DB.prepare("DELETE FROM hubcook WHERE id=?").bind(id).run();
  return {ok: true};
};
H.adminkey = async ({env, user}) => {
  needAdmin(user);
  return {ok: true, k: await adminKeyOf(env)};
};
H.coininfo = async ({env, user, ip}) => {
  needLogin(user);
  const now = Date.now();
  const bal = await env.DB.prepare("SELECT bal FROM coinw WHERE uid=?").bind(user.uid).first();
  const ts = await coinUsed(env, user.uid, await ipHash(env, ip), now);
  const t2 = await coinUsed(env, user.uid, await ipHash(env, ip), now, "s2s");
  const hk = await env.DB.prepare("SELECT k, pid, exp FROM hkey WHERE uid=? AND exp>? ORDER BY exp DESC LIMIT 1").bind(user.uid, now).first();
  const cp = await env.DB.prepare("SELECT exp FROM cps WHERE uid=? AND exp>?").bind(user.uid, now).first();
  const wl = await env.DB.prepare("SELECT CAST(bal AS TEXT) AS bal FROM wallet WHERE uid=?").bind(user.uid).first();
  const er = await env.DB.prepare("SELECT amt FROM earn WHERE uid=?").bind(user.uid).first();
  const wp = await env.DB.prepare("SELECT (acc<>'' AND name<>'' AND bank<>'' AND qr<>'') AS ok FROM wdp WHERE uid=?").bind(user.uid).first();
  const wn = await env.DB.prepare("SELECT COUNT(*) AS n FROM wtx WHERE uid=? AND kind='wd' AND status='pending'").bind(user.uid).first();
  return {vnd: wl ? nv(wl.bal) : 0, earn: er ? er.amt : 0, money: COIN_MONEY, wdmin: WD_MIN, prof: !!(wp && wp.ok), wdp: wn.n, bal: bal ? bal.bal : 0, done: ts.length, lim: COIN_LIM, rw: COIN_RW, wait: ts.length >= COIN_LIM ? Math.max(0, ts[0] + 86400000 - now) : 0, hk: hk || null, cps: cp ? cp.exp : 0, now, s2: {done: t2.length, lim: COIN_LIM, rw: COIN_RW, money: S2S_MONEY, wait: t2.length >= COIN_LIM ? Math.max(0, t2[0] + 86400000 - now) : 0}};
};
H.coinstart = async ({env, user, ip}) => {
  needLogin(user);
  await limit(env, "cs:" + user.uid, 10, 3600);
  const now = Date.now();
  if ((await coinUsed(env, user.uid, await ipHash(env, ip), now)).length >= COIN_LIM) throw new E("coinlim", 429);
  const code = rndId(24);
  const url = await l4mShort(env, siteUrl(env) + "/?tab=coin&reward=" + code);
  await env.DB.batch([
    env.DB.prepare("UPDATE clnk SET status='void' WHERE uid=? AND kind='coin' AND status='pending'").bind(user.uid),
    env.DB.prepare("DELETE FROM clnk WHERE created<?").bind(now - 3 * 86400000),
    env.DB.prepare("INSERT INTO clnk(code, uid, kind, hwid, pid, created, ts, status) VALUES(?, ?, 'coin', '', '', ?, 0, 'pending')").bind(code, user.uid, now)
  ]);
  return {ok: true, url};
};
H.coinclaim = async ({env, q, user, ip}) => {
  needLogin(user);
  await limit(env, "cc:" + user.uid, 30, 3600);
  const code = typeof q.code === "string" ? q.code : "";
  if (!/^[A-Za-z0-9]{24}$/.test(code)) return {ok: false};
  const now = Date.now();
  const r = await env.DB.prepare("SELECT uid, created, status FROM clnk WHERE code=? AND kind='coin'").bind(code).first();
  if (!r || r.uid !== user.uid || r.status !== "pending" || now - r.created < COIN_MIN || now - r.created > 6 * 3600000) return {ok: false};
  const iph = await ipHash(env, ip);
  if ((await coinUsed(env, user.uid, iph, now)).length >= COIN_LIM) return {ok: false, lim: true};
  const u = await env.DB.prepare("UPDATE clnk SET status='done', ts=?, hwid=? WHERE code=? AND uid=? AND status='pending'").bind(now, iph, code, user.uid).run();
  if (!u.meta || u.meta.changes !== 1) return {ok: false};
  await env.DB.batch([
    env.DB.prepare("INSERT INTO coinw(uid, bal) VALUES(?, ?) ON CONFLICT(uid) DO UPDATE SET bal=bal+excluded.bal").bind(user.uid, COIN_RW),
    env.DB.prepare("INSERT OR IGNORE INTO wallet(uid) VALUES(?)").bind(user.uid),
    env.DB.prepare("UPDATE wallet SET bal=bal+? WHERE uid=?").bind(COIN_MONEY, user.uid),
    env.DB.prepare("INSERT INTO earn(uid, amt) VALUES(?, ?) ON CONFLICT(uid) DO UPDATE SET amt=amt+excluded.amt").bind(user.uid, COIN_MONEY),
    env.DB.prepare("INSERT INTO wtx(id, uid, kind, method, amount, status, detail, created, done) VALUES(?, ?, 'link', 'link4m', ?, 'done', '{}', ?, ?)").bind(txCode(), user.uid, COIN_MONEY, now, now)
  ]);
  const b = await env.DB.prepare("SELECT bal FROM coinw WHERE uid=?").bind(user.uid).first();
  return {ok: true, add: COIN_RW, money: COIN_MONEY, bal: b ? b.bal : COIN_RW};
};
H.s2sstart = async ({env, user, ip}) => {
  needLogin(user);
  await limit(env, "s2s:" + user.uid, 10, 3600);
  const now = Date.now();
  if ((await coinUsed(env, user.uid, await ipHash(env, ip), now, "s2s")).length >= COIN_LIM) throw new E("coinlim", 429);
  const code = rndId(24);
  const url = await s2sShort(env, siteUrl(env) + "/?tab=coin&reward2=" + code);
  await env.DB.batch([
    env.DB.prepare("UPDATE clnk SET status='void' WHERE uid=? AND kind='s2s' AND status='pending'").bind(user.uid),
    env.DB.prepare("INSERT INTO clnk(code, uid, kind, hwid, pid, created, ts, status) VALUES(?, ?, 's2s', '', '', ?, 0, 'pending')").bind(code, user.uid, now)
  ]);
  return {ok: true, url};
};
H.s2sclaim = async ({env, q, user, ip}) => {
  needLogin(user);
  await limit(env, "s2c:" + user.uid, 30, 3600);
  const code = typeof q.code === "string" ? q.code : "";
  if (!/^[A-Za-z0-9]{24}$/.test(code)) return {ok: false};
  const now = Date.now();
  const r = await env.DB.prepare("SELECT uid, created, status FROM clnk WHERE code=? AND kind='s2s'").bind(code).first();
  if (!r || r.uid !== user.uid || r.status !== "pending" || now - r.created < COIN_MIN || now - r.created > 6 * 3600000) return {ok: false};
  const iph = await ipHash(env, ip);
  if ((await coinUsed(env, user.uid, iph, now, "s2s")).length >= COIN_LIM) return {ok: false, lim: true};
  const u = await env.DB.prepare("UPDATE clnk SET status='done', ts=?, hwid=? WHERE code=? AND uid=? AND status='pending'").bind(now, iph, code, user.uid).run();
  if (!u.meta || u.meta.changes !== 1) return {ok: false};
  await env.DB.batch([
    env.DB.prepare("INSERT INTO coinw(uid, bal) VALUES(?, ?) ON CONFLICT(uid) DO UPDATE SET bal=bal+excluded.bal").bind(user.uid, COIN_RW),
    env.DB.prepare("INSERT OR IGNORE INTO wallet(uid) VALUES(?)").bind(user.uid),
    env.DB.prepare("UPDATE wallet SET bal=bal+? WHERE uid=?").bind(S2S_MONEY, user.uid),
    env.DB.prepare("INSERT INTO earn(uid, amt) VALUES(?, ?) ON CONFLICT(uid) DO UPDATE SET amt=amt+excluded.amt").bind(user.uid, S2S_MONEY),
    env.DB.prepare("INSERT INTO wtx(id, uid, kind, method, amount, status, detail, created, done) VALUES(?, ?, 'link', 'site2s', ?, 'done', '{}', ?, ?)").bind(txCode(), user.uid, S2S_MONEY, now, now)
  ]);
  const b = await env.DB.prepare("SELECT bal FROM coinw WHERE uid=?").bind(user.uid).first();
  return {ok: true, add: COIN_RW, money: S2S_MONEY, bal: b ? b.bal : COIN_RW};
};
H.hkclaim = async ({env, q, user, ip}) => {
  needLogin(user);
  await limit(env, "kc:" + user.uid, 30, 3600);
  const code = typeof q.code === "string" ? q.code : "";
  if (!/^[A-Za-z0-9]{24}$/.test(code)) return {ok: false};
  const now = Date.now();
  const r = await env.DB.prepare("SELECT hwid, pid, created, status FROM clnk WHERE code=? AND kind='key'").bind(code).first();
  if (!r || r.status !== "pending" || now - r.created < COIN_MIN || now - r.created > 6 * 3600000) return {ok: false};
  const iph = await ipHash(env, ip);
  if ((await coinUsed(env, user.uid, iph, now)).length >= COIN_LIM) return {ok: false, lim: true};
  const u = await env.DB.prepare("UPDATE clnk SET status='done', ts=?, uid=?, hwid=? WHERE code=? AND status='pending'").bind(now, user.uid, iph, code).run();
  if (!u.meta || u.meta.changes !== 1) return {ok: false};
  const hrs = (r.pid === "main" || r.pid === "fond") ? await hkHours(env) : HC_HOURS;
  const k = rndKey(), exp = now + hrs * 3600000;
  await env.DB.batch([
    env.DB.prepare("INSERT INTO hkey(k, uid, hwid, pid, exp, created) VALUES(?, ?, ?, ?, ?, ?)").bind(k, user.uid, r.hwid, r.pid, exp, now),
    env.DB.prepare("DELETE FROM hkey WHERE exp<?").bind(now - 86400000)
  ]);
  return {ok: true, k, pid: r.pid, exp};
};
H.cpbuy = async ({env, user}) => {
  needLogin(user);
  if (user.admin) return {ok: true, exp: Date.now() + 12 * 3600000, paid: 0};
  if (!env.FNET_SECRET || !(await fnetUrl(env) || env.FNET_URL)) throw new E("fpoff", 503);
  await limit(env, "cp:" + user.uid, 20, 3600);
  const now = Date.now();
  const c = await env.DB.prepare("SELECT exp FROM cps WHERE uid=? AND exp>?").bind(user.uid, now).first();
  if (c) return {ok: true, exp: c.exp, paid: 0};
  const u = await env.DB.prepare("UPDATE coinw SET bal=bal-? WHERE uid=? AND bal>=?").bind(CP_COST, user.uid, CP_COST).run();
  if (!u.meta || u.meta.changes !== 1) throw new E("nocoin", 402);
  const exp = now + CP_MS;
  await env.DB.prepare("INSERT INTO cps(uid, exp) VALUES(?, ?) ON CONFLICT(uid) DO UPDATE SET exp=excluded.exp").bind(user.uid, exp).run();
  return {ok: true, exp, paid: CP_COST};
};

const HK_GATE = [
'local APIS={"@API@","@ALT@"} local PID="@PID@"',
'local env=(getgenv and getgenv()) or _G',
'local HS=game:GetService("HttpService")',
'local function hwid() local id',
' pcall(function() if gethwid then id=gethwid() end end)',
' if not id or id=="" then pcall(function() id=game:GetService("RbxAnalyticsService"):GetClientId() end) end',
' if not id or id=="" then pcall(function() if isfile and isfile("f0nd_id.txt") then id=readfile("f0nd_id.txt") else id=HS:GenerateGUID(false) if writefile then writefile("f0nd_id.txt",id) end end end) end',
' id=tostring(id or "nohwid"):gsub("[^%w]","")',
' if #id<8 then id=id..string.rep("0",8-#id) end',
' return id:sub(1,64) end',
'local function get(u)',
' local ok,r=pcall(function() return game:HttpGet(u,true) end)',
' if ok and type(r)=="string" and #r>0 then return r end',
' local q=(syn and syn.request) or request or http_request or (http and http.request)',
' if q then local o,x=pcall(q,{Url=u,Method="GET"}) if o and type(x)=="table" and type(x.Body)=="string" then return x.Body end end',
'end',
'local function json(path) for _,a in ipairs(APIS) do if a~="" then local r=get(a..path) if r then local ok,d=pcall(function() return HS:JSONDecode(r) end) if ok and type(d)=="table" then return d end end end end end',
'local H=hwid()',
'local FILE="f0nd_key_"..PID..".txt"',
'local function check(k) local d=json("/hk/check?p="..PID.."&h="..H.."&k="..HS:UrlEncode(k)) if d and d.ok==true then return true,d.exp end return false end',
'local S=env.__f0nd_hk',
'if S and S.p==PID and S.h==H and S.k and S.exp and S.exp/1000>os.time() then return S.k,H,S.exp end',
'local function accept(k,exp) env.__f0nd_hk={k=k,h=H,p=PID,exp=exp} pcall(function() if writefile then writefile(FILE,k) end end) return k,H,exp end',
'local badpre=false',
'do local UK=env.Key if type(UK)=="string" then UK=UK:gsub("%s",""):gsub(string.char(34),"") if #UK>=8 then local ok,exp=check(UK) if ok then return accept(UK,exp) end badpre=true end end end',
'pcall(function() if isfile and isfile(FILE) then local sk=readfile(FILE) if type(sk)=="string" and #sk>8 then sk=sk:gsub("%s","") local ok,exp=check(sk) if ok then env.__f0nd_saved={sk,exp} end end end end)',
'if env.__f0nd_saved then local s=env.__f0nd_saved env.__f0nd_saved=nil return accept(s[1],s[2]) end',
'local result,fin',
'local ev=Instance.new("BindableEvent")',
'local sg=Instance.new("ScreenGui") sg.Name="f0ndKeyGate" sg.ResetOnSpawn=false sg.IgnoreGuiInset=true sg.DisplayOrder=999999',
'pcall(function() sg.Parent=(gethui and gethui()) or game:GetService("CoreGui") end)',
'if not sg.Parent then sg.Parent=game:GetService("Players").LocalPlayer:WaitForChild("PlayerGui") end',
'local function mk(c,p,par) local o=Instance.new(c) for k,v in pairs(p) do o[k]=v end o.Parent=par return o end',
'local function rd(o,r) mk("UICorner",{CornerRadius=UDim.new(0,r)},o) end',
'local dim=mk("Frame",{Size=UDim2.fromScale(1,1),BackgroundColor3=Color3.new(0,0,0),BackgroundTransparency=0.45,BorderSizePixel=0,Active=true},sg)',
'local f=mk("Frame",{AnchorPoint=Vector2.new(0.5,0.5),Position=UDim2.fromScale(0.5,0.5),Size=UDim2.fromOffset(340,268),BackgroundColor3=Color3.fromRGB(19,20,30),BorderSizePixel=0,ClipsDescendants=true},sg) rd(f,16)',
'local sc=mk("UIScale",{Scale=0.8},f)',
'mk("UIStroke",{Color=Color3.fromRGB(96,126,255),Transparency=0.55,Thickness=1},f)',
'local tb=mk("Frame",{Size=UDim2.new(1,0,0,40),BackgroundTransparency=1,Active=true},f)',
'mk("TextLabel",{BackgroundTransparency=1,Size=UDim2.fromScale(1,1),Text="f0nd Hub - Nhập Key",TextColor3=Color3.new(1,1,1),Font=Enum.Font.GothamBold,TextSize=15},tb)',
'local function dot(x,c) local b=mk("TextButton",{Position=UDim2.fromOffset(x,14),Size=UDim2.fromOffset(13,13),BackgroundColor3=c,BorderSizePixel=0,Text="",AutoButtonColor=false,ZIndex=3},tb) mk("UICorner",{CornerRadius=UDim.new(1,0)},b) return b end',
'local rb,yb,grb=dot(14,Color3.fromRGB(255,95,86)),dot(34,Color3.fromRGB(255,189,46)),dot(54,Color3.fromRGB(39,201,63))',
'local body=mk("Frame",{Position=UDim2.fromOffset(0,40),Size=UDim2.new(1,0,1,-40),BackgroundTransparency=1},f)',
'mk("TextLabel",{BackgroundTransparency=1,Position=UDim2.fromOffset(18,6),Size=UDim2.new(1,-36,0,32),Text="Bấm Lấy Key, vượt link rồi dán key vào đây. Mỗi key dùng cho 1 thiết bị.",TextColor3=Color3.fromRGB(150,160,190),Font=Enum.Font.Gotham,TextSize=12,TextWrapped=true,TextXAlignment=Enum.TextXAlignment.Left,TextYAlignment=Enum.TextYAlignment.Top},body)',
'local box=mk("TextBox",{Position=UDim2.fromOffset(18,46),Size=UDim2.new(1,-36,0,40),BackgroundColor3=Color3.fromRGB(28,30,44),BorderSizePixel=0,Text="",PlaceholderText="Dán key vào đây",PlaceholderColor3=Color3.fromRGB(110,118,145),TextColor3=Color3.new(1,1,1),Font=Enum.Font.GothamMedium,TextSize=14,ClearTextOnFocus=false},body) rd(box,10)',
'local gb=mk("TextButton",{Position=UDim2.fromOffset(18,96),Size=UDim2.new(0.5,-23,0,40),BackgroundColor3=Color3.fromRGB(40,44,64),BorderSizePixel=0,Text="Lấy Key",TextColor3=Color3.new(1,1,1),Font=Enum.Font.GothamBold,TextSize=14,AutoButtonColor=true},body) rd(gb,10)',
'local cb=mk("TextButton",{AnchorPoint=Vector2.new(1,0),Position=UDim2.new(1,-18,0,96),Size=UDim2.new(0.5,-23,0,40),BackgroundColor3=Color3.fromRGB(96,126,255),BorderSizePixel=0,Text="Tiếp tục",TextColor3=Color3.new(1,1,1),Font=Enum.Font.GothamBold,TextSize=14,AutoButtonColor=true},body) rd(cb,10)',
'local eb=mk("TextButton",{Position=UDim2.fromOffset(18,140),Size=UDim2.new(1,-36,0,28),BackgroundColor3=Color3.fromRGB(28,30,44),BorderSizePixel=0,Text="Link lỗi? Bấm thử cách khác",TextColor3=Color3.fromRGB(150,170,255),Font=Enum.Font.GothamMedium,TextSize=12,AutoButtonColor=true},body) rd(eb,8)',
'local st=mk("TextLabel",{BackgroundTransparency=1,Position=UDim2.fromOffset(18,172),Size=UDim2.new(1,-36,0,46),Text="",TextColor3=Color3.fromRGB(150,160,190),Font=Enum.Font.Gotham,TextSize=12,TextWrapped=true,TextXAlignment=Enum.TextXAlignment.Left,TextYAlignment=Enum.TextYAlignment.Top},body)',
'local function say(t,c) st.Text=t st.TextColor3=c or Color3.fromRGB(150,160,190) end',
'local OK,BAD=Color3.fromRGB(120,255,190),Color3.fromRGB(255,130,140)',
'if badpre then say("Key trong script không đúng, đã hết hạn hoặc thuộc thiết bị khác.",BAD) end',
'local busy=false',
'gb.Activated:Connect(function() if busy then return end busy=true say("Đang tạo liên kết...") ',
' local d=json("/hk/link?p="..PID.."&h="..H)',
' if d and d.ok and d.url then local c=false pcall(function() if setclipboard then setclipboard(d.url) c=true elseif toclipboard then toclipboard(d.url) c=true end end)',
'  if c then say("Đã sao chép link! Dán vào trình duyệt, vượt link rồi quay lại web để lấy key.",OK) else box.Text=d.url say("Executor không hỗ trợ sao chép - link đã hiện trong ô, hãy tự sao chép.",OK) end',
' elseif d and d.e=="coinlim" then say("Đã hết lượt vượt link trong 24 giờ (tối đa 2 lượt/IP, tính chung với kiếm coin), hãy thử lại sau.",BAD)',
' elseif d and d.e=="rate" then say("Bạn thao tác quá nhanh, vui lòng thử lại sau.",BAD)',
' else say("Không tạo được liên kết, hãy thử lại.",BAD) end busy=false end)',
'eb.Activated:Connect(function() if busy then return end busy=true say("Đang tạo liên kết khác...") ',
' local d=json("/hk/link2?p="..PID.."&h="..H)',
' if d and d.ok and d.url then local c=false pcall(function() if setclipboard then setclipboard(d.url) c=true elseif toclipboard then toclipboard(d.url) c=true end end)',
'  if c then say("Đã sao chép link khác! Dán vào trình duyệt, vượt link rồi quay lại web để lấy key.",OK) else box.Text=d.url say("Executor không hỗ trợ sao chép - link đã hiện trong ô, hãy tự sao chép.",OK) end',
' elseif d and d.e=="coinlim" then say("Đã hết lượt vượt link trong 24 giờ (tối đa 2 lượt/IP, tính chung với kiếm coin), hãy thử lại sau.",BAD)',
' elseif d and d.e=="rate" then say("Bạn thao tác quá nhanh, vui lòng thử lại sau.",BAD)',
' else say("Không tạo được liên kết, hãy thử lại.",BAD) end busy=false end)',
'cb.Activated:Connect(function() if busy then return end local k=box.Text:gsub("%s","") if #k<8 then say("Hãy dán key vào ô trước.",BAD) return end busy=true say("Đang xác nhận key...")',
' local ok,exp=check(k) busy=false',
' if ok then result={k,exp} fin() else say("Key không đúng, đã hết hạn hoặc thuộc thiết bị khác.",BAD) end end)',
'local TW=game:GetService("TweenService") local UIS=game:GetService("UserInputService")',
'local function tw(o,t,pr,sty) pcall(function() TW:Create(o,TweenInfo.new(t,sty or Enum.EasingStyle.Quint,Enum.EasingDirection.Out),pr):Play() end) end',
'tw(sc,0.3,{Scale=1},Enum.EasingStyle.Back)',
'local mini,big=false,false',
'local fin_ fin=function() if fin_ then return end fin_=true ev:Fire() end',
'rb.Activated:Connect(function() result=nil fin() end)',
'yb.Activated:Connect(function() mini=not mini if mini then body.Visible=false tw(f,0.25,{Size=UDim2.fromOffset(340,40)}) else tw(f,0.25,{Size=UDim2.fromOffset(340,268)}) task.delay(0.12,function() if not mini then body.Visible=true end end) end end)',
'grb.Activated:Connect(function() if mini then return end big=not big tw(sc,0.25,{Scale=big and 1.25 or 1}) end)',
'local drag,ds,sp=false',
'tb.InputBegan:Connect(function(i) if i.UserInputType==Enum.UserInputType.MouseButton1 or i.UserInputType==Enum.UserInputType.Touch then drag=true ds=i.Position sp=f.Position end end)',
'local cn1=UIS.InputChanged:Connect(function(i) if drag and (i.UserInputType==Enum.UserInputType.MouseMovement or i.UserInputType==Enum.UserInputType.Touch) then local d=i.Position-ds f.Position=UDim2.new(sp.X.Scale,sp.X.Offset+d.X,sp.Y.Scale,sp.Y.Offset+d.Y) end end)',
'local cn2=UIS.InputEnded:Connect(function(i) if i.UserInputType==Enum.UserInputType.MouseButton1 or i.UserInputType==Enum.UserInputType.Touch then drag=false end end)',
'ev.Event:Wait()',
'pcall(function() cn1:Disconnect() cn2:Disconnect() end)',
'pcall(function() sg:Destroy() end)',
'if result then return accept(result[1],result[2]) end',
'return nil'
].join("\n");
const hkGate = (pid, api, alt) => HK_GATE.split("@API@").join(api).split("@ALT@").join(alt || "").split("@PID@").join(pid);
async function hkRoute(req, env) {
  const u = new URL(req.url);
  const hd = {"Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*"};
  const out = (o, s) => new Response(JSON.stringify(o), {status: s || 200, headers: hd});
  const p = u.searchParams.get("p") || "", pid = p === "main" || p === "fond" || p === "hc" ? p : "";
  if (u.pathname === "/hk/gate.lua") {
    if (!pid) return out({ok: false}, 400);
    return new Response("return (function()\n" + hkGate(pid, u.origin) + "\nend)()", {headers: {"Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store"}});
  }
  const h = u.searchParams.get("h") || "";
  if (!pid || !/^[A-Za-z0-9]{8,64}$/.test(h)) return out({ok: false, e: "invalid"}, 400);
  try {
    if (u.pathname === "/hk/link") {
      const ip = req.headers.get("CF-Connecting-IP") || "0";
      await limit(env, "hl:" + h, 4, 3600);
      await limit(env, "hi:" + await ipHash(env, ip), 12, 3600);
      if ((await coinUsed(env, "", await ipHash(env, ip), Date.now())).length >= COIN_LIM) throw new E("coinlim", 429);
      const code = rndId(24), url = await l4mShort(env, siteUrl(env) + "/?tab=coin&hkey=" + code);
      await env.DB.prepare("INSERT INTO clnk(code, uid, kind, hwid, pid, created, ts, status) VALUES(?, '', 'key', ?, ?, ?, 0, 'pending')").bind(code, h, pid, Date.now()).run();
      return out({ok: true, url});
    }
    if (u.pathname === "/hk/link2") {
      const ip = req.headers.get("CF-Connecting-IP") || "0";
      await limit(env, "hl2:" + h, 4, 3600);
      await limit(env, "hi:" + await ipHash(env, ip), 12, 3600);
      if ((await coinUsed(env, "", await ipHash(env, ip), Date.now())).length >= COIN_LIM) throw new E("coinlim", 429);
      const code = rndId(24), url = await s2sShort(env, siteUrl(env) + "/?tab=coin&hkey=" + code);
      await env.DB.prepare("INSERT INTO clnk(code, uid, kind, hwid, pid, created, ts, status) VALUES(?, '', 'key', ?, ?, ?, 0, 'pending')").bind(code, h, pid, Date.now()).run();
      return out({ok: true, url});
    }
    if (u.pathname === "/hk/check") {
      await limit(env, "hc:" + h, 40, 3600);
      const r = await hkValid(env, u.searchParams.get("k"), h, pid);
      return out(r ? {ok: true, exp: r.exp} : {ok: false});
    }
  } catch (e) {
    if (e instanceof E) return out({ok: false, e: e.code}, e.status || 400);
    return out({ok: false, e: "err"}, 500);
  }
  return out({ok: false}, 404);
}

H.hubget = async ({env, q, user}) => {
  needAdmin(user);
  const o = await hubView(env, !!q.tpl);
  if (typeof q.src === "string" && /^[a-z0-9]{6,12}$/.test(q.src)) o.src = await hubGet(env, "hsrc_" + q.src) || "";
  return o;
};
H.hubset = async ({env, q, user}) => {
  needAdmin(user);
  const op = q.op;
  if (op === "save") {
    const e = q.e;
    if (!e || typeof e !== "object") throw new E("invalid");
    const ten = String(e.ten || "").trim(), tab = String(e.tab || "").trim(), ls = String(e.loadstring || "").trim();
    const vitri = Number(e.vitri);
    const ents = await hubEnts(env);
    const id0 = typeof e.id === "string" && /^[a-z0-9]{6,12}$/.test(e.id) ? e.id : "";
    const i = id0 ? ents.findIndex(x => x.id === id0) : -1;
    const hasSrc = typeof q.src === "string" && q.src.trim() !== "";
    const own = e.own === true;
    if (hasSrc && q.src.length > 900000) throw new E("invalid", 400);
    if (!ten || ten.length > 80 || !tab || tab.length > 60 || !Number.isInteger(vitri) || vitri < -9999 || vitri > 9999) throw new E("invalid");
    if (own ? !(hasSrc || (i >= 0 && ents[i].own)) : (!ls || ls.length > 3000)) throw new E("invalid");
    const row = {id: id0, ten, vitri, loadstring: own ? "" : ls, dich: e.dich === true, tab};
    if (own) row.own = true;
    if (e.sandbox === false) row.sandbox = false;
    if (i >= 0) ents[i] = row;
    else { if (ents.length >= HUB_MAX) throw new E("invalid", 400); row.id = hubRnd(8); ents.push(row); }
    if (own && hasSrc) await hubPut(env, "hsrc_" + row.id, q.src);
    if (!own && i >= 0) await hubPut(env, "hsrc_" + row.id, null);
    await hubPut(env, "hubents", JSON.stringify(ents));
  } else if (op === "del") {
    if (typeof q.id !== "string") throw new E("invalid");
    await hubPut(env, "hubents", JSON.stringify((await hubEnts(env)).filter(x => x.id !== q.id)));
    if (/^[a-z0-9]{6,12}$/.test(q.id)) await hubPut(env, "hsrc_" + q.id, null);
  } else if (op === "hk") {
    const hh = parseInt(q.hours, 10);
    if (!(hh >= 1 && hh <= 720)) throw new E("invalid");
    await hubPut(env, "hkhours", String(hh));
  } else if (op === "base") {
    const b = String(q.base || "").trim().replace(/\/+$/, "");
    if (b && (b.length > 200 || !/^https:\/\/[a-z0-9.-]+(:\d+)?(\/[A-Za-z0-9._~\/-]*)?$/i.test(b))) throw new E("invalid", 400);
    await hubPut(env, "hubbase", b || null);
  } else if (op === "tok") {
    await hubTok(env, true);
  } else if (op === "tpl") {
    if (typeof q.tpl !== "string" || q.tpl.length > 600000) throw new E("invalid");
    if (!q.tpl.trim()) await hubPut(env, "hubtpl", null);
    else {
      if (!HUB_RE.test(q.tpl) && !q.tpl.includes("--@@ENTRIES@@")) throw new E("invalid", 400);
      await hubPut(env, "hubtpl", q.tpl);
    }
  } else throw new E("invalid");
  return hubView(env, op === "tpl");
};

const HUB_B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const hubTicket = async (env, what, ts, ip) => (await hmac(env, "hub|" + what + "|" + ts)).slice(0, 32);
function hubEnc(text, ts, sig) {
  let b = te.encode(text);
  const n = Math.ceil(b.length / 3) * 3, p = new Uint8Array(n).fill(32);
  p.set(b);
  let st = ts % 4294967296, out = "";
  const o = new Uint8Array(n);
  for (let j = 0; j < n; j++) {
    st = (st * 1664525 + 1013904223 + sig.charCodeAt(j % 32)) % 4294967296;
    o[j] = p[j] ^ (Math.floor(st / 65536) % 256);
  }
  for (let i = 0; i < n; i += 3) {
    const v = o[i] * 65536 + o[i + 1] * 256 + o[i + 2];
    out += HUB_B64[Math.floor(v / 262144) % 64] + HUB_B64[Math.floor(v / 4096) % 64] + HUB_B64[Math.floor(v / 64) % 64] + HUB_B64[v % 64];
  }
  return out;
}
const HUB_GATED = "local function g(u)local ok,r=pcall(function()return game:HttpGet(u,true)end)if ok and type(r)==\"string\"and #r>0 then return r end local q=(syn and syn.request)or request or http_request or(http and http.request)if q then local o,x=pcall(q,{Url=u,Method=\"GET\"})if o and type(x)==\"table\"and type(x.Body)==\"string\"and #x.Body>0 then return x.Body end end error(\"f0nd: khong tai duoc\",0)end\nlocal KK,KH,EXP=(function()\n@GATE@\nend)()\nif not KK then return end\nlocal GE=(getgenv and getgenv())or _G\nlocal okr,r=pcall(g,\"@R@?k=\"..KK..\"&h=\"..KH)\nif not okr then GE.__f0nd_hk=nil error(r,0)end\nlocal f,e=loadstring(r)if not f then GE.__f0nd_hk=nil error(\"f0nd: key khong hop le\",0)end\nif EXP then task.spawn(function() while true do task.wait(20) local ok2,left=pcall(function() return EXP-os.time()*1000 end) if not ok2 or(left and left<=0)then pcall(function() game:GetService(\"Players\").LocalPlayer:Kick(\"f0nd Hub: Key da het han, vui long lay key moi\") end) break end end end) end\nreturn f(...)";
const HUB_LDR = "local KK,KH=\"@K@\",\"@H@\"\nlocal T,S,U=@T@,\"@S@\",\"@U@\"\nlocal function g(u)local ok,r=pcall(function()return game:HttpGet(u,true)end)if ok and type(r)==\"string\"and #r>0 then return r end local q=(syn and syn.request)or request or http_request or(http and http.request)if q then local o,x=pcall(q,{Url=u,Method=\"GET\"})if o and type(x)==\"table\"and type(x.Body)==\"string\"and #x.Body>0 then return x.Body end end error(\"f0nd: khong tai duoc\",0)end\nlocal okd,d=pcall(g,U..\"&k=\"..KK..\"&h=\"..KH)\nif not okd then local GE=(getgenv and getgenv())or _G GE.__f0nd_hk=nil error(d,0)end\nlocal A=\"" + HUB_B64 + "\"\nlocal m={}for i=1,64 do m[A:byte(i)]=i-1 end\nlocal bx=(bit32 and bit32.bxor)or(bit and bit.bxor)\nlocal up=table.unpack or unpack\nlocal st,j,b,c,t,o=T%4294967296,0,0,0,{},{}\nfor p=1,#d do local v=m[d:byte(p)]if v then b=b*64+v c=c+1 if c==4 then\nfor _,x in ipairs({math.floor(b/65536),math.floor(b/256)%256,b%256})do st=(st*1664525+1013904223+S:byte(j%32+1))%4294967296 j=j+1 t[#t+1]=bx(x,math.floor(st/65536)%256)if #t>=4000 then o[#o+1]=string.char(up(t))t={}end end\nb,c=0,0 end end end\no[#o+1]=string.char(up(t))\nlocal f,e=loadstring(table.concat(o))if not f then error(e,0)end\nreturn f(...)";
async function hubLoader(env, what, tok, base, ip, apiO, kh) {
  if (kh) {
    const ts = Math.floor(Date.now() / 1000), sig = await hubTicket(env, what, ts, ip);
    const url = base + "/" + tok + "/_?w=" + encodeURIComponent(what) + "&t=" + ts + "&s=" + sig;
    return HUB_LDR.split("@K@").join(kh[0]).split("@H@").join(kh[1]).split("@T@").join(String(ts)).split("@S@").join(sig).split("@U@").join(url);
  }
  const self = base + "/" + tok + (what === "m" ? "" : "/" + what) + ".lua";
  return HUB_GATED.split("@GATE@").join(hkGate("main", apiO, (() => { try { const bo = new URL(base); return bo.origin !== apiO ? bo.origin + "/api-hk" : ""; } catch (e) { return ""; } })())).split("@R@").join(self);
}
async function hubServe(req, env, ctx) {
  const u = new URL(req.url), m = /^\/hub\/([a-z0-9]{32})(?:\/([a-z0-9]{6,12}|_))?(?:\.lua)?$/.exec(u.pathname);
  if (!m) return null;
  const allowed = (env.ALLOWED_ORIGIN || "").split(",").map(s => s.trim().replace(/\/+$/, "")).filter(Boolean);
  const home = allowed[0] || env.SITE_URL || "/";
  const back = () => new Response(null, {status: 302, headers: {"Location": home, "Cache-Control": "no-store"}});
  const h = req.headers, acc = h.get("Accept") || "";
  if (req.method !== "GET" || h.get("Sec-Fetch-Mode") || h.get("Sec-Fetch-Dest") || h.get("Sec-Fetch-Site") || h.get("Origin") || h.get("Upgrade-Insecure-Requests") || /text\/html/i.test(acc)) return back();
  try {
    if (!env.DB) return back();
    await init(env.DB);
    await limit(env, "hub:" + ((h.get("X-Forwarded-For") || "").split(",")[0].trim() || h.get("CF-Connecting-IP") || "0"), 120, 60);
    if (m[1] !== await hubGet(env, "hubtok")) return back();
    const hd = {"Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer"};
    const ip = h.get("CF-Connecting-IP") || "0", base = (await hubGet(env, "hubbase")) || u.origin + "/hub";
    if (m[2] !== "_") {
      const what = m[2] || "m";
      if (m[2]) { const ent = (await hubEnts(env)).find(x => x.id === m[2] && x.own); if (!ent) return back(); }
      const kk = u.searchParams.get("k") || "", hh = u.searchParams.get("h") || "";
      let kh = null;
      if (kk && hh) {
        if (!/^[A-Za-z0-9-]{8,64}$/.test(kk) || !/^[A-Za-z0-9]{8,64}$/.test(hh) || !await hkValid(env, kk, hh, "main")) return new Response("KEY", {status: 403, headers: hd});
        kh = [kk, hh];
      }
      return new Response(await hubLoader(env, what, m[1], base, ip, u.origin, kh), {status: 200, headers: hd});
    }
    const what = u.searchParams.get("w") || "", ts = parseInt(u.searchParams.get("t") || "", 10), sig = u.searchParams.get("s") || "";
    if (!/^[a-z0-9]{1,12}$/.test(what) || !Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > 20 || sig !== await hubTicket(env, what, ts, ip)) return back();
    if (!await hkValid(env, u.searchParams.get("k"), u.searchParams.get("h"), "main")) return new Response("KEY", {status: 403, headers: hd});
    const used = new Request("https://edge.invalid/hubused/" + sig);
    try { const c = caches.default; if (await c.match(used)) return back(); const rp = c.put(used, new Response("1", {headers: {"Cache-Control": "max-age=60"}})); ctx && ctx.waitUntil ? ctx.waitUntil(rp) : await rp; } catch (e) {}
    let text;
    if (what === "m") text = hubLua(await hubGet(env, "hubtpl") || HUB_TPL, await hubEnts(env), base, m[1]);
    else { const ent = (await hubEnts(env)).find(x => x.id === what && x.own); text = ent ? await hubGet(env, "hsrc_" + what) : null; if (text === null) return back(); }
    return new Response(hubEnc(text, ts, sig), {status: 200, headers: hd});
  } catch (e) { return back(); }
}

const PS_LDR = "local T,S,U=@T@,\"@S@\",\"@U@\"\nlocal function g(u)local ok,r=pcall(function()return game:HttpGet(u,true)end)if ok and type(r)==\"string\"and #r>0 then return r end local q=(syn and syn.request)or request or http_request or(http and http.request)if q then local o,x=pcall(q,{Url=u,Method=\"GET\"})if o and type(x)==\"table\"and type(x.Body)==\"string\"and #x.Body>0 then return x.Body end end error(\"f0nd: khong tai duoc\",0)end\nlocal okd,d=pcall(g,U)\nif not okd then error(d,0)end\nlocal A=\"" + HUB_B64 + "\"\nlocal m={}for i=1,64 do m[A:byte(i)]=i-1 end\nlocal bx=(bit32 and bit32.bxor)or(bit and bit.bxor)\nlocal up=table.unpack or unpack\nlocal st,j,b,c,t,o=T%4294967296,0,0,0,{},{}\nfor p=1,#d do local v=m[d:byte(p)]if v then b=b*64+v c=c+1 if c==4 then\nfor _,x in ipairs({math.floor(b/65536),math.floor(b/256)%256,b%256})do st=(st*1664525+1013904223+S:byte(j%32+1))%4294967296 j=j+1 t[#t+1]=bx(x,math.floor(st/65536)%256)if #t>=4000 then o[#o+1]=string.char(up(t))t={}end end\nb,c=0,0 end end end\no[#o+1]=string.char(up(t))\nlocal f,e=loadstring(table.concat(o))if not f then error(e,0)end\nreturn f(...)";
async function psServe(req, env, ctx) {
  const u = new URL(req.url), m = /^\/ps\/([a-z0-9-]{1,24})\/([A-Za-z0-9]{24})(?:\/(_))?(?:\.lua)?$/.exec(u.pathname);
  if (!m) return null;
  const allowed = (env.ALLOWED_ORIGIN || "").split(",").map(s => s.trim().replace(/\/+$/, "")).filter(Boolean);
  const home = allowed[0] || env.SITE_URL || "/";
  const back = () => new Response(null, {status: 302, headers: {"Location": home, "Cache-Control": "no-store"}});
  const h = req.headers, acc = h.get("Accept") || "";
  if (req.method !== "GET" || h.get("Sec-Fetch-Mode") || h.get("Sec-Fetch-Dest") || h.get("Sec-Fetch-Site") || h.get("Origin") || h.get("Upgrade-Insecure-Requests") || /text\/html/i.test(acc)) return back();
  const [, slug, code, tick] = m;
  try {
    if (!env.DB) return back();
    await init(env.DB);
    await limit(env, "ps:" + ((h.get("X-Forwarded-For") || "").split(",")[0].trim() || h.get("CF-Connecting-IP") || "0"), 120, 60);
    const hd = {"Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer"};
    if (!tick) {
      const row = await env.DB.prepare("SELECT code FROM pscr WHERE code=? AND slug=?").bind(code, slug).first();
      if (!row) return back();
      ctx && ctx.waitUntil ? ctx.waitUntil(env.DB.prepare("UPDATE pscr SET hits=hits+1 WHERE code=?").bind(code).run()) : null;
      const ts = Math.floor(Date.now() / 1000), sig = await psTicket(env, code, ts);
      const url = u.origin + "/ps/" + slug + "/" + code + "/_?t=" + ts + "&s=" + sig;
      return new Response(PS_LDR.split("@T@").join(String(ts)).split("@S@").join(sig).split("@U@").join(url), {status: 200, headers: hd});
    }
    const ts = parseInt(u.searchParams.get("t") || "", 10), sig = u.searchParams.get("s") || "";
    if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > 20 || sig !== await psTicket(env, code, ts)) return back();
    const used = new Request("https://edge.invalid/psused/" + sig);
    try { const c = caches.default; if (await c.match(used)) return back(); const rp = c.put(used, new Response("1", {headers: {"Cache-Control": "max-age=60"}})); ctx && ctx.waitUntil ? ctx.waitUntil(rp) : await rp; } catch (e) {}
    const row = await env.DB.prepare("SELECT src FROM pscr WHERE code=? AND slug=?").bind(code, slug).first();
    if (!row) return back();
    let text;
    try {
      const gr = await fetch(row.src, {headers: {"User-Agent": "f0nd-store"}, cf: {cacheTtl: 30, cacheEverything: true}});
      if (!gr.ok) return back();
      text = await gr.text();
    } catch (e) { return back(); }
    if (text.length > PS_SRC_MAX) return back();
    return new Response(hubEnc(text, ts, sig), {status: 200, headers: hd});
  } catch (e) { return back(); }
}

const DICH_ENGINE_LUA = "local function __httpGet(u)\nlocal ok,r=pcall(function() return game:HttpGet(u,true) end)\nif ok and type(r)==\"string\" and #r>0 then return r end\nlocal q=(syn and syn.request) or request or http_request or (http and http.request)\nif q then\nlocal ok2,x=pcall(q,{Url=u,Method=\"GET\"})\nif ok2 and type(x)==\"table\" and type(x.Body)==\"string\" and #x.Body>0 then return x.Body end\nend\nerror(\"f0nd: khong tai duoc \"..tostring(u),0)\nend\ndo\nlocal okd,srcd=pcall(__httpGet,\"https://raw.githubusercontent.com/f0nd67/AnhViet/refs/heads/main/Dich.luau\")\nif okd and type(srcd)==\"string\" then\nlocal fd=loadstring(srcd)\nif fd then pcall(fd) end\nend\nend\n";
function dichWrap(src) {
  let n = 0;
  while (src.indexOf("]" + "=".repeat(n) + "]") !== -1) n++;
  const eq = "=".repeat(n);
  return DICH_ENGINE_LUA +
    "local __SRC__=[" + eq + "[\n" + src + "\n]" + eq + "]\n" +
    "local __f__,__e__=loadstring(__SRC__)\n" +
    "if not __f__ then error(__e__,0) end\n" +
    "return __f__(...)";
}
async function hcServe(req, env, ctx) {
  const u = new URL(req.url), m = /^\/hub\/([a-f0-9]{32})(?:\/(_))?(?:\.lua)?$/.exec(u.pathname);
  if (!m) return null;
  if (!(await env.DB.prepare("SELECT 1 FROM hubcook WHERE id=?").bind(m[1]).first())) return null;
  const allowed = (env.ALLOWED_ORIGIN || "").split(",").map(s => s.trim().replace(/\/+$/, "")).filter(Boolean);
  const home = allowed[0] || env.SITE_URL || "/";
  const back = () => new Response(null, {status: 302, headers: {"Location": home, "Cache-Control": "no-store"}});
  const h = req.headers, acc = h.get("Accept") || "";
  if (req.method !== "GET" || h.get("Sec-Fetch-Mode") || h.get("Sec-Fetch-Dest") || h.get("Sec-Fetch-Site") || h.get("Origin") || h.get("Upgrade-Insecure-Requests") || /text\/html/i.test(acc)) return back();
  const [, id, tick] = m;
  try {
    if (!env.DB) return back();
    await init(env.DB);
    const ip = h.get("CF-Connecting-IP") || "0";
    await limit(env, "hc:" + ((h.get("X-Forwarded-For") || "").split(",")[0].trim() || ip), 120, 60);
    const hd = {"Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer"};
    if (!tick) {
      const row = await env.DB.prepare("SELECT id FROM hubcook WHERE id=?").bind(id).first();
      if (!row) return back();
      const kk = u.searchParams.get("k") || "", hh = u.searchParams.get("h") || "";
      if (kk && hh) {
        if (!/^[A-Za-z0-9-]{8,64}$/.test(kk) || !/^[A-Za-z0-9]{8,64}$/.test(hh) || !await hkValid(env, kk, hh, "hc")) return new Response("KEY", {status: 403, headers: hd});
        ctx && ctx.waitUntil ? ctx.waitUntil(env.DB.prepare("UPDATE hubcook SET hits=hits+1 WHERE id=?").bind(id).run()) : null;
        const ts = Math.floor(Date.now() / 1000), sig = await hubTicket(env, id, ts);
        const url = u.origin + "/hub/" + id + "/_?t=" + ts + "&s=" + sig;
        return new Response(HUB_LDR.split("@K@").join(kk).split("@H@").join(hh).split("@T@").join(String(ts)).split("@S@").join(sig).split("@U@").join(url), {status: 200, headers: hd});
      }
      const self = u.origin + "/hub/" + id + ".lua";
      return new Response(HUB_GATED.split("@GATE@").join(hkGate("hc", u.origin, "")).split("@R@").join(self), {status: 200, headers: hd});
    }
    const ts = parseInt(u.searchParams.get("t") || "", 10), sig = u.searchParams.get("s") || "";
    if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > 20 || sig !== await hubTicket(env, id, ts)) return back();
    if (!await hkValid(env, u.searchParams.get("k"), u.searchParams.get("h"), "hc")) return new Response("KEY", {status: 403, headers: hd});
    const used = new Request("https://edge.invalid/hcused/" + sig);
    try { const c = caches.default; if (await c.match(used)) return back(); const rp = c.put(used, new Response("1", {headers: {"Cache-Control": "max-age=60"}})); ctx && ctx.waitUntil ? ctx.waitUntil(rp) : await rp; } catch (e) {}
    const row = await env.DB.prepare("SELECT src, dich FROM hubcook WHERE id=?").bind(id).first();
    if (!row) return back();
    const out = row.dich ? dichWrap(row.src) : row.src;
    return new Response(hubEnc(out, ts, sig), {status: 200, headers: hd});
  } catch (e) { return back(); }
}

const HUB_TPL = "local TEN_HUB   = \"f0nd Hub - All In One\"\nlocal PHIEN_BAN = \"1.0.4\"\nlocal DICH_URL  = \"https://raw.githubusercontent.com/f0nd67/AnhViet/refs/heads/main/Dich.luau\"\nlocal HUB_URL   = \"@@HUB_URL@@\"\n\nlocal DANH_SACH = {}\nlocal function Them(t) DANH_SACH[#DANH_SACH + 1] = t end\n\n--@@ENTRIES@@\n\nlocal Players      = game:GetService(\"Players\")\nlocal UIS          = game:GetService(\"UserInputService\")\nlocal TweenService = game:GetService(\"TweenService\")\nlocal RunService   = game:GetService(\"RunService\")\nlocal CoreGui      = game:GetService(\"CoreGui\")\nlocal LP           = Players.LocalPlayer\n\nlocal okEnv, ENV0 = pcall(getfenv, 1)\nif not okEnv or type(ENV0) ~= \"table\" then ENV0 = nil end\nlocal GENV = (getgenv and getgenv()) or _G\nlocal WEAK = { __mode = \"k\" }\nlocal CUA_SO_NHAN = 300\n\nif GENV.__AIO_HUB_DONG then pcall(GENV.__AIO_HUB_DONG) end\n\nlocal hienTrangThai, capNhatDem\nlocal TAT_CA = {}\nlocal daNhan = setmetatable({}, WEAK)\nlocal dangGo = setmetatable({}, WEAK)\nlocal ketNoiHub = {}\n\nlocal function httpGet(url)\n    local ok, res = pcall(function() return game:HttpGet(url, true) end)\n    if ok and type(res) == \"string\" and #res > 0 then return res end\n    local req = (syn and syn.request) or request or http_request or (http and http.request)\n    if req then\n        local ok2, r = pcall(req, { Url = url, Method = \"GET\" })\n        if ok2 and type(r) == \"table\" and type(r.Body) == \"string\" and #r.Body > 0 then\n            return r.Body\n        end\n    end\n    error(\"Không tải được: \" .. tostring(url), 0)\nend\n\nlocal function tao(cl, props, parent)\n    local o = Instance.new(cl)\n    for k, v in pairs(props) do o[k] = v end\n    if parent then o.Parent = parent end\n    return o\nend\n\nlocal dichCauFn, dangTaiDich\nlocal function layDich()\n    if dichCauFn ~= nil then return dichCauFn end\n    if dangTaiDich then\n        repeat task.wait(0.1) until not dangTaiDich\n        return dichCauFn\n    end\n    dangTaiDich = true\n    local ok, kq = pcall(function()\n        local src = httpGet(DICH_URL)\n        local mark = src:find('local CoreGui = game:GetService(\"CoreGui\")', 1, true)\n        if not mark then error(\"Cấu trúc Dich.luau đã thay đổi\", 0) end\n        local f, e = loadstring(src:sub(1, mark - 1) .. \"\\nreturn dichCau\")\n        if not f then error(e, 0) end\n        return f()\n    end)\n    dichCauFn = (ok and type(kq) == \"function\") and kq or false\n    dangTaiDich = false\n    return dichCauFn\nend\n\nUIS.TextBoxFocused:Connect(function(b) dangGo[b] = true end)\nUIS.TextBoxFocusReleased:Connect(function(b) dangGo[b] = nil end)\n\nlocal MEMO, MEMO_N = {}, 0\nlocal function dichChuoi(fn, s)\n    if type(s) ~= \"string\" or s == \"\" then return s end\n    local m = MEMO[s]\n    if m then return m end\n    if not s:find(\"[%a\\128-\\255]\") then return s end\n    local ok, r = pcall(fn, s)\n    if not (ok and type(r) == \"string\" and r ~= \"\") then r = s end\n    if MEMO_N > 6000 then MEMO, MEMO_N = {}, 0 end\n    MEMO[s] = r\n    MEMO[r] = r\n    MEMO_N = MEMO_N + 2\n    return r\nend\n\nlocal function laChu(o)\n    return o:IsA(\"TextLabel\") or o:IsA(\"TextButton\") or o:IsA(\"TextBox\")\nend\n\nlocal function ganNgay(e, obj)\n    if not e.chay or not e.fnDich then return end\n    local fn = e.fnDich\n    local dem, moc = 0, os.clock()\n    local cs = {}\n    local function huy()\n        for _, c in ipairs(cs) do pcall(function() c:Disconnect() end) end\n        cs = {}\n    end\n    local function lam(prop)\n        if not e.chay or dangGo[obj] then return end\n        local t = os.clock()\n        if t - moc > 1 then moc, dem = t, 0 end\n        dem = dem + 1\n        if dem > 40 then huy() return end\n        local goc = obj[prop]\n        local moi = dichChuoi(fn, goc)\n        if moi ~= goc then pcall(function() obj[prop] = moi end) end\n    end\n    lam(\"Text\")\n    if not e.chay or not e.ketNoi then return end\n    e.nHook = (e.nHook or 0) + 1\n    if e.nHook > 400 then return end\n    local c1 = obj:GetPropertyChangedSignal(\"Text\"):Connect(function() lam(\"Text\") end)\n    cs[#cs + 1] = c1\n    e.ketNoi[#e.ketNoi + 1] = c1\n    if obj:IsA(\"TextBox\") then\n        lam(\"PlaceholderText\")\n        local c2 = obj:GetPropertyChangedSignal(\"PlaceholderText\"):Connect(function() lam(\"PlaceholderText\") end)\n        cs[#cs + 1] = c2\n        e.ketNoi[#e.ketNoi + 1] = c2\n    end\nend\n\nlocal function xuLyHang(e)\n    if e.dangXuLy then return end\n    e.dangXuLy = true\n    task.defer(function()\n        local n = 0\n        while e.chay and e.hang and e.hangI <= e.hangN do\n            local obj = e.hang[e.hangI]\n            e.hang[e.hangI] = nil\n            e.hangI = e.hangI + 1\n            if obj then pcall(ganNgay, e, obj) end\n            n = n + 1\n            if n >= 40 then\n                n = 0\n                task.wait()\n            end\n        end\n        if e.hang then e.hang, e.hangN, e.hangI = {}, 0, 1 end\n        e.dangXuLy = false\n    end)\nend\n\nlocal function datHang(e, o)\n    if not e.chay or not e.hang or e.daGan[o] then return end\n    e.daGan[o] = true\n    e.hangN = e.hangN + 1\n    e.hang[e.hangN] = o\n    xuLyHang(e)\nend\n\nlocal function quetGoc(e, root)\n    if not e.chay or not e.fnDich or e.daQuet[root] then return end\n    e.daQuet[root] = true\n    if laChu(root) then datHang(e, root) end\n    task.spawn(function()\n        local ok, ds = pcall(function() return root:GetDescendants() end)\n        if not ok then return end\n        for i, d in ipairs(ds) do\n            if not e.chay then return end\n            if laChu(d) then datHang(e, d) end\n            if i % 500 == 0 then task.wait() end\n        end\n    end)\n    e.ketNoi[#e.ketNoi + 1] = root.DescendantAdded:Connect(function(o)\n        if e.chay and laChu(o) then datHang(e, o) end\n    end)\nend\n\nlocal function taoMoiTruong(e)\n    if not (ENV0 and setfenv and getfenv) then return nil end\n    local G = ENV0\n    local rInst, rTask, rCo = G.Instance, G.task, G.coroutine\n    if not (rInst and rTask and rCo) then return nil end\n\n    local env = {}\n    pcall(function() for k, v in pairs(ENV0) do env[k] = v end end)\n    local function theoDoi(th)\n        if th and e.luong then e.luong[th] = true end\n        return th\n    end\n\n    env.Instance = setmetatable({\n        new = function(cl, parent)\n            local i = rInst.new(cl, parent)\n            if not e.chay then\n                task.defer(function() pcall(function() i:Destroy() end) end)\n                return i\n            end\n            e.vat[i] = true\n            if cl == \"ScreenGui\" then\n                e.guis[#e.guis + 1] = i\n                daNhan[i] = e\n                quetGoc(e, i)\n            elseif cl == \"TextLabel\" or cl == \"TextButton\" or cl == \"TextBox\" then\n                datHang(e, i)\n            end\n            return i\n        end,\n    }, { __index = rInst })\n\n    env.task = setmetatable({\n        spawn = function(f, ...) if e.chay then return theoDoi(rTask.spawn(f, ...)) end end,\n        defer = function(f, ...) if e.chay then return theoDoi(rTask.defer(f, ...)) end end,\n        delay = function(t, f, ...) if e.chay then return theoDoi(rTask.delay(t, f, ...)) end end,\n    }, { __index = rTask })\n\n    env.spawn = function(f, ...) if e.chay then return theoDoi(rTask.delay(0, f, ...)) end end\n    env.delay = function(t, f, ...) if e.chay then return theoDoi(rTask.delay(t, f, ...)) end end\n\n    env.coroutine = setmetatable({\n        create = function(f)\n            return theoDoi(rCo.create(f))\n        end,\n        wrap = function(f)\n            local co = theoDoi(rCo.create(f))\n            return function(...)\n                local r = table.pack(rCo.resume(co, ...))\n                if not r[1] then error(r[2], 0) end\n                return table.unpack(r, 2, r.n)\n            end\n        end,\n    }, { __index = rCo })\n\n    return setmetatable(env, { __index = ENV0 })\nend\n\nlocal function layTinHieu()\n    local ds = {}\n    local function them(fn)\n        local ok, s = pcall(fn)\n        if ok and s then ds[#ds + 1] = s end\n    end\n    them(function() return RunService.Heartbeat end)\n    them(function() return RunService.RenderStepped end)\n    them(function() return RunService.Stepped end)\n    them(function() return UIS.InputBegan end)\n    them(function() return UIS.InputEnded end)\n    them(function() return UIS.InputChanged end)\n    them(function() return UIS.JumpRequest end)\n    them(function() return Players.PlayerAdded end)\n    them(function() return Players.PlayerRemoving end)\n    them(function() return LP.CharacterAdded end)\n    them(function() return LP.Idled end)\n    them(function() return workspace.ChildAdded end)\n    them(function() return workspace.DescendantAdded end)\n    return ds\nend\n\nlocal function ngatKetNoi(env)\n    if not (getconnections and getfenv) then return end\n    for _, sig in ipairs(layTinHieu()) do\n        local ok, cons = pcall(getconnections, sig)\n        if ok and type(cons) == \"table\" then\n            for _, c in ipairs(cons) do\n                local okf, f = pcall(function() return c.Function end)\n                if okf and type(f) == \"function\" then\n                    local oke, fe = pcall(getfenv, f)\n                    if oke and fe == env then\n                        if not pcall(function() c:Disconnect() end) then\n                            pcall(function() c:Disable() end)\n                        end\n                    end\n                end\n            end\n        end\n    end\nend\n\nlocal function huyLuong(th)\n    if not pcall(task.cancel, th) then\n        pcall(function() coroutine.close(th) end)\n    end\nend\n\nlocal function donGenv(e)\n    local g0 = e.g0\n    e.g0 = nil\n    if not g0 or not getgenv then return end\n    for _, o in ipairs(TAT_CA) do\n        if o ~= e and o.chay then return end\n    end\n    pcall(function()\n        for k, v in pairs(GENV) do\n            if g0[k] == nil and k ~= \"__AIO_HUB_DONG\" then\n                local t = type(v)\n                if t == \"boolean\" or t == \"number\" or t == \"string\" or t == \"table\" then GENV[k] = nil end\n            end\n        end\n    end)\nend\n\nlocal function dungScript(e)\n    if not e.chay then return end\n    e.chay = false\n    e.fnDich = nil\n    if e.env then ngatKetNoi(e.env) end\n    for th in pairs(e.luong or {}) do huyLuong(th) end\n    for _, c in ipairs(e.ketNoi or {}) do pcall(function() c:Disconnect() end) end\n    for _, g in ipairs(e.guis or {}) do pcall(function() g:Destroy() end) end\n    for v in pairs(e.vat or {}) do pcall(function() v:Destroy() end) end\n    e.env, e.luong, e.vat, e.guis, e.ketNoi = nil, nil, nil, nil, nil\n    e.hang = nil\n    donGenv(e)\nend\n\nlocal function onLoi(e, err)\n    task.defer(function()\n        if not e.chay then return end\n        dungScript(e)\n        e.loi = tostring(err)\n        pcall(warn, \"[f0nd Hub] \" .. tostring(e.ten) .. \": \" .. e.loi)\n        hienTrangThai(e)\n        capNhatDem()\n    end)\nend\n\nlocal function chayScript(e)\n    local g0 = {}\n    if getgenv then pcall(function() for k in pairs(GENV) do g0[k] = true end end) end\n    e.g0 = g0\n    e.chay = true\n    e.batDau = os.clock()\n    e.luong = setmetatable({}, WEAK)\n    e.vat = setmetatable({}, WEAK)\n    e.daGan = setmetatable({}, WEAK)\n    e.daQuet = setmetatable({}, WEAK)\n    e.hang, e.hangN, e.hangI, e.dangXuLy = {}, 0, 1, false\n    e.guis, e.ketNoi = {}, {}\n    e.fnDich, e.env = nil, nil\n    e.loi, e.ghiChu = nil, nil\n\n    local th = task.spawn(function()\n        if e.cfg.dich then\n            local fn = layDich()\n            if not e.chay then return end\n            if fn then\n                e.fnDich = fn\n            else\n                e.ghiChu = \"Bộ dịch lỗi, chạy bản gốc\"\n                task.defer(hienTrangThai, e)\n            end\n        end\n        if e.cfg.sandbox ~= false then e.env = taoMoiTruong(e) end\n\n        local ok, err = pcall(function()\n            local code = e.cfg.loadstring\n            if type(code) ~= \"string\" or code:match(\"^%s*$\") then error(\"Chưa điền loadstring\", 0) end\n            if not loadstring then error(\"Executor không hỗ trợ loadstring\", 0) end\n            local url = code:match(\"^%s*(https?://%S+)%s*$\")\n            if url then code = httpGet(url) end\n            local f, perr = loadstring(code)\n            if not f then error(\"Lỗi cú pháp: \" .. tostring(perr), 0) end\n            if e.env then pcall(setfenv, f, e.env) end\n            f()\n        end)\n        if not ok and e.chay then onLoi(e, err) end\n    end)\n    if e.luong then e.luong[th] = true end\nend\n\nlocal function bat(e, v)\n    if e.khoa or v == e.chay then return end\n    e.khoa = true\n    if v then\n        chayScript(e)\n    else\n        dungScript(e)\n    end\n    hienTrangThai(e)\n    capNhatDem()\n    task.delay(0.5, function() e.khoa = false end)\nend\n\nlocal tabs, tabDs = {}, {}\nfor i, c in ipairs(DANH_SACH) do\n    local tenTab = tostring(c.tab or \"\"):match(\"^%s*(.-)%s*$\")\n    if tenTab == \"\" then tenTab = \"Khác\" end\n    local e = {\n        cfg = c, idx = i, chay = false, khoa = false, tab = tenTab,\n        ten = tostring(c.ten or (\"Script \" .. i)),\n    }\n    if not tabDs[tenTab] then\n        tabDs[tenTab] = {}\n        tabs[#tabs + 1] = tenTab\n    end\n    table.insert(tabDs[tenTab], e)\n    TAT_CA[#TAT_CA + 1] = e\nend\nfor _, ds in pairs(tabDs) do\n    table.sort(ds, function(a, b)\n        local va = tonumber(a.cfg.vitri or a.cfg.viTri) or 1e9\n        local vb = tonumber(b.cfg.vitri or b.cfg.viTri) or 1e9\n        if va ~= vb then return va < vb end\n        return a.idx < b.idx\n    end)\nend\n\nlocal HttpService = game:GetService(\"HttpService\")\nlocal FILE_CAI = \"f0nd_hub_settings.json\"\nlocal CFG = { dark = false, lang = \"vi\", speed = 1, island = true, fast = false }\npcall(function()\n    if isfile and readfile and isfile(FILE_CAI) then\n        local t = HttpService:JSONDecode(readfile(FILE_CAI))\n        if type(t) == \"table\" then\n            for k, v in pairs(CFG) do\n                if type(t[k]) == type(v) then CFG[k] = t[k] end\n            end\n        end\n    end\nend)\nif CFG.lang ~= \"vi\" and CFG.lang ~= \"en\" then CFG.lang = \"vi\" end\nif CFG.speed ~= 0.5 and CFG.speed ~= 1 and CFG.speed ~= 1.5 and CFG.speed ~= 2 then CFG.speed = 1 end\nlocal function luuCfg()\n    pcall(function() if writefile then writefile(FILE_CAI, HttpService:JSONEncode(CFG)) end end)\nend\n\nlocal function rgb(r, g, b) return Color3.fromRGB(r, g, b) end\nlocal LIGHT = {\n    nen = rgb(255, 255, 254), side = rgb(235, 235, 238), hang = rgb(245, 245, 247), hangDe = rgb(232, 232, 236),\n    chonSide = rgb(207, 207, 213), pill = rgb(229, 229, 233), o = rgb(238, 238, 241), vien = rgb(216, 216, 221),\n    chu = rgb(29, 29, 31), phu = rgb(134, 134, 139), chuTab = rgb(70, 70, 76), vienWin = rgb(168, 168, 175),\n    xanh = rgb(47, 98, 216), trang = rgb(255, 255, 255), luc = rgb(52, 199, 89), ok = rgb(30, 150, 70),\n    loi = rgb(214, 60, 52), tat = rgb(205, 205, 210), dong = rgb(255, 95, 87), thu = rgb(254, 188, 46),\n    phong = rgb(40, 200, 64), nhom = rgb(248, 248, 250),\n}\nlocal DARK = {\n    nen = rgb(28, 28, 30), side = rgb(40, 40, 43), hang = rgb(36, 36, 39), hangDe = rgb(50, 50, 54),\n    chonSide = rgb(70, 70, 76), pill = rgb(62, 62, 68), o = rgb(55, 55, 60), vien = rgb(66, 66, 72),\n    chu = rgb(240, 240, 243), phu = rgb(152, 152, 160), chuTab = rgb(205, 205, 212), vienWin = rgb(96, 96, 104),\n    xanh = rgb(47, 98, 216), trang = rgb(255, 255, 255), luc = rgb(52, 199, 89), ok = rgb(80, 210, 120),\n    loi = rgb(255, 105, 95), tat = rgb(88, 88, 96), dong = rgb(255, 95, 87), thu = rgb(254, 188, 46),\n    phong = rgb(40, 200, 64), nhom = rgb(46, 46, 50),\n}\nlocal C = {}\nfor k, v in pairs(CFG.dark and DARK or LIGHT) do C[k] = v end\nlocal ICON = {\n    rgb(255, 149, 0), rgb(10, 132, 255), rgb(52, 199, 89), rgb(175, 82, 222), rgb(255, 69, 58), rgb(90, 200, 250),\n}\n\nlocal STR = {\n    vi = {\n        tatca = \"Tất cả\", chay = \"Đang chạy\", game = \"Game\", timkiem = \"Tìm kiếm\", trangthai = \"Trạng thái\",\n        script = \"Script\", ketqua = \"Kết quả tìm kiếm\", trong = \"Chưa có script nào\", tat = \"Tắt\", loi = \"Lỗi\",\n        loidich = \"Bộ dịch lỗi\", bat = \"bật\", caidat = \"Cài đặt\", toi = \"Chuyển sang chế độ tối\",\n        sang = \"Chuyển sang chế độ sáng\", ngonngu = \"Ngôn ngữ\", en = \"Tiếng Anh (Global)\", vi = \"Tiếng Việt\",\n        dung = '<font color=\"#D63C34\">Buộc dừng</font> tất cả <font color=\"#D63C34\">script</font> đang chạy',\n        khoidong = \"Khởi động lại f0nd Hub\", island = \"Dynamic Island\", tocdo = \"Tốc độ f0nd Hub\",\n        thongtin = \"Thông tin\", nhanh = \"Chế độ nhanh\", nhanhmt = \"Tắt hiệu ứng để giảm lag\",\n        banquyen = \"Bản quyền © 2026 f0nd Store. Giao diện f0nd Hub là tài sản của f0nd Store, mọi quyền được bảo lưu.\",\n        cam = \"Không được sao chép, chỉnh sửa, đăng lại hoặc phân phối lại giao diện này khi chưa được cho phép bằng văn bản.\",\n        tg = \"Các script chạy trong f0nd Hub thuộc bản quyền của từng tác giả. f0nd Hub chỉ là nơi mở và quản lý chúng.\",\n        dichtv = \"Bộ dịch tiếng Việt: AnhViet.\", web = \"Website: f0ndstore.vercel.app\", phienban = \"Phiên bản\",\n    },\n    en = {\n        tatca = \"All\", chay = \"Running\", game = \"Games\", timkiem = \"Search\", trangthai = \"Status\",\n        script = \"Script\", ketqua = \"Search results\", trong = \"No scripts yet\", tat = \"Off\", loi = \"Error\",\n        loidich = \"Translator error\", bat = \"on\", caidat = \"Settings\", toi = \"Switch to Dark Mode\",\n        sang = \"Switch to Light Mode\", ngonngu = \"Language\", en = \"English (Global)\", vi = \"Vietnamese\",\n        dung = '<font color=\"#D63C34\">Force stop</font> all running <font color=\"#D63C34\">scripts</font>',\n        khoidong = \"Restart f0nd Hub\", island = \"Dynamic Island\", tocdo = \"f0nd Hub speed\",\n        thongtin = \"About\", nhanh = \"Fast mode\", nhanhmt = \"Turns animations off to reduce lag\",\n        banquyen = \"Copyright © 2026 f0nd Store. The f0nd Hub interface is the property of f0nd Store. All rights reserved.\",\n        cam = \"You may not copy, modify, repost or redistribute this interface without written permission.\",\n        tg = \"Scripts run inside f0nd Hub belong to their respective authors. f0nd Hub only opens and manages them.\",\n        dichtv = \"Vietnamese translator: AnhViet.\", web = \"Website: f0ndstore.vercel.app\", phienban = \"Version\",\n    },\n}\nlocal function T(k)\n    local t = STR[CFG.lang] or STR.vi\n    return t[k] or STR.vi[k] or k\nend\nlocal dsNN = {}\nlocal function NN(o, key, prop)\n    prop = prop or \"Text\"\n    dsNN[#dsNN + 1] = { o, key, prop }\n    o[prop] = T(key)\n    return o\nend\nlocal function datLaiChu()\n    for _, r in ipairs(dsNN) do pcall(function() r[1][r[3]] = T(r[2]) end) end\nend\n\nlocal function dur(t) return t / math.max(CFG.speed, 0.1) end\nlocal function tw(o, t, p, style, dir)\n    if CFG.fast then\n        for k, v in pairs(p) do pcall(function() o[k] = v end) end\n        return\n    end\n    TweenService:Create(o, TweenInfo.new(dur(t), style or Enum.EasingStyle.Quint, dir or Enum.EasingDirection.Out), p):Play()\nend\nlocal function sau(t, f)\n    if CFG.fast then task.defer(f) else task.delay(dur(t), f) end\nend\n\nlocal function cat(s, n)\n    local ok, len = pcall(utf8.len, s)\n    if ok and len and len > n then\n        return s:sub(1, utf8.offset(s, n - 2) - 1) .. \"...\"\n    end\n    return s\nend\n\nlocal function ten8()\n    local s = \"\"\n    for _ = 1, 10 do s = s .. string.char(math.random(97, 122)) end\n    return s\nend\n\nlocal gui = tao(\"ScreenGui\", {\n    Name = ten8(), ResetOnSpawn = false, IgnoreGuiInset = true,\n    ZIndexBehavior = Enum.ZIndexBehavior.Sibling, DisplayOrder = 999,\n})\nif syn and syn.protect_gui then pcall(syn.protect_gui, gui) end\n\nlocal cha\ndo\n    local ok, h = pcall(function() return gethui and gethui() end)\n    if ok and typeof(h) == \"Instance\" then cha = h else cha = CoreGui end\nend\nif not pcall(function() gui.Parent = cha end) or gui.Parent ~= cha then\n    cha = LP:WaitForChild(\"PlayerGui\")\n    gui.Parent = cha\nend\n\nlocal cam = workspace.CurrentCamera\nlocal vp = cam and cam.ViewportSize or Vector2.new(800, 450)\nlocal W = math.clamp(math.floor(vp.X - 40), 380, 640)\nlocal H = math.clamp(math.floor(vp.Y - 60), 250, 400)\nlocal LW = math.clamp(math.floor(W * 0.27), 104, 150)\nlocal HEP = (W - LW) < 330\nlocal STW = 112\nlocal PILL_Y = 34\nlocal SEARCH_Y = HEP and 60 or 34\nlocal HEAD_Y = HEP and 90 or 64\nlocal st = \"win\"\nlocal busy, gen = false, 0\nlocal innerC = {}\n\nlocal CUA_CG = pcall(function() Instance.new(\"CanvasGroup\"):Destroy() end)\nlocal cua = tao(CUA_CG and \"CanvasGroup\" or \"Frame\", {\n    AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5),\n    Size = UDim2.fromOffset(W, H), BackgroundColor3 = C.nen, BorderSizePixel = 0, ZIndex = 30,\n}, gui)\nlocal cuaC = tao(\"UICorner\", { CornerRadius = UDim.new(0, 12) }, cua)\nlocal cuaStroke = tao(\"UIStroke\", { Color = C.vienWin, Thickness = 1 }, cua)\nlocal scale = tao(\"UIScale\", { Scale = 0.9 }, cua)\nif CUA_CG then cua.GroupTransparency = 1 end\n\nlocal bar = tao(\"Frame\", {\n    Size = UDim2.new(0, LW + 14, 1, 0), BackgroundColor3 = C.side, BorderSizePixel = 0, ZIndex = 1,\n}, cua)\ninnerC[#innerC + 1] = tao(\"UICorner\", { CornerRadius = UDim.new(0, 12) }, bar)\ntao(\"Frame\", {\n    Position = UDim2.fromOffset(LW, 0), Size = UDim2.new(0, 16, 1, 0),\n    BackgroundColor3 = C.nen, BorderSizePixel = 0, ZIndex = 2,\n}, cua)\nlocal cot2 = tao(\"Frame\", {\n    Position = UDim2.fromOffset(LW, 0), Size = UDim2.new(1, -LW, 1, 0),\n    BackgroundColor3 = C.nen, BorderSizePixel = 0, ZIndex = 3,\n}, cua)\ninnerC[#innerC + 1] = tao(\"UICorner\", { CornerRadius = UDim.new(0, 12) }, cot2)\n\nlocal keoVung = tao(\"Frame\", {\n    Size = UDim2.new(1, 0, 0, 34), BackgroundTransparency = 1, ZIndex = 4,\n}, cua)\n\nlocal function den(x, mau)\n    local b = tao(\"TextButton\", {\n        Size = UDim2.fromOffset(12, 12), Position = UDim2.fromOffset(x, 14), BackgroundColor3 = mau,\n        Text = \"\", AutoButtonColor = false, BorderSizePixel = 0, ZIndex = 6,\n    }, cua)\n    tao(\"UICorner\", { CornerRadius = UDim.new(1, 0) }, b)\n    tao(\"UIStroke\", { Color = Color3.fromRGB(0, 0, 0), Transparency = 0.82, Thickness = 1 }, b)\n    return b\nend\nlocal btnDong = den(14, C.dong)\nlocal btnTo = den(34, C.thu)\nlocal btnAn = den(54, C.phong)\n\nlocal btnCai = tao(\"TextButton\", {\n    Size = UDim2.fromOffset(20, 20), Position = UDim2.fromOffset(78, 10), BackgroundTransparency = 1,\n    Text = \"\", AutoButtonColor = false, BorderSizePixel = 0, ZIndex = 6,\n}, cua)\nfor _, r in ipairs({ 0, 45, 90, 135 }) do\n    tao(\"Frame\", {\n        AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(15, 3),\n        Rotation = r, BackgroundColor3 = C.phu, BorderSizePixel = 0, ZIndex = 6,\n    }, btnCai)\nend\nlocal nhanNgoai = tao(\"Frame\", {\n    AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(11, 11),\n    BackgroundColor3 = C.phu, BorderSizePixel = 0, ZIndex = 7,\n}, btnCai)\ntao(\"UICorner\", { CornerRadius = UDim.new(1, 0) }, nhanNgoai)\nlocal nhanTrong = tao(\"Frame\", {\n    AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(5, 5),\n    BackgroundColor3 = C.side, BorderSizePixel = 0, ZIndex = 8,\n}, btnCai)\ntao(\"UICorner\", { CornerRadius = UDim.new(1, 0) }, nhanTrong)\n\nNN(tao(\"TextLabel\", {\n    Size = UDim2.new(1, -16, 0, 14), Position = UDim2.fromOffset(14, 44), BackgroundTransparency = 1,\n    TextXAlignment = Enum.TextXAlignment.Left, Font = Enum.Font.GothamBold, TextSize = 11, TextColor3 = C.phu,\n}, bar), \"game\")\n\nlocal cot1 = tao(\"ScrollingFrame\", {\n    Position = UDim2.fromOffset(0, 62), Size = UDim2.new(0, LW, 1, -70), BackgroundTransparency = 1,\n    BorderSizePixel = 0, ScrollBarThickness = 2, ScrollBarImageColor3 = C.phu,\n    CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.Y,\n}, bar)\ntao(\"UIListLayout\", { Padding = UDim.new(0, 2), SortOrder = Enum.SortOrder.LayoutOrder }, cot1)\ntao(\"UIPadding\", { PaddingLeft = UDim.new(0, 8), PaddingRight = UDim.new(0, 8), PaddingTop = UDim.new(0, 2) }, cot1)\n\ntao(\"TextLabel\", {\n    Size = UDim2.new(1, -92, 0, 34), Position = UDim2.fromOffset(14, 0), BackgroundTransparency = 1,\n    Text = TEN_HUB, TextXAlignment = Enum.TextXAlignment.Left, Font = Enum.Font.GothamBold,\n    TextSize = 14, TextColor3 = C.chu, TextTruncate = Enum.TextTruncate.AtEnd,\n}, cot2)\nlocal demLbl = tao(\"TextLabel\", {\n    Size = UDim2.fromOffset(70, 34), Position = UDim2.new(1, -82, 0, 0), BackgroundTransparency = 1,\n    Text = \"\", TextXAlignment = Enum.TextXAlignment.Right, Font = Enum.Font.GothamMedium,\n    TextSize = 11, TextColor3 = C.phu,\n}, cot2)\n\nlocal loc = \"tatca\"\nlocal nutLoc = {}\nlocal locDanhSach\nlocal function veLoc()\n    for k, o in pairs(nutLoc) do\n        local chon = (k == loc)\n        o.BackgroundTransparency = chon and 0 or 1\n        o.TextColor3 = chon and C.chu or C.phu\n        o.Font = chon and Enum.Font.GothamBold or Enum.Font.GothamMedium\n    end\nend\ndo\n    local x = 10\n    for _, d in ipairs({ { \"tatca\", \"tatca\", 48 }, { \"chay\", \"chay\", 70 } }) do\n        local b = tao(\"TextButton\", {\n            Size = UDim2.fromOffset(d[3], 22), Position = UDim2.fromOffset(x, PILL_Y + 1),\n            BackgroundColor3 = C.pill, BackgroundTransparency = 1, TextSize = 12,\n            Font = Enum.Font.GothamMedium, TextColor3 = C.phu, AutoButtonColor = false, BorderSizePixel = 0,\n        }, cot2)\n        NN(b, d[2])\n        tao(\"UICorner\", { CornerRadius = UDim.new(0, 6) }, b)\n        nutLoc[d[1]] = b\n        b.Activated:Connect(function()\n            if loc ~= d[1] then loc = d[1]; veLoc(); locDanhSach() end\n        end)\n        x = x + d[3] + 4\n    end\nend\n\nlocal oTim = tao(\"Frame\", { BackgroundColor3 = C.o, BorderSizePixel = 0 }, cot2)\nif HEP then\n    oTim.Position = UDim2.fromOffset(14, SEARCH_Y)\n    oTim.Size = UDim2.new(1, -28, 0, 24)\nelse\n    oTim.Position = UDim2.new(1, -14, 0, SEARCH_Y + 1)\n    oTim.AnchorPoint = Vector2.new(1, 0)\n    oTim.Size = UDim2.new(1, -(10 + 48 + 70 + 4 + 14 + 14), 0, 22)\nend\ntao(\"UICorner\", { CornerRadius = UDim.new(0, 7) }, oTim)\nlocal kinh = tao(\"Frame\", {\n    Size = UDim2.fromOffset(8, 8), Position = UDim2.fromOffset(8, 6), BackgroundTransparency = 1,\n}, oTim)\ntao(\"UICorner\", { CornerRadius = UDim.new(1, 0) }, kinh)\ntao(\"UIStroke\", { Color = C.phu, Thickness = 1.5 }, kinh)\ntao(\"Frame\", {\n    Size = UDim2.fromOffset(5, 1.5), Position = UDim2.fromOffset(15, 16), Rotation = 45,\n    BackgroundColor3 = C.phu, BorderSizePixel = 0,\n}, oTim)\nlocal tim = tao(\"TextBox\", {\n    Position = UDim2.fromOffset(26, 0), Size = UDim2.new(1, -30, 1, 0), BackgroundTransparency = 1,\n    Text = \"\", PlaceholderColor3 = C.phu, TextColor3 = C.chu, Font = Enum.Font.GothamMedium,\n    TextSize = 12, ClearTextOnFocus = false, TextXAlignment = Enum.TextXAlignment.Left,\n}, oTim)\nNN(tim, \"timkiem\", \"PlaceholderText\")\n\nlocal dau = tao(\"Frame\", {\n    Position = UDim2.fromOffset(0, HEAD_Y), Size = UDim2.new(1, 0, 0, 20), BackgroundColor3 = C.nen,\n    BorderSizePixel = 0,\n}, cot2)\ntao(\"Frame\", {\n    Position = UDim2.new(0, 0, 1, -1), Size = UDim2.new(1, 0, 0, 1), BackgroundColor3 = C.vien, BorderSizePixel = 0,\n}, dau)\ntao(\"Frame\", {\n    Position = UDim2.new(1, -STW, 0, 3), Size = UDim2.new(0, 1, 1, -6), BackgroundColor3 = C.vien, BorderSizePixel = 0,\n}, dau)\nlocal cotTen = tao(\"TextLabel\", {\n    Size = UDim2.new(1, -(STW + 20), 1, 0), Position = UDim2.fromOffset(14, 0), BackgroundTransparency = 1,\n    Text = \"\", TextXAlignment = Enum.TextXAlignment.Left, Font = Enum.Font.GothamMedium,\n    TextSize = 11, TextColor3 = C.chu, TextTruncate = Enum.TextTruncate.AtEnd,\n}, dau)\nNN(tao(\"TextLabel\", {\n    Size = UDim2.new(0, STW - 10, 1, 0), Position = UDim2.new(1, -(STW - 10), 0, 0), BackgroundTransparency = 1,\n    TextXAlignment = Enum.TextXAlignment.Left, Font = Enum.Font.GothamMedium, TextSize = 11, TextColor3 = C.chu,\n}, dau), \"trangthai\")\n\nlocal danhSach = tao(\"ScrollingFrame\", {\n    Position = UDim2.fromOffset(0, HEAD_Y + 20), Size = UDim2.new(1, 0, 1, -(HEAD_Y + 20)),\n    BackgroundTransparency = 1, BorderSizePixel = 0, ScrollBarThickness = 3, ScrollBarImageColor3 = C.phu,\n    CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.Y,\n}, cot2)\ntao(\"UIListLayout\", { Padding = UDim.new(0, 0), SortOrder = Enum.SortOrder.LayoutOrder }, danhSach)\n\nlocal trong = tao(\"TextLabel\", {\n    Size = UDim2.new(1, 0, 0, 40), Position = UDim2.fromOffset(0, HEAD_Y + 40), BackgroundTransparency = 1,\n    Font = Enum.Font.GothamMedium, TextSize = 12, TextColor3 = C.phu, Visible = false,\n}, cot2)\nNN(trong, \"trong\")\n\nlocal tabHienTai = \"\"\nlocal dsHienTai = {}\nlocal chonE = nil\n\nlocal function veHang(e, ngay)\n    local u = e.ui\n    if not u or not u.the.Parent then return end\n    local chon = (chonE == e)\n    local b = e.chay\n    local nen = chon and C.xanh or (e.zebra and C.hang or C.nen)\n    local chuTen = chon and C.trang or C.chu\n    local mauSt\n    if chon then mauSt = C.trang\n    elseif b then mauSt = e.ghiChu and C.phu or C.ok\n    elseif e.loi then mauSt = C.loi\n    else mauSt = C.phu end\n    local viTri = b and UDim2.new(1, -14, 0.5, -6) or UDim2.new(0, 2, 0.5, -6)\n    local mauTrack = b and C.luc or C.tat\n    if ngay then\n        u.the.BackgroundColor3 = nen\n        u.track.BackgroundColor3 = mauTrack\n        u.knob.Position = viTri\n    else\n        tw(u.the, 0.12, { BackgroundColor3 = nen })\n        tw(u.track, 0.16, { BackgroundColor3 = mauTrack })\n        tw(u.knob, 0.16, { Position = viTri })\n    end\n    u.ten.TextColor3 = chuTen\n    u.sub.TextColor3 = mauSt\n    if b then\n        u.sub.Text = e.ghiChu and T(\"loidich\") or T(\"chay\")\n    elseif e.loi then\n        u.sub.Text = T(\"loi\")\n    else\n        u.sub.Text = T(\"tat\")\n    end\nend\n\nhienTrangThai = function(e, ngay) veHang(e, ngay) end\n\nlocal function chonHang(e)\n    local cu = chonE\n    chonE = e\n    if cu and cu.ui then veHang(cu) end\n    veHang(e)\nend\n\nlocal function taoHang(e, thuTu)\n    e.zebra = (thuTu % 2 == 0)\n    local the = tao(\"TextButton\", {\n        Size = UDim2.new(1, 0, 0, 24), BackgroundColor3 = e.zebra and C.hang or C.nen, AutoButtonColor = false,\n        Text = \"\", LayoutOrder = thuTu, BorderSizePixel = 0,\n    }, danhSach)\n    local ten = tao(\"TextLabel\", {\n        Size = UDim2.new(1, -(STW + 20), 1, 0), Position = UDim2.fromOffset(14, 0), BackgroundTransparency = 1,\n        Text = e.ten .. (e.cfg.dich and \"  VI\" or \"\"), TextXAlignment = Enum.TextXAlignment.Left,\n        Font = Enum.Font.GothamMedium, TextSize = 12, TextColor3 = C.chu, TextTruncate = Enum.TextTruncate.AtEnd,\n    }, the)\n    local sub = tao(\"TextLabel\", {\n        Size = UDim2.new(0, STW - 56, 1, 0), Position = UDim2.new(1, -(STW - 10), 0, 0), BackgroundTransparency = 1,\n        Text = \"\", TextXAlignment = Enum.TextXAlignment.Left, Font = Enum.Font.Gotham, TextSize = 11,\n        TextColor3 = C.phu, TextTruncate = Enum.TextTruncate.AtEnd,\n    }, the)\n    local track = tao(\"TextButton\", {\n        Size = UDim2.fromOffset(32, 16), Position = UDim2.new(1, -46, 0.5, -8), BackgroundColor3 = C.tat,\n        Text = \"\", AutoButtonColor = false, BorderSizePixel = 0,\n    }, the)\n    tao(\"UICorner\", { CornerRadius = UDim.new(1, 0) }, track)\n    local knob = tao(\"Frame\", {\n        Size = UDim2.fromOffset(12, 12), Position = UDim2.new(0, 2, 0.5, -6),\n        BackgroundColor3 = C.trang, BorderSizePixel = 0,\n    }, track)\n    tao(\"UICorner\", { CornerRadius = UDim.new(1, 0) }, knob)\n\n    e.ui = { the = the, track = track, knob = knob, sub = sub, ten = ten }\n    the.MouseEnter:Connect(function()\n        if chonE ~= e then tw(the, 0.1, { BackgroundColor3 = C.hangDe }) end\n    end)\n    the.MouseLeave:Connect(function()\n        if chonE ~= e then tw(the, 0.1, { BackgroundColor3 = e.zebra and C.hang or C.nen }) end\n    end)\n    the.Activated:Connect(function() chonHang(e) end)\n    track.Activated:Connect(function()\n        chonHang(e)\n        bat(e, not e.chay)\n    end)\n    veHang(e, true)\nend\n\nlocal capNhatIsland\nlocal choLoc = false\ncapNhatDem = function()\n    local b = 0\n    for _, e in ipairs(dsHienTai) do if e.chay then b = b + 1 end end\n    demLbl.Text = b .. \"/\" .. #dsHienTai .. \" \" .. T(\"bat\")\n    if capNhatIsland then capNhatIsland() end\n    if loc ~= \"tatca\" and not choLoc then\n        choLoc = true\n        task.delay(0.45, function()\n            choLoc = false\n            if gui.Parent then locDanhSach() end\n        end)\n    end\nend\n\nlocal nutTab = {}\nlocal function kieuTab(ten)\n    for t, o in pairs(nutTab) do\n        local chon = (t == ten)\n        tw(o.nut, 0.14, { BackgroundTransparency = chon and 0 or 1 })\n        o.nhan.TextColor3 = chon and C.chu or C.chuTab\n        o.nhan.Font = chon and Enum.Font.GothamBold or Enum.Font.GothamMedium\n    end\nend\n\nlocDanhSach = function()\n    for _, e in ipairs(TAT_CA) do e.ui = nil end\n    for _, c in ipairs(danhSach:GetChildren()) do\n        if c:IsA(\"GuiObject\") then c:Destroy() end\n    end\n    danhSach.CanvasPosition = Vector2.new(0, 0)\n    local q = tim.Text:lower()\n    local nguon = (q == \"\") and (tabDs[tabHienTai] or {}) or TAT_CA\n    dsHienTai = {}\n    for _, e in ipairs(nguon) do\n        if q == \"\" or e.ten:lower():find(q, 1, true) then\n            if loc == \"tatca\" or (loc == \"chay\" and e.chay) then\n                dsHienTai[#dsHienTai + 1] = e\n            end\n        end\n    end\n    for i, e in ipairs(dsHienTai) do taoHang(e, i) end\n    trong.Visible = (#dsHienTai == 0)\n    cotTen.Text = T(\"script\") .. \" - \" .. ((q ~= \"\") and T(\"ketqua\") or tabHienTai)\n    kieuTab(q == \"\" and tabHienTai or nil)\n    capNhatDem()\nend\ntim:GetPropertyChangedSignal(\"Text\"):Connect(function() locDanhSach() end)\n\nlocal function hienTab(ten)\n    tabHienTai = ten\n    chonE = nil\n    if tim.Text ~= \"\" then\n        tim.Text = \"\"\n    else\n        locDanhSach()\n    end\nend\n\nfor i, ten in ipairs(tabs) do\n    local nut = tao(\"TextButton\", {\n        Size = UDim2.new(1, 0, 0, 26), BackgroundColor3 = C.chonSide, BackgroundTransparency = 1,\n        AutoButtonColor = false, Text = \"\", BorderSizePixel = 0, LayoutOrder = i,\n    }, cot1)\n    tao(\"UICorner\", { CornerRadius = UDim.new(0, 6) }, nut)\n    local bt = tao(\"Frame\", {\n        Size = UDim2.fromOffset(16, 16), Position = UDim2.new(0, 6, 0.5, -8),\n        BackgroundColor3 = ICON[(i - 1) % #ICON + 1], BorderSizePixel = 0,\n    }, nut)\n    tao(\"UICorner\", { CornerRadius = UDim.new(0, 4) }, bt)\n    tao(\"TextLabel\", {\n        Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1,\n        Text = utf8.char(utf8.codepoint(ten, 1)):upper(), Font = Enum.Font.GothamBold,\n        TextSize = 10, TextColor3 = Color3.fromRGB(255, 255, 255),\n    }, bt)\n    local nhan = tao(\"TextLabel\", {\n        Size = UDim2.new(1, -32, 1, 0), Position = UDim2.fromOffset(28, 0), BackgroundTransparency = 1,\n        Text = ten, TextXAlignment = Enum.TextXAlignment.Left, Font = Enum.Font.GothamMedium,\n        TextSize = 12, TextColor3 = C.chuTab, TextTruncate = Enum.TextTruncate.AtEnd,\n    }, nut)\n    nutTab[ten] = { nut = nut, nhan = nhan }\n    nut.Activated:Connect(function() hienTab(ten) end)\nend\n\nlocal dongHub\n\nlocal function taoSwitch(cha2, init, onClick)\n    local track = tao(\"TextButton\", {\n        Size = UDim2.fromOffset(34, 18), Position = UDim2.new(1, -46, 0.5, -9),\n        BackgroundColor3 = init and C.luc or C.tat, Text = \"\", AutoButtonColor = false, BorderSizePixel = 0,\n    }, cha2)\n    tao(\"UICorner\", { CornerRadius = UDim.new(1, 0) }, track)\n    local knob = tao(\"Frame\", {\n        Size = UDim2.fromOffset(14, 14), Position = init and UDim2.new(1, -16, 0.5, -7) or UDim2.new(0, 2, 0.5, -7),\n        BackgroundColor3 = C.trang, BorderSizePixel = 0,\n    }, track)\n    tao(\"UICorner\", { CornerRadius = UDim.new(1, 0) }, knob)\n    local o = {}\n    function o.set(v)\n        tw(track, 0.16, { BackgroundColor3 = v and C.luc or C.tat })\n        tw(knob, 0.16, { Position = v and UDim2.new(1, -16, 0.5, -7) or UDim2.new(0, 2, 0.5, -7) })\n    end\n    track.Activated:Connect(function() onClick(o) end)\n    return o\nend\n\nlocal function taoPanel(tieuDeKey, quayVe)\n    local p = tao(\"Frame\", {\n        Size = UDim2.fromScale(1, 1), BackgroundColor3 = C.nen, BorderSizePixel = 0, ZIndex = 10,\n        Visible = false, Active = true,\n    }, cot2)\n    local back = tao(\"TextButton\", {\n        Size = UDim2.fromOffset(44, 34), Position = UDim2.fromOffset(6, 0), BackgroundTransparency = 1,\n        Text = \"<\", Font = Enum.Font.GothamBold, TextSize = 18, TextColor3 = C.xanh, AutoButtonColor = false,\n        BorderSizePixel = 0, ZIndex = 11,\n    }, p)\n    back.Activated:Connect(quayVe)\n    NN(tao(\"TextLabel\", {\n        Size = UDim2.new(1, -100, 0, 34), Position = UDim2.fromOffset(50, 0), BackgroundTransparency = 1,\n        Font = Enum.Font.GothamBold, TextSize = 14, TextColor3 = C.chu, ZIndex = 11,\n    }, p), tieuDeKey)\n    tao(\"Frame\", {\n        Position = UDim2.fromOffset(0, 34), Size = UDim2.new(1, 0, 0, 1), BackgroundColor3 = C.vien,\n        BorderSizePixel = 0, ZIndex = 11,\n    }, p)\n    local ds = tao(\"ScrollingFrame\", {\n        Position = UDim2.fromOffset(0, 36), Size = UDim2.new(1, 0, 1, -36), BackgroundTransparency = 1,\n        BorderSizePixel = 0, ScrollBarThickness = 3, ScrollBarImageColor3 = C.phu, ZIndex = 11,\n        CanvasSize = UDim2.new(), AutomaticCanvasSize = Enum.AutomaticSize.Y,\n    }, p)\n    tao(\"UIListLayout\", { Padding = UDim.new(0, 10), SortOrder = Enum.SortOrder.LayoutOrder }, ds)\n    tao(\"UIPadding\", {\n        PaddingLeft = UDim.new(0, 12), PaddingRight = UDim.new(0, 12), PaddingTop = UDim.new(0, 12),\n        PaddingBottom = UDim.new(0, 12),\n    }, ds)\n    return p, ds\nend\n\nlocal view = \"main\"\nlocal panelCai, listCai, panelInfo, listInfo\nlocal function datView(v)\n    if v == view then return end\n    view = v\n    local p = (v == \"cai\") and panelCai or ((v == \"info\") and panelInfo or nil)\n    panelCai.Visible = false\n    panelInfo.Visible = false\n    if p then\n        p.Position = UDim2.new(0.08, 0, 0, 0)\n        p.Visible = true\n        tw(p, 0.28, { Position = UDim2.new(0, 0, 0, 0) })\n    end\nend\npanelCai, listCai = taoPanel(\"caidat\", function() datView(\"main\") end)\npanelInfo, listInfo = taoPanel(\"thongtin\", function() datView(\"cai\") end)\nbtnCai.Activated:Connect(function() datView(view == \"main\" and \"cai\" or \"main\") end)\n\nlocal nhomCai = tao(\"Frame\", {\n    Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundColor3 = C.nhom,\n    BorderSizePixel = 0, ZIndex = 12, LayoutOrder = 1,\n}, listCai)\ntao(\"UICorner\", { CornerRadius = UDim.new(0, 10) }, nhomCai)\ntao(\"UIListLayout\", {\n    Padding = UDim.new(0, 0), SortOrder = Enum.SortOrder.LayoutOrder, HorizontalAlignment = Enum.HorizontalAlignment.Center,\n}, nhomCai)\nlocal thuTuCai = 0\nlocal function hangCai(h, click)\n    thuTuCai = thuTuCai + 1\n    if thuTuCai > 1 then\n        tao(\"Frame\", {\n            Size = UDim2.new(1, -24, 0, 1), BackgroundColor3 = C.vien, BorderSizePixel = 0, ZIndex = 13,\n            LayoutOrder = thuTuCai * 2 - 1,\n        }, nhomCai)\n    end\n    local r = tao(click and \"TextButton\" or \"Frame\", {\n        Size = UDim2.new(1, 0, 0, h), BackgroundTransparency = 1, BorderSizePixel = 0, ZIndex = 13,\n        LayoutOrder = thuTuCai * 2,\n    }, nhomCai)\n    if click then\n        r.Text = \"\"\n        r.AutoButtonColor = false\n        r.Activated:Connect(click)\n    end\n    return r\nend\nlocal function nhanHang(r, key, x, rong)\n    local l = tao(\"TextLabel\", {\n        Size = UDim2.new(1, -(rong or 66), 0, 40), Position = UDim2.fromOffset(x or 12, 0), BackgroundTransparency = 1,\n        TextXAlignment = Enum.TextXAlignment.Left, Font = Enum.Font.GothamMedium, TextSize = 12,\n        TextColor3 = C.chu, ZIndex = 14, RichText = true, TextTruncate = Enum.TextTruncate.AtEnd,\n    }, r)\n    NN(l, key)\n    return l\nend\nlocal function segment(r, y, items, isSel, onPick)\n    local nut = {}\n    local n = #items\n    local function ve()\n        for i, b in ipairs(nut) do\n            local on = isSel(items[i][1])\n            b.BackgroundColor3 = on and C.xanh or C.o\n            b.TextColor3 = on and C.trang or C.chu\n        end\n    end\n    for i, it in ipairs(items) do\n        local b = tao(\"TextButton\", {\n            Size = UDim2.new(1 / n, -((n - 1) * 6 + 24) / n, 0, 24),\n            Position = UDim2.new((i - 1) / n, 12 + (i - 1) * (6 - (n - 1) * 6 / n + 0), 0, y),\n            BackgroundColor3 = C.o, Font = Enum.Font.GothamMedium, TextSize = 11, TextColor3 = C.chu,\n            AutoButtonColor = false, BorderSizePixel = 0, ZIndex = 14,\n        }, r)\n        tao(\"UICorner\", { CornerRadius = UDim.new(0, 6) }, b)\n        if it[2] then NN(b, it[2]) else b.Text = it[3] end\n        b.Activated:Connect(function() onPick(it[1]); ve() end)\n        nut[#nut + 1] = b\n    end\n    ve()\n    return ve\nend\n\nlocal rowDark = hangCai(40)\nlocal lblDark = nhanHang(rowDark, \"toi\")\ndsNN[#dsNN] = nil\nlocal function chuDark() lblDark.Text = CFG.dark and T(\"sang\") or T(\"toi\") end\nchuDark()\nlocal swDark\n\nlocal function doiMau(dark)\n    local tu = dark and LIGHT or DARK\n    local dich = dark and DARK or LIGHT\n    local map = {}\n    for k, v in pairs(tu) do\n        if dich[k] and dich[k] ~= v then map[#map + 1] = { v, dich[k] } end\n    end\n    for k, v in pairs(dich) do C[k] = v end\n    local props = { \"BackgroundColor3\", \"TextColor3\", \"PlaceholderColor3\", \"ScrollBarImageColor3\", \"Color\" }\n    local function xl(o)\n        for _, p in ipairs(props) do\n            local ok, v = pcall(function() return o[p] end)\n            if ok and typeof(v) == \"Color3\" then\n                for _, m in ipairs(map) do\n                    if v == m[1] then pcall(function() o[p] = m[2] end) break end\n                end\n            end\n        end\n    end\n    xl(cua)\n    for _, o in ipairs(cua:GetDescendants()) do xl(o) end\nend\n\nswDark = taoSwitch(rowDark, CFG.dark, function(sw)\n    CFG.dark = not CFG.dark\n    sw.set(CFG.dark)\n    doiMau(CFG.dark)\n    chuDark()\n    luuCfg()\nend)\n\nlocal rowNgon = hangCai(64)\nnhanHang(rowNgon, \"ngonngu\")\nlocal veNgon = segment(rowNgon, 34, { { \"en\", \"en\" }, { \"vi\", \"vi\" } }, function(k) return CFG.lang == k end, function(k)\n    CFG.lang = k\n    datLaiChu()\n    chuDark()\n    locDanhSach()\n    luuCfg()\nend)\n\nlocal function dungTatCa()\n    for _, e in ipairs(TAT_CA) do dungScript(e) end\n    locDanhSach()\nend\nlocal rowDung = hangCai(40, dungTatCa)\nnhanHang(rowDung, \"dung\", 12, 24)\n\nlocal function khoiDongLai()\n    local url = HUB_URL\n    local ok = type(url) == \"string\" and url:sub(1, 4) == \"http\"\n    dongHub()\n    if ok then\n        task.defer(function()\n            pcall(function() loadstring(game:HttpGet(url))() end)\n        end)\n    end\nend\nlocal rowKd = hangCai(40, khoiDongLai)\nnhanHang(rowKd, \"khoidong\", 12, 24)\n\nlocal rowIsl = hangCai(40)\nnhanHang(rowIsl, \"island\")\ntaoSwitch(rowIsl, CFG.island, function(sw)\n    CFG.island = not CFG.island\n    sw.set(CFG.island)\n    luuCfg()\nend)\n\nlocal rowToc = hangCai(64)\nnhanHang(rowToc, \"tocdo\")\nsegment(rowToc, 34, { { 0.5, nil, \"0.5x\" }, { 1, nil, \"1x\" }, { 1.5, nil, \"1.5x\" }, { 2, nil, \"2x\" } },\n    function(k) return CFG.speed == k end, function(k)\n        CFG.speed = k\n        luuCfg()\n    end)\n\nlocal rowInfo = hangCai(40, function() datView(\"info\") end)\nnhanHang(rowInfo, \"thongtin\", 12, 40)\ntao(\"TextLabel\", {\n    Size = UDim2.fromOffset(24, 40), Position = UDim2.new(1, -30, 0, 0), BackgroundTransparency = 1,\n    Text = \">\", Font = Enum.Font.GothamBold, TextSize = 14, TextColor3 = C.phu, ZIndex = 14,\n}, rowInfo)\n\nlocal rowNhanh = hangCai(48)\ndo\n    local l = nhanHang(rowNhanh, \"nhanh\")\n    l.Size = UDim2.new(1, -66, 0, 28)\n    NN(tao(\"TextLabel\", {\n        Size = UDim2.new(1, -66, 0, 16), Position = UDim2.fromOffset(12, 26), BackgroundTransparency = 1,\n        TextXAlignment = Enum.TextXAlignment.Left, Font = Enum.Font.Gotham, TextSize = 10, TextColor3 = C.phu,\n        ZIndex = 14, TextTruncate = Enum.TextTruncate.AtEnd,\n    }, rowNhanh), \"nhanhmt\")\nend\ntaoSwitch(rowNhanh, CFG.fast, function(sw)\n    CFG.fast = not CFG.fast\n    sw.set(CFG.fast)\n    luuCfg()\nend)\n\nlocal function chuInfo(parent, order, key, size, font, mau, extra)\n    local l = tao(\"TextLabel\", {\n        Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundTransparency = 1,\n        TextXAlignment = Enum.TextXAlignment.Left, TextYAlignment = Enum.TextYAlignment.Top, Font = font,\n        TextSize = size, TextColor3 = mau, TextWrapped = true, ZIndex = 12, LayoutOrder = order,\n    }, parent)\n    if key then NN(l, key) end\n    return l\nend\nchuInfo(listInfo, 1, nil, 20, Enum.Font.GothamBold, C.chu).Text = \"f0nd Hub\"\nlocal lblVer = chuInfo(listInfo, 2, nil, 12, Enum.Font.GothamMedium, C.phu)\nlocal function chuVer() lblVer.Text = T(\"phienban\") .. \" \" .. PHIEN_BAN end\nchuVer()\nchuInfo(listInfo, 3, \"banquyen\", 12, Enum.Font.Gotham, C.chu)\nchuInfo(listInfo, 4, \"cam\", 12, Enum.Font.Gotham, C.chu)\nchuInfo(listInfo, 5, \"tg\", 12, Enum.Font.Gotham, C.phu)\nchuInfo(listInfo, 6, \"dichtv\", 12, Enum.Font.Gotham, C.phu)\nchuInfo(listInfo, 7, \"web\", 12, Enum.Font.GothamMedium, C.xanh)\nlocal datLaiChuGoc = datLaiChu\ndatLaiChu = function() datLaiChuGoc(); chuVer(); if capNhatIsland then capNhatIsland() end end\n\nlocal function keo(handle, target, onClick, chan)\n    local dragging, moved, startPos, startIn = false, false, nil, nil\n    handle.InputBegan:Connect(function(i)\n        if chan and chan() then return end\n        if i.UserInputType == Enum.UserInputType.MouseButton1 or i.UserInputType == Enum.UserInputType.Touch then\n            dragging, moved = true, false\n            startPos, startIn = target.Position, i.Position\n            i.Changed:Connect(function()\n                if i.UserInputState == Enum.UserInputState.End then\n                    local was = dragging\n                    dragging = false\n                    if was and not moved and onClick then onClick() end\n                end\n            end)\n        end\n    end)\n    ketNoiHub[#ketNoiHub + 1] = UIS.InputChanged:Connect(function(i)\n        if dragging and (i.UserInputType == Enum.UserInputType.MouseMovement or i.UserInputType == Enum.UserInputType.Touch) then\n            local d = i.Position - startIn\n            if d.Magnitude > 5 then moved = true end\n            if moved then\n                target.Position = UDim2.new(startPos.X.Scale, startPos.X.Offset + d.X, startPos.Y.Scale, startPos.Y.Offset + d.Y)\n            end\n        end\n    end)\nend\nkeo(keoVung, cua, nil, function() return busy or st ~= \"win\" end)\n\nlocal nutNoi = tao(\"TextButton\", {\n    Size = UDim2.fromOffset(46, 46), Position = UDim2.new(0, 14, 0.5, -23), BackgroundColor3 = C.xanh,\n    Text = \"f0nd\", Font = Enum.Font.GothamBold, TextSize = 12, TextColor3 = Color3.fromRGB(255, 255, 255),\n    AutoButtonColor = false, BorderSizePixel = 0, Visible = false,\n}, gui)\ntao(\"UICorner\", { CornerRadius = UDim.new(0, 12) }, nutNoi)\nlocal moNhanh\nkeo(nutNoi, nutNoi, function() if moNhanh then moNhanh() end end)\n\nlocal khoiDong\ndo\n    local PILL = Vector2.new(124, 30)\n    local BAR = Vector2.new(math.clamp(math.floor(vp.X - 24), 240, 340), 48)\n    local XAM = Color3.fromRGB(172, 172, 178)\n    local ISL_NEN = Color3.fromRGB(0, 0, 0)\n    local TRANG = Color3.fromRGB(255, 255, 255)\n    local function pPill() return UDim2.new(0.5, 0, 0, 8 + PILL.Y / 2) end\n    local function pBar() return UDim2.new(0.5, 0, 0, 8 + BAR.Y / 2) end\n    local posWin = cua.Position\n    local lastMode = \"win\"\n\n    local island = tao(\"Frame\", {\n        AnchorPoint = Vector2.new(0.5, 0.5), Position = pPill(), Size = UDim2.fromOffset(PILL.X, PILL.Y),\n        BackgroundColor3 = ISL_NEN, BorderSizePixel = 0, Visible = false, ZIndex = 20, ClipsDescendants = true,\n    }, gui)\n    local islCorner = tao(\"UICorner\", { CornerRadius = UDim.new(0, 15) }, island)\n    local islBtn = tao(\"TextButton\", {\n        Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, Text = \"\", ZIndex = 21, AutoButtonColor = false,\n    }, island)\n    local islIcon = tao(\"Frame\", {\n        Size = UDim2.fromOffset(22, 22), Position = UDim2.new(0, 6, 0.5, -11), BackgroundColor3 = C.xanh,\n        BorderSizePixel = 0, ZIndex = 22, BackgroundTransparency = 1,\n    }, island)\n    tao(\"UICorner\", { CornerRadius = UDim.new(1, 0) }, islIcon)\n    local islF = tao(\"TextLabel\", {\n        Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, Text = \"f\", Font = Enum.Font.GothamBlack,\n        TextSize = 13, TextColor3 = TRANG, ZIndex = 23, TextTransparency = 1,\n    }, islIcon)\n    local lblP = tao(\"TextLabel\", {\n        Size = UDim2.new(1, -38, 1, 0), Position = UDim2.fromOffset(32, 0), BackgroundTransparency = 1, Text = \"\",\n        TextXAlignment = Enum.TextXAlignment.Right, Font = Enum.Font.GothamMedium, TextSize = 11,\n        TextColor3 = TRANG, ZIndex = 22, TextTransparency = 1,\n    }, island)\n\n    local titleB = tao(\"TextLabel\", {\n        Size = UDim2.new(1, -130, 0, 18), Position = UDim2.fromOffset(44, 7), BackgroundTransparency = 1,\n        Text = \"f0nd Hub\", TextXAlignment = Enum.TextXAlignment.Left, Font = Enum.Font.GothamBold, TextSize = 13,\n        TextColor3 = TRANG, ZIndex = 22, TextTransparency = 1, TextTruncate = Enum.TextTruncate.AtEnd,\n    }, island)\n    local subB = tao(\"TextLabel\", {\n        Size = UDim2.new(1, -130, 0, 14), Position = UDim2.fromOffset(44, 25), BackgroundTransparency = 1,\n        Text = \"\", TextXAlignment = Enum.TextXAlignment.Left, Font = Enum.Font.Gotham, TextSize = 11,\n        TextColor3 = XAM, ZIndex = 22, TextTransparency = 1, TextTruncate = Enum.TextTruncate.AtEnd,\n    }, island)\n    local btn1 = tao(\"TextButton\", {\n        Size = UDim2.fromOffset(30, 30), Position = UDim2.new(1, -78, 0.5, -15), BackgroundColor3 = Color3.fromRGB(62, 62, 66),\n        Text = \"\", AutoButtonColor = false, BorderSizePixel = 0, ZIndex = 23, BackgroundTransparency = 1, Visible = false,\n    }, island)\n    tao(\"UICorner\", { CornerRadius = UDim.new(1, 0) }, btn1)\n    local sq = tao(\"Frame\", {\n        AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(10, 10),\n        BackgroundColor3 = TRANG, BorderSizePixel = 0, ZIndex = 24, BackgroundTransparency = 1,\n    }, btn1)\n    tao(\"UICorner\", { CornerRadius = UDim.new(0, 2) }, sq)\n    local btn2 = tao(\"TextButton\", {\n        Size = UDim2.fromOffset(30, 30), Position = UDim2.new(1, -42, 0.5, -15), BackgroundColor3 = Color3.fromRGB(62, 62, 66),\n        Text = \"\", AutoButtonColor = false, BorderSizePixel = 0, ZIndex = 23, BackgroundTransparency = 1, Visible = false,\n    }, island)\n    tao(\"UICorner\", { CornerRadius = UDim.new(1, 0) }, btn2)\n    local gt = tao(\"TextLabel\", {\n        Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, Text = \">\", Font = Enum.Font.GothamBold, TextSize = 15,\n        TextColor3 = TRANG, ZIndex = 24, TextTransparency = 1,\n    }, btn2)\n    local barItems = {\n        { titleB, \"TextTransparency\" }, { subB, \"TextTransparency\" }, { btn1, \"BackgroundTransparency\" },\n        { sq, \"BackgroundTransparency\" }, { btn2, \"BackgroundTransparency\" }, { gt, \"TextTransparency\" },\n    }\n    local pillItems = { { lblP, \"TextTransparency\" } }\n    local function fade(list, v, t)\n        for _, r in ipairs(list) do tw(r[1], t, { [r[2]] = v }, Enum.EasingStyle.Quad) end\n    end\n    local function btnVis(v) btn1.Visible = v; btn2.Visible = v end\n\n    capNhatIsland = function()\n        local b = 0\n        for _, e in ipairs(TAT_CA) do if e.chay then b = b + 1 end end\n        lblP.Text = (b == 0) and \"f0nd Hub\" or (b .. \" \" .. T(\"chay\"))\n        subB.Text = b .. \"/\" .. #TAT_CA .. \" \" .. T(\"bat\")\n    end\n    capNhatIsland()\n\n    local function fadeCua(v, t)\n        if CUA_CG then tw(cua, t, { GroupTransparency = v }, Enum.EasingStyle.Quad) end\n        tw(cuaStroke, t, { Transparency = v }, Enum.EasingStyle.Quad)\n    end\n    local function setCuaA(v)\n        if CUA_CG then cua.GroupTransparency = v end\n        cuaStroke.Transparency = v\n    end\n    local function geoCua(mode)\n        if mode == \"full\" then return UDim2.fromScale(0.5, 0.5), UDim2.fromScale(1, 1), 0 end\n        return posWin, UDim2.fromOffset(W, H), 12\n    end\n    local function setRadius(r, t)\n        tw(cuaC, t, { CornerRadius = UDim.new(0, r) })\n        for _, c in ipairs(innerC) do tw(c, t, { CornerRadius = UDim.new(0, r) }) end\n    end\n    local function seq()\n        gen = gen + 1\n        local my = gen\n        return function(t, f)\n            sau(t, function() if my == gen then f() end end)\n        end\n    end\n    local function islIn()\n        island.Visible = true\n        island.Size = UDim2.fromOffset(PILL.X * 0.4, PILL.Y * 0.4)\n        island.BackgroundTransparency = 1\n        islCorner.CornerRadius = UDim.new(0, 8)\n        islIcon.BackgroundTransparency = 1\n        islF.TextTransparency = 1\n        lblP.TextTransparency = 1\n        tw(island, 0.34, { Size = UDim2.fromOffset(PILL.X, PILL.Y), BackgroundTransparency = 0 }, Enum.EasingStyle.Back)\n        tw(islCorner, 0.34, { CornerRadius = UDim.new(0, 15) }, Enum.EasingStyle.Back)\n        tw(islIcon, 0.24, { BackgroundTransparency = 0 }, Enum.EasingStyle.Quad)\n        tw(islF, 0.24, { TextTransparency = 0 }, Enum.EasingStyle.Quad)\n        tw(lblP, 0.24, { TextTransparency = 0 }, Enum.EasingStyle.Quad)\n    end\n    local function setA(list, v) for _, r in ipairs(list) do r[1][r[2]] = v end end\n    local function islOut()\n        tw(islIcon, 0.12, { BackgroundTransparency = 1 }, Enum.EasingStyle.Quad)\n        tw(islF, 0.12, { TextTransparency = 1 }, Enum.EasingStyle.Quad)\n        tw(lblP, 0.12, { TextTransparency = 1 }, Enum.EasingStyle.Quad)\n        tw(island, 0.22, { Size = UDim2.fromOffset(PILL.X * 0.4, PILL.Y * 0.4), BackgroundTransparency = 1 }, Enum.EasingStyle.Quint)\n        tw(islCorner, 0.22, { CornerRadius = UDim.new(0, 8) }, Enum.EasingStyle.Quint)\n    end\n\n    local barToPill, barToWin\n    local function hienCua(tu)\n        local p, s, r = geoCua(lastMode)\n        cua.Position = tu\n        cua.Size = s\n        cuaC.CornerRadius = UDim.new(0, math.max(r, 12))\n        for _, c in ipairs(innerC) do c.CornerRadius = UDim.new(0, math.max(r, 12)) end\n        scale.Scale = 0.1\n        setCuaA(1)\n        cua.Visible = true\n        tw(cua, 0.46, { Position = p }, Enum.EasingStyle.Quint)\n        tw(scale, 0.46, { Scale = 1 }, Enum.EasingStyle.Quint)\n        sau(0.04, function() fadeCua(0, 0.3) end)\n        if r ~= 12 then setRadius(r, 0.46) end\n    end\n    local function pillToBar(auto)\n        busy = true\n        local at = seq()\n        fade(pillItems, 1, 0.1)\n        btnVis(true)\n        tw(island, 0.44, { Size = UDim2.fromOffset(BAR.X, BAR.Y), Position = pBar() }, Enum.EasingStyle.Back)\n        tw(islCorner, 0.44, { CornerRadius = UDim.new(0, 24) }, Enum.EasingStyle.Back)\n        at(0.14, function() fade(barItems, 0, 0.24) end)\n        if auto then\n            at(0.6, function() barToWin() end)\n        else\n            at(0.46, function() st = \"bar\"; busy = false end)\n            local my = gen\n            task.delay(5, function() if my == gen and st == \"bar\" and not busy then barToPill() end end)\n        end\n    end\n    barToPill = function()\n        busy = true\n        local at = seq()\n        fade(barItems, 1, 0.12)\n        at(0.12, function() btnVis(false) end)\n        tw(island, 0.38, { Size = UDim2.fromOffset(PILL.X, PILL.Y), Position = pPill() }, Enum.EasingStyle.Quint)\n        tw(islCorner, 0.38, { CornerRadius = UDim.new(0, 15) }, Enum.EasingStyle.Quint)\n        at(0.22, function() fade(pillItems, 0, 0.2) end)\n        at(0.42, function() st = \"pill\"; busy = false end)\n    end\n    barToWin = function()\n        busy = true\n        local at = seq()\n        fade(barItems, 1, 0.12)\n        fade(pillItems, 1, 0.1)\n        at(0.1, function() btnVis(false) end)\n        hienCua(pBar())\n        tw(islIcon, 0.18, { BackgroundTransparency = 1 }, Enum.EasingStyle.Quad)\n        tw(islF, 0.18, { TextTransparency = 1 }, Enum.EasingStyle.Quad)\n        tw(island, 0.3, { Size = UDim2.fromOffset(BAR.X * 0.5, BAR.Y * 0.5), BackgroundTransparency = 1 }, Enum.EasingStyle.Quint)\n        at(0.52, function() island.Visible = false; st = lastMode; busy = false end)\n    end\n    local function hideIsland()\n        busy = true\n        local at = seq()\n        if st == \"win\" then posWin = cua.Position end\n        lastMode = st\n        tw(cua, 0.4, { Position = pBar() }, Enum.EasingStyle.Quint)\n        tw(scale, 0.4, { Scale = 0.12 }, Enum.EasingStyle.Quint)\n        fadeCua(1, 0.28)\n        at(0.14, function()\n            island.Visible = true\n            island.Position = pBar()\n            island.Size = UDim2.fromOffset(BAR.X * 0.5, BAR.Y * 0.5)\n            island.BackgroundTransparency = 1\n            islCorner.CornerRadius = UDim.new(0, 14)\n            btnVis(true)\n            setA(barItems, 1)\n            tw(island, 0.4, { Size = UDim2.fromOffset(BAR.X, BAR.Y), BackgroundTransparency = 0 }, Enum.EasingStyle.Back)\n            tw(islCorner, 0.4, { CornerRadius = UDim.new(0, 24) }, Enum.EasingStyle.Back)\n            tw(islIcon, 0.24, { BackgroundTransparency = 0 }, Enum.EasingStyle.Quad)\n            tw(islF, 0.24, { TextTransparency = 0 }, Enum.EasingStyle.Quad)\n        end)\n        at(0.3, function() fade(barItems, 0, 0.24) end)\n        at(0.45, function() cua.Visible = false; scale.Scale = 1; st = \"bar\" end)\n        at(1.1, function() barToPill() end)\n    end\n\n    local function doiToan()\n        if busy or (st ~= \"win\" and st ~= \"full\") then return end\n        busy = true\n        local at = seq()\n        local tu = st\n        local den = (tu == \"win\") and \"full\" or \"win\"\n        if tu == \"win\" then posWin = cua.Position end\n        local p, s, r = geoCua(den)\n        tw(cua, 0.4, { Position = p, Size = s }, Enum.EasingStyle.Quint)\n        setRadius(r, 0.4)\n        at(0.42, function() st = den; busy = false end)\n    end\n\n    local function hideNoIsl()\n        busy = true\n        local at = seq()\n        if st == \"win\" then posWin = cua.Position end\n        lastMode = st\n        fadeCua(1, 0.2)\n        tw(scale, 0.22, { Scale = 0.85 })\n        at(0.22, function()\n            cua.Visible = false\n            nutNoi.Visible = true\n            st = \"hidden\"\n            busy = false\n        end)\n    end\n    moNhanh = function()\n        if st ~= \"hidden\" or busy then return end\n        busy = true\n        local at = seq()\n        nutNoi.Visible = false\n        cua.Visible = true\n        setCuaA(1)\n        fadeCua(0, 0.25)\n        tw(scale, 0.3, { Scale = 1 }, Enum.EasingStyle.Back)\n        at(0.3, function() st = lastMode; busy = false end)\n    end\n\n    local function anHub()\n        if busy or (st ~= \"win\" and st ~= \"full\") then return end\n        if CFG.island then hideIsland() else hideNoIsl() end\n    end\n\n    islBtn.Activated:Connect(function()\n        if busy then return end\n        if st == \"pill\" then pillToBar() elseif st == \"bar\" then barToWin() end\n    end)\n    btn1.Activated:Connect(function()\n        for _, e in ipairs(TAT_CA) do dungScript(e) end\n        locDanhSach()\n        capNhatIsland()\n    end)\n    btn2.Activated:Connect(function()\n        if not busy and st == \"bar\" then barToWin() end\n    end)\n    btnAn.Activated:Connect(anHub)\n    btnTo.Activated:Connect(doiToan)\n\n    khoiDong = function()\n        scale.Scale = 1\n        lastMode = \"win\"\n        if CFG.island then\n            busy = true\n            st = \"pill\"\n            cua.Visible = false\n            setCuaA(1)\n            local at = seq()\n            islIn()\n            at(0.4, function() pillToBar(true) end)\n        else\n            st = \"win\"\n            cua.Visible = true\n            scale.Scale = 0.9\n            setCuaA(1)\n            fadeCua(0, 0.25)\n            tw(scale, 0.35, { Scale = 1 }, Enum.EasingStyle.Back)\n        end\n    end\nend\n\ndongHub = function()\n    for _, e in ipairs(TAT_CA) do dungScript(e) end\n    for _, c in ipairs(ketNoiHub) do pcall(function() c:Disconnect() end) end\n    pcall(function() gui:Destroy() end)\n    GENV.__AIO_HUB_DONG = nil\nend\nGENV.__AIO_HUB_DONG = dongHub\nbtnDong.Activated:Connect(dongHub)\n\nlocal CHAN_TEN = {\n    RobloxGui = true, PlayerList = true, TopBarApp = true, Chat = true, BubbleChat = true,\n    RobloxPromptGui = true, PurchasePromptApp = true, DevConsoleMaster = true, ThemeProvider = true,\n    RobloxLoadingGui = true, ScreenshotHud = true, ControlGui = true, RobloxNetworkPauseNotification = true,\n}\n\nlocal function nhanGui(g)\n    task.defer(function()\n        if g == gui or daNhan[g] or CHAN_TEN[g.Name] or not g:IsA(\"ScreenGui\") then return end\n        local chon, now = nil, os.clock()\n        for _, e in ipairs(TAT_CA) do\n            if e.chay and e.batDau and now - e.batDau <= CUA_SO_NHAN and (not chon or e.batDau > chon.batDau) then\n                chon = e\n            end\n        end\n        if not chon or not chon.guis then return end\n        daNhan[g] = chon\n        chon.guis[#chon.guis + 1] = g\n        quetGoc(chon, g)\n    end)\nend\n\nlocal function noiCha(c)\n    if c then\n        pcall(function() ketNoiHub[#ketNoiHub + 1] = c.ChildAdded:Connect(nhanGui) end)\n    end\nend\nnoiCha(CoreGui)\nif cha ~= CoreGui and cha ~= LP:FindFirstChild(\"PlayerGui\") then noiCha(cha) end\n\nveLoc()\nhienTab(tabs[1] or \"\")\ndatLaiChu()\nkhoiDong()\n\ndo\n    local canDich = false\n    for _, e in ipairs(TAT_CA) do\n        if e.cfg.dich then canDich = true break end\n    end\n    if canDich then task.delay(1.5, function() pcall(layDich) end) end\nend\n";

export default {
  async fetch(req, env, ctx) {
    if (/^\/hk\//.test(new URL(req.url).pathname)) return hkRoute(req, env);
    if (/^\/hub\//.test(new URL(req.url).pathname)) { const cr0 = await hcServe(req, env, ctx); if (cr0) return cr0; const hr = await hubServe(req, env, ctx); if (hr) return hr; }
    if (/^\/ps\//.test(new URL(req.url).pathname)) { const pr = await psServe(req, env, ctx); if (pr) return pr; }
    if (/^\/api-hub\//.test(new URL(req.url).pathname)) { const cr = await hcServe(req, env, ctx); if (cr) return cr; }
    if (req.method === "GET" && new URL(req.url).searchParams.get("a") === "bgimg") return bgProxy(req, ctx);
    const origin = req.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGIN || "").split(",").map(s => s.trim().replace(/\/+$/, "")).filter(Boolean);
    const cors = {
      "Access-Control-Allow-Origin": !allowed.length ? "*" : allowed.includes(origin) ? origin : allowed[0],
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
      "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
      "Cross-Origin-Resource-Policy": "cross-origin"
    };
    const send = (code, body) => new Response(code === 204 ? null : JSON.stringify(body), {status: code, headers: {...cors, "Content-Type": "application/json"}});
    try {
      if (req.method === "OPTIONS") return send(204);
      const isGet = req.method === "GET";
      if (!isGet && req.method !== "POST") throw new E("method", 405);
      if (allowed.length && origin && !allowed.includes(origin)) throw new E("origin", 403);
      const miss = [];
      if (!env.DB) miss.push("DB");
      if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 16) miss.push("SESSION_SECRET");
      if (!env.GOOGLE_CLIENT_ID) miss.push("GOOGLE_CLIENT_ID");
      if (!env.ADMIN_EMAIL) miss.push("ADMIN_EMAIL");
      if (miss.includes("DB") || miss.includes("SESSION_SECRET")) {
        if (isGet && new URL(req.url).searchParams.get("a") === "cfg") return send(200, {cfgerr: 1, miss});
        throw new E("config", 500);
      }
      await init(env.DB);
      let q;
      if (isGet) q = Object.fromEntries(new URL(req.url).searchParams);
      else {
        let raw = "";
        try { raw = await req.text(); } catch (e) { raw = ""; }
        if (raw.length > BODY_MAX) throw new E("big", 413);
        try { q = JSON.parse(raw); } catch (e) { q = {}; }
        if (!q || typeof q !== "object") q = {};
      }
      const a = typeof q.a === "string" ? q.a : "";
      const ip = req.headers.get("CF-Connecting-IP") || "0";
      floodChk(ip);
      const gp = HV_FREE.has(a) ? "" : await hvKind(env, q.hv, ip);
      if (isGet && a !== "cfg") {
        if (gp !== "a" && await ipBanned(env, ip)) throw new E("ipban", 403);
        if (!gp && !HV_FREE.has(a) && await tsLive(env)) throw new E("hv", 403);
      }
      const ecK = isGet && (a === "all" || a === "tags") && /^\d{1,20}$/.test(q.pv || "") ? new Request("https://edge.invalid/" + a + "?" + new URLSearchParams({cursor: String(q.cursor || "0"), since: String(parseInt(q.since, 10) || 0), pv: q.pv, sec: String(q.sec || "")})) : null;
      if (ecK) { try { const hit = await (/** @type {any} */ (caches)).default.match(ecK); if (hit) return new Response(hit.body, {status: 200, headers: {...cors, "Content-Type": "application/json"}}); } catch (e) {} }
      const fn = Object.prototype.hasOwnProperty.call(H, a) ? H[a] : null;
      if (!fn) throw new E("unknown", 404);
      if (isGet !== GET_OK.has(a)) throw new E("method", 405);
      let tok = null, user = null;
      if (!isGet && !AUTH_A.has(a)) {
        tok = await readToken(env, q.t);
        user = tok ? await loadUser(env, tok.uid) : null;
        if (user && user.sv !== tok.sv) user = null;
        if (user && user.banned && a !== "me" && a !== "logout") throw new E("banned", 403);
      }
      if (!isGet) {
        const adm = !!(user && user.admin);
        if (!adm && await ipBanned(env, ip)) throw new E("ipban", 403);
        if (!adm && !gp && !HV_FREE.has(a) && await tsLive(env)) throw new E("hv", 403);
      }
      await guardQ(env, q, user, ip, isGet);
      if (!isGet && user && user.admin) memC.clear();
      const wait = p => { try { ctx.waitUntil(p); } catch (e) {} return p; };
      let out = await fn({env, q, user, tok, ip, wait, cc: req.headers.get("CF-IPCountry") || ""});
      if (a === "cfg") out = {...out, ipban: await ipBanned(env, ip), ...(miss.length ? {cfgerr: 1, miss} : {})};
      else if (a === "me" && user && user.admin && out && out.user) out = {...out, hv: await hvMake(env, ip, "a")};
      if (user) ipLog(env, user.uid, ip, wait);
      else if (AUTH_A.has(a) && out && out.token) { const tk = await readToken(env, out.token); if (tk) ipLog(env, tk.uid, ip, wait); }
      if (!isGet && PV_MUT.has(a) && user && user.admin) {
        const nv = String(Date.now()), sq = "INSERT INTO cfgs(k, v) VALUES(?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v";
        if (a === "psavepost" && !q.id) await env.DB.prepare(sq).bind("pv", nv).run();
        else await env.DB.batch([env.DB.prepare(sq).bind("pv", nv), env.DB.prepare(sq).bind("pvf", nv)]);
        memC.clear();
      }
      if (ecK && q.pv === await H.pv({env}).then(x => x.v)) { try { ctx.waitUntil((/** @type {any} */ (caches)).default.put(ecK, new Response(JSON.stringify(out), {headers: {"Content-Type": "application/json", "Cache-Control": "public, max-age=86400"}}))); } catch (e) {} }
      if (!HV_FREE.has(a) && await tsLive(env) && out && typeof out === "object" && !out.hv && typeof q.hv === "string" && gp === "h") {
        const ex = +q.hv.split(".")[0];
        if (ex - Date.now() < HV_TTL / 2) out = {...out, hv: await hvMake(env, ip, "h")};
      }
      return send(200, out);
    } catch (e) {
      if (e instanceof E) return send(e.status, e.d ? {error: e.code, d: e.d} : {error: e.code});
      const em = String(e && e.message || "");
      return send(500, /quota|limit|too many|exceeded|storage|SQLITE_FULL|D1_/i.test(em) ? {error: "server", d: "quota"} : {error: "server"});
    }
  },
  async scheduled(event, env, ctx) {
    try {
      await init(env.DB);
      ctx.waitUntil(gvFinish(env, true));
      ctx.waitUntil(env.DB.prepare("DELETE FROM ipl WHERE lt<?").bind(Date.now() - 90 * DAY).run().catch(() => {}));
    } catch (e) {}
  }
};
