"use strict";
// Avisos do Windows quando o jogo não está na tela, e o empurrão de 30 em 30 segundos quando o Chrome desacelera a aba.
const JOGO = "https://legendsidle.lol/*", abas = () => chrome.tabs.query({ url: JOGO });
async function mostrar(m) { const [a] = await abas(); if (a) { await chrome.tabs.update(a.id, { active: true }); await chrome.windows.update(a.windowId, { focused: true }).catch(() => { }); chrome.tabs.sendMessage(a.id, m).catch(() => { }); } }
chrome.runtime.onMessage.addListener((m, q, r) => {
  if (q.id !== chrome.runtime.id || !m) return;
  // Com a janela coberta o Chrome atrasa os relógios da página. O daqui não atrasa.
  if (m.t === "espera") { setTimeout(() => r(1), Math.min(20000, +m.ms || 0)); return true; }
  // Diário: fica guardado dentro da extensão. Só vira arquivo quando a pessoa clica em Salvar diário.
  if (m.t === "diario") { const n = ["skills", "historico", "xp", "colecao", "perfil", "perfilb"].includes(m.nome) ? m.nome : "montagem"; chrome.storage.local.set({ ["pwArq_" + n]: String(m.texto).slice(0, 3e5) }).then(() => r({ ok: true }), e => r({ ok: false, erro: String(e) })); return true; }
  if (m.t === "salvaDiario") { chrome.storage.local.get(null).then(q => { const tx = Object.keys(q).filter(k => k.startsWith("pwArq_")).map(k => `######## ${k.slice(6)}\n${q[k]}`).join("\n\n") || "Diário vazio."; const b = new TextEncoder().encode(tx); let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return chrome.downloads.download({ url: "data:text/plain;charset=utf-8;base64," + btoa(s), filename: "PINKWARD/diario.txt", conflictAction: "overwrite", saveAs: false }); }).then(() => r({ ok: true }), e => r({ ok: false, erro: String(e) })); return true; }
  // Limpar cache: apaga os diários que a própria PINKWARD gravou nos Downloads. Mais nada.
  if (m.t === "limpar") { chrome.storage.local.get(null).then(q => chrome.storage.local.remove(Object.keys(q).filter(k => k.startsWith("pwArq_")))).catch(() => { }); chrome.downloads.search({ filenameRegex: "diario-pinkward[\\\\/]+diario(-[a-z]+)?\\.txt$" }).then(async l => { let n = 0; for (const o of l) if (o.byExtensionId === chrome.runtime.id) { if (o.exists) await chrome.downloads.removeFile(o.id).then(() => n++, () => { }); await chrome.downloads.erase({ id: o.id }).catch(() => { }); } r({ ok: true, n }); }, e => r({ ok: false, erro: String(e) })); return true; }
  if (m.t === "novaV") { verNova(true).then(q => r({ ok: !!(q && !q.falhou), v: q && q.v }), () => r({ ok: false })); return true; }
  if (m.t !== "windows") return;
  const id = "pw|" + (m.aba || "calls") + "|" + Date.now(); chrome.notifications.create(id, { type: "basic", iconUrl: /^data:image\/png/.test(m.foto || "") ? m.foto : chrome.runtime.getURL("icones/128.png"), title: String(m.titulo).slice(0, 110), message: String(m.texto).slice(0, 260), contextMessage: "PINKWARD", silent: !m.som }).then(() => { setTimeout(() => chrome.notifications.clear(id), 3000); r({ ok: true }); }, e => r({ ok: false, erro: String(e) })); return true;
});
chrome.notifications.onClicked.addListener(id => { chrome.notifications.clear(id); mostrar({ t: "abrir", aba: id.split("|")[1] }); });
chrome.action.onClicked.addListener(() => mostrar({ t: "abrir", aba: "calls" }));
chrome.alarms.get("olhar").then(a => a || chrome.alarms.create("olhar", { periodInMinutes: .5 })); // criar de novo a cada vez que eu acordo zerava a contagem
chrome.alarms.onAlarm.addListener(async () => { for (const a of await abas()) chrome.tabs.sendMessage(a.id, { t: "olhar" }).catch(() => { }); });

/* Atualização sozinha: quando os arquivos da pasta mudam, ela confere se chegaram inteiros e se recarrega.
   Não baixa nada da internet: só lê a própria pasta. versao.json tem o número e a impressão de cada arquivo. */
const daPasta = f => fetch(chrome.runtime.getURL(f), { cache: "no-store" });
async function inteira(v) { for (const [f, h] of Object.entries(v.f || {})) { const b = await (await daPasta(f)).arrayBuffer(), d = await crypto.subtle.digest("SHA-256", b); if ([...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join("") !== h) return false; } return (await (await daPasta("manifest.json")).json()).version === v.v; }
let vendoV = false; async function atualizar() {
  if (vendoV) return; vendoV = true; try {
    const v = await (await daPasta("versao.json")).json(), eu = chrome.runtime.getManifest().version; if (!v || !v.v || !v.f || v.v === eu || !await inteira(v)) return;
    for (const a of await abas()) if (await chrome.tabs.sendMessage(a.id, { t: "ocupada" }).catch(() => false)) { chrome.tabs.sendMessage(a.id, { t: "espera1", v: v.v }).catch(() => { }); return; } // trabalhando ou com ela mexendo: fica pra depois
    await chrome.storage.local.set({ pwNova: { de: eu, para: v.v, em: Date.now() } }); chrome.runtime.reload();
  } catch { } finally { vendoV = false; }
}
chrome.alarms.onAlarm.addListener(atualizar);
chrome.runtime.onInstalled.addListener(async () => { const { pwNova } = await chrome.storage.local.get("pwNova"); if (!pwNova || Date.now() - pwNova.em > 12e4) return; for (const a of await abas()) chrome.tabs.reload(a.id).catch(() => { }); });

/* Versão nova: lê só um número no GitHub da PINKWARD. Não manda nada, não baixa arquivo e não roda nada de fora. */
const AVISO = "https://raw.githubusercontent.com/melinha-legendsidle/pinkward/main/aviso.json", QUAL = chrome.runtime.getURL("").startsWith("moz-") ? "firefox" : "chrome";
async function verNova(ja) {
  const { pwVer: a } = await chrome.storage.local.get("pwVer"); if (!ja && a && Date.now() - a.em < (a.falhou ? 18e5 : 108e5)) return a;
  if (!ja) { const { pw } = await chrome.storage.local.get("pw"); if (pw && pw.regras && pw.regras.novaV === false) return a; }
  let n; try {
    const r = await fetch(AVISO, { cache: "no-store", credentials: "omit" }); if (!r.ok) throw r.status; const j = await r.json(), v = j && j[QUAL]; if (typeof v !== "string" || !/^\d{1,4}(\.\d{1,4}){1,3}$/.test(v)) throw "formato";
    const o = j.novo || {}, tx = {}; for (const l of ["pt", "en", "es", "fr", "de", "tr", "ru", "zh", "ja", "ko", "vi", "id"]) if (typeof o[l] === "string") tx[l] = o[l].slice(0, 160); n = { v, tx, em: Date.now() };
  } catch { n = { ...(a || {}), em: Date.now(), falhou: true }; }
  await chrome.storage.local.set({ pwVer: n }); return n;
}
chrome.alarms.onAlarm.addListener(() => { verNova().catch(() => { }); }); verNova().catch(() => { });
