"use strict";
// Avisos do Windows quando o jogo não está na tela, e o empurrão de 30 em 30 segundos quando o Chrome desacelera a aba.
const JOGO = "https://legendsidle.lol/*", abas = () => chrome.tabs.query({ url: JOGO });
async function mostrar(m) { const [a] = await abas(); if (a) { await chrome.tabs.update(a.id, { active: true }); await chrome.windows.update(a.windowId, { focused: true }).catch(() => { }); chrome.tabs.sendMessage(a.id, m).catch(() => { }); } }
chrome.runtime.onMessage.addListener((m, q, r) => {
  if (q.id !== chrome.runtime.id || !m) return;
  // Com a janela coberta o Chrome atrasa os relógios da página. O daqui não atrasa.
  if (m.t === "espera") { setTimeout(() => r(1), Math.min(20000, +m.ms || 0)); return true; }
  // Diário da última montagem, gravado na pasta da PINKWARD. Só itens, Poder e passos: nada de chat nem de conta.
  if (m.t === "diario") { const b = new TextEncoder().encode(String(m.texto).slice(0, 6e5)); let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); chrome.downloads.download({ url: "data:text/plain;charset=utf-8;base64," + btoa(s), filename: "PINKWARD/diario" + (["skills", "historico", "xp"].includes(m.nome) ? "-" + m.nome : "") + ".txt", conflictAction: "overwrite", saveAs: false }).then(() => r({ ok: true }), e => r({ ok: false, erro: String(e) })); return true; }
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
