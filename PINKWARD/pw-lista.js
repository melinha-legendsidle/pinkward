"use strict";
// A LISTA DE PRIORIDADE: o coração da PINKWARD.
//   1. A lista de cada campeão vem da wiki, não do que ela tem: conjunto do caminho, o que combina com a árvore, conjuntos dos outros caminhos e família dele. Só lendário (a 7ª vaga é de bota).
//   2. Quem manda é o Poder que o jogo mostra. A wiki e a letra (D < C < B < A < S < SS < SSS) servem de palpite pro que o jogo ainda não mostrou, e de desempate.
//   3. O estoque é um só: baú, mochila e o corpo dos quatro.
//   4. A divisão é a de maior Poder pro TIME inteiro. O que um campeão veste só sai se entrar coisa melhor nele: ninguém cai pra outro subir.
// Só contas, nada mexe na página. O mesmo estado dá sempre a mesma resposta.
const PWL = (() => {
  const { I, C } = PW, BASE = { l: 1, e: .5, b: .25, t: .5 }, chave = PW.chaveI, bota = x => I[x.id][1] === "t", lend = x => I[x.id][1] === "l", nomeA = a => a.replace(/\s*[+\-−]?\d.*$/, "").trim(), pesos = {}, idx = l => PW.LETRAS.indexOf(l);
  // Quanto cada motivo pesa. A distância entre o primeiro e o último é menor que a de uma letra pra outra: por isso a letra sempre manda.
  const MOT = { pino: 1, voce: 1, conj: 1, arv: .985, arv2: .97, cam: .955, fam: .94 };
  function peso(id, p) { return pesos[id + p] ||= (() => { const n = {}; for (const k of C[id].p[p].s) for (const a of I[k][4]) n[nomeA(a)] = (n[nomeA(a)] || 0) + 1; const mx = Math.max(...Object.values(n), 1); for (const a in n) n[a] = Math.min(1, n[a] / (mx * .6)); return n; })(); }
  const encaixe = (id, p, k) => { const w = peso(id, p), at = I[k][4]; return at.length ? at.reduce((s, a) => s + (w[nomeA(a)] || 0), 0) / at.length : .4; };
  // Item de AP em caminho de AD (e o contrário) não entra só por ser da família.
  const contra = (id, p, k) => { const w = peso(id, p), at = I[k][4].map(nomeA), ap = w["Poder de habilidade"] || 0, ad = w["Dano de ataque"] || 0, iap = at.includes("Poder de habilidade"), iad = at.some(a => /^(Dano de ataque|Chance de crítico|Letalidade|Penetração de armadura)/.test(a)); return (ad > ap && iap && !iad) || (ap > ad && iad && !iap); }, serve = (id, p, k) => encaixe(id, p, k) >= .4 && !contra(id, p, k);
  const faixaDe = (x, m) => +(m.faixas || {})[chave(x)] || 0;
  /* ---- a lista pela wiki: { item: [motivos] } ---- */
  function tipos(c, m) {
    const e = ((m.edit || {})[c.id]) || {}, r = {}, poe = (k, t, txt) => { if (I[k] && (lend({ id: k }) || bota({ id: k }) || t === "pino" || t === "voce")) (r[k] ||= []).push({ t, txt }); }, P = C[c.id].p[c.p];
    for (const k in e.pino || {}) poe(k, "pino", "você fixou"); for (const k in e.ac || {}) poe(k, "pino", "prioridade da Irelia, ao acertar"); for (const k in e.mais || {}) poe(k, "voce", "você pôs na lista"); for (const k of P.s) poe(k, "conj", `conjunto do caminho ${P.n}`);
    C[c.id].p.forEach((q, j) => { for (const t of q.t) for (const k of t[7]) { const tem = (c.arv || {})[t[0]] > 0; if (tem || j === c.p) poe(k, tem ? "arv" : "arv2", tem ? `combina com ${t[1]}, que já está na árvore` : `vai combinar com ${t[1]}`); } });
    C[c.id].p.forEach(q => { if (q !== P) for (const k of q.s) if (r[k] || serve(c.id, c.p, k)) poe(k, "cam", `conjunto do caminho ${q.n}`); });
    for (const k in I) if (lend({ id: k }) && !r[k]) { const f = I[k][2].split(", ").find(x => x && C[c.id].f.includes(x)); if (f && serve(c.id, c.p, k)) poe(k, "fam", `família ${f}, que é ${PW.ge(c.id, "dele")}`); }
    if (Object.keys(r).some(k => bota({ id: k }))) for (const k in I) if (bota({ id: k }) && !r[k] && serve(c.id, c.p, k)) poe(k, "fam", "bota que serve " + PW.ge(c.id, "nele"));
    for (const k in e.fora || {}) delete r[k]; return r;
  }
  const cT = new Map(), tiposM = (c, m) => { const z = m._t ||= {}, q = c.id + c.p; if (z[q]) return z[q]; const k = q + JSON.stringify([c.arv, (m.edit || {})[c.id]]); if (!cT.has(k)) { if (cT.size > 40) cT.clear(); cT.set(k, tipos(c, m)); } return z[q] = cT.get(k); };
  const motivo = mo => mo ? Math.max(...mo.map(z => MOT[z.t])) : 0, ord = mo => ["pino", "voce", "conj", "arv", "arv2", "cam", "fam"].findIndex(t => mo.some(z => z.t === t));
  // A ordem ideal, sem olhar o que ela tem: pelo motivo e, dentro dele, pela ordem da wiki.
  function ideal(c, m) { const t = tiposM(c, m), s = C[c.id].p[c.p].s, v = k => t[k].length + encaixe(c.id, c.p, k), l = Object.keys(t).sort((a, b) => ord(t[a]) - ord(t[b]) || (s.includes(a) && s.includes(b) ? s.indexOf(a) - s.indexOf(b) : v(b) - v(a)) || (a < b ? -1 : 1)); return { itens: l.filter(k => !bota({ id: k })), botas: l.filter(k => bota({ id: k })) }; }
  // Força pela wiki: letra, refino e o quanto a faixa já ficou pra trás. Faixa maior não vale mais que letra maior.
  function nota(c, x, m) { const mo = tiposM(c, m)[x.id], fx = faixaDe(x, m) || Math.min(I[x.id][3] || 1, 50); return BASE[I[x.id][1]] * PW.forca(x.l, x.r) * PW.forcaDaFaixa(fx, c.nivel) * (mo ? motivo(mo) + .004 * Math.min(2, mo.length - 1) : .4 + .35 * encaixe(c.id, c.p, x.id)); }
  // A escala de Poder de cada um: a do time inteiro, ajustada pelo nível, com só um pouco de folga por campeão. Assim um palpite nunca faz item trocar de dono à toa.
  const nivelE = n => 20 + Math.max(1, n) * 2.2; function escala(c, m) { const q = m.time.filter(y => (m.cal || {})[y.id]).map(y => m.cal[y.id] / nivelE(y.nivel)).sort((a, b) => a - b), g = q.length ? q[q.length >> 1] : 1, eu = (m.cal || {})[c.id]; return nivelE(c.nivel) * (eu ? Math.max(g * .92, Math.min(g * 1.08, eu / nivelE(c.nivel))) : g); }
  // Poder do item nesse campeão: o que o jogo já mostrou, ou a força na mesma escala.
  function valor(c, x, m) { const z = m.pod && m.pod(c.id, chave(x)); if (z !== undefined) return { v: z, lido: true }; const ex = m.fk ? m.fk(c.id, chave(x)) : 0, q = ((m.med || {})[c.id] || {})[chave(x)]; if (q && Math.abs(q.n - c.nivel) <= 15) return { v: q.v + ex, lido: true }; const p = ((m.piso || {})[c.id] || {})[chave(x)], v = nota(c, x, m) * escala(c, m); return { v: (p && Math.abs(p[1] - c.nivel) <= 15 ? Math.max(v, p[0]) : v) + ex, lido: false }; }
  // Nível que o item pede. Sem saber a faixa: quem veste já provou que pode, e no baú vale o nível de quem estava em foco quando eu olhei.
  const DEG = [500, 450, 400, 350, 300, 250, 200, 150, 100, 50, 20, 1], pede = (o, m, donoNv) => { const f = Math.max(o.x.min || 0, faixaDe(o.x, m)); if (f) return f; if (o.dono && o.dono !== "bau") return donoNv >= 50 ? 50 : 1; return o.x.ate ? DEG.find(n => n <= o.x.ate) : 0; };
  /* ---- estoque único: baú, mochila e o corpo dos quatro ---- */
  function estoque(m) { let u = 0; return [...(m.bau || []).map(x => ({ x, dono: "bau", u: ++u })), ...m.bolsa.map(x => ({ x, dono: "", u: ++u })), ...m.time.flatMap(c => (c.veste || []).map(x => ({ x, dono: c.id, u: ++u })))]; }
  // Tudo que cada um pode usar, com o peso que vai pra divisão. Peça vestida só troca de dono se o jogo já mostrou que vale mais no outro; palpite não basta.
  // Do mesmo item, a cópia x é igual ou melhor que a y? (letra, refino e faixa)
  const melhorQue = (x, y, m) => { const fx = faixaDe(x, m), fy = faixaDe(y, m); return x.id === y.id && chave(x) !== chave(y) && idx(x.l) >= idx(y.l) && (x.r || 0) >= (y.r || 0) && !(fx && fy && fx < fy); };
  function opcoes(m, est, preso = new Set()) {
    const porId = {}; for (const o of est) (porId[o.x.id] ||= new Map()).set(chave(o.x), o.x);
    const nv = Object.fromEntries(m.time.map(c => [c.id, c.nivel])), r = {}; for (const c of m.time) {
      const t = tiposM(c, m), e = ((m.edit || {})[c.id]) || {}, id0 = ideal(c, m), l = [];
      // Se uma cópia pior sobe, a melhor sobe pelo menos o mesmo tanto. Um teste antigo não pode fazer a pior passar na frente.
      const ex0 = (m.exato || {})[c.id] || {}, piores = x => [...porId[x.id].values()].filter(y => melhorQue(x, y, m)), exDe = x => { const a = ex0[chave(x)], b = Math.max(-1e9, ...piores(x).map(y => ex0[chave(y)]).filter(d => d >= 1)); return b >= 1 ? Math.max(a ?? b, b) : a; }, subiu = x => piores(x).some(y => ex0[chave(y)] >= 1); for (const o of est) {
        const meu = o.dono === c.id; if (m.soMeu && o.dono && o.dono !== "bau" && !meu) continue; const mo = t[o.x.id], ac = !!(e.ac || {})[o.x.id], pino = ac || !!(e.pino || {})[o.x.id]; if ((e.fora || {})[o.x.id]) continue; const vai = !meu && !!(m.entra && m.entra[c.id] && m.entra[c.id].has(o.x)); if (!meu && (pede(o, m, nv[o.dono]) > c.nivel || ((m.nao || {})[c.id] || {})[chave(o.x)] > c.nivel)) continue; if (!meu && !mo && !lend(o.x) && !bota(o.x)) continue; if (!meu && preso.has(o.x)) continue; if (!meu && !pino && !vai && m.velho && m.velho.has(chave(o.x)) && !subiu(o.x)) continue; if (!meu && !pino && !vai && m.exato && (exDe(o.x) ?? 9) < 1) continue;
        const gem = !meu && (c.veste || []).some(y => chave(y) === chave(o.x)), gd = gem ? ex0[chave(o.x)] : 0; if (gem && !(gd >= 1)) continue; // igual à que ele já veste: só entra se o jogo mostrou que rende mais
        const fx1 = vai || (meu && !pino && !!((m.fixa || {})[c.id] || {})[o.x.id]), q = (z => { for (const y of piores(o.x)) { const v = valor(c, y, m).v; if (v > z.v) z = { v, lido: z.lido }; } return gem ? { v: z.v + gd, lido: true } : z; })(valor(c, o.x, m)), bom = !!mo && (lend(o.x) || bota(o.x) || pino || (e.mais || {})[o.x.id]);
        l.push({ o, mo, bom, pino: pino || fx1, vai, ac, v: q.v, lido: q.lido, forte: !!mo, pos: mo ? id0[bota(o.x) ? "botas" : "itens"].indexOf(o.x.id) + 1 : 99, w: q.v * (bom ? 1 : q.lido ? .99 : .95) * (q.lido ? 1 + .003 * (idx(o.x.l) - 3) : 1 + .02 * (idx(o.x.l) - 3)) * (meu ? 1.02 : 1) + (pino || fx1 ? 1e6 : 0) + (ac ? 20 * q.v : 0) + (mo ? 1e-3 * (60 - Math.min(59, id0.itens.indexOf(o.x.id))) : 0) });
      }
      r[c.id] = l.sort((a, b) => b.w - a.w || a.o.u - b.o.u);
    } return r;
  }
  /* ---- a divisão de maior soma: cada peça vai pra um campeão só, sem repetir item, 6 espaços e uma bota. Fluxo de custo mínimo, então é a melhor de todas, não um palpite. ---- */
  function melhorDivisao(ids, L, mult) {
    const N = [], arestas = [], no = k => { let i = N.indexOf(k); if (i < 0) { i = N.length; N.push(k); viz.push([]); } return i; }, viz = [], liga = (a, b, cap, custo, y) => { viz[a].push(arestas.length); arestas.push({ a, b, cap, custo, y }); viz[b].push(arestas.length); arestas.push({ a: b, b: a, cap: 0, custo: -custo }); }, S = no("S"), T = no("T"), feito = new Set(), mapa = new Map(), no2 = k => { if (!mapa.has(k)) { mapa.set(k, N.length); N.push(k); viz.push([]); } return mapa.get(k); };
    for (const id of ids) { liga(no2("l" + id), T, 6, 0); liga(no2("t" + id), T, 1, 0); for (const y of L[id]) { const p = no2("p" + y.o.u); if (!feito.has(p)) { feito.add(p); liga(S, p, 1, 0); } const ci = "i" + id + "|" + y.o.x.id, novo = !mapa.has(ci), q = no2(ci); if (novo) liga(q, no2((bota(y.o.x) ? "t" : "l") + id), 1, 0); liga(p, q, 1, -y.w * (mult[id] || 1), { id, y }); } }
    for (let g = 0; g < 7 * ids.length; g++) { const d = new Array(N.length).fill(Infinity), de = new Array(N.length).fill(-1), fila = [S], na = new Set([S]); d[S] = 0; while (fila.length) { const a = fila.shift(); na.delete(a); for (const e of viz[a]) { const r = arestas[e]; if (r.cap > 0 && d[a] + r.custo < d[r.b] - 1e-7) { d[r.b] = d[a] + r.custo; de[r.b] = e; if (!na.has(r.b)) { na.add(r.b); fila.push(r.b); } } } } if (!(d[T] < -1e-6)) break; for (let v = T; v !== S; v = arestas[de[v]].a) { arestas[de[v]].cap--; arestas[de[v] ^ 1].cap++; } }
    const r = Object.fromEntries(ids.map(id => [id, []])); for (const e of arestas) if (e.y && !e.cap) r[e.y.id].push(e.y.y); for (const id of ids) r[id].sort((a, b) => b.w - a.w); return r;
  }
  // Ninguém fica com espaço vazio pra encher outro: se a divisão abriu um buraco em alguém, a melhor peça que ele ia dar fica com ele.
  function divide(m) {
    const preso = new Set(); for (let v = 0; ; v++) { const d = divide1(m, preso); let abriu = false; if (v < 8) for (const c of m.time) for (const t of [false, true]) { const ve = (c.veste || []).filter(x => bota(x) === t), q = d.tem[c.id].filter(y => bota(y.o.x) === t); if (q.length >= ve.length) continue; const y = d.listas[c.id].filter(y => y.o.dono === c.id && bota(y.o.x) === t && !q.includes(y) && !preso.has(y.o.x)).sort((a, b) => b.v - a.v).slice(0, ve.length - q.length); for (const z of y) { preso.add(z.o.x); abriu = true; } } if (!abriu) return d; }
  }
  function divide1(m, preso) {
    const est = estoque(m), L = opcoes(m, est, preso), ids = m.time.map(c => c.id), so = l => l.reduce((s, y) => s + y.w - (y.pino ? 1e6 : 0) - (y.ac ? 20 * y.v : 0), 0), soma = t => ids.reduce((s, id) => s + so(t[id]), 0), cheio = Object.fromEntries(ids.map(id => [id, so(melhorDivisao([id], L, {})[id]) || 1])), hoje = Object.fromEntries(ids.map(id => [id, so(L[id].filter(y => y.o.dono === id))]));
    // Com a ordem dela confirmada não tem conta de time: o 1º leva o melhor pra ele, o 2º escolhe do que sobrou, e assim por diante.
    if (m.prio) { const bom = {}, foi = new Set(); for (const id of [...m.prio.filter(x => ids.includes(x)), ...ids.filter(x => !m.prio.includes(x))]) { bom[id] = melhorDivisao([id], { [id]: L[id].filter(y => !foi.has(y.o.u)) }, {})[id]; for (const y of bom[id]) foi.add(y.o.u); } const com = new Map(); for (const id of ids) for (const y of bom[id]) com.set(y.o, id); return { tem: bom, listas: L, com, est }; }
    // Primeiro o maior do time. Se alguém ficou muito abaixo do que poderia, ou mais fraco que hoje, ele ganha preferência, desde que o time não perca mais de 2%.
    let mult = {}, bom = melhorDivisao(ids, L, mult); const topo = soma(bom), falha = t => ids.reduce((s, id) => { const z = so(t[id]); return s + Math.max(0, .88 - z / cheio[id]) + Math.max(0, .985 - z / (hoje[id] || 1)) * 2; }, 0); let f0 = falha(bom), t = bom;
    for (let v = 0; v < 10 && f0 > 1e-6; v++) { const m2 = { ...mult }; for (const id of ids) { const z = so(t[id]); if (z / cheio[id] < .88 || z < hoje[id] * .985) m2[id] = (m2[id] || 1) * 1.05; } mult = m2; t = melhorDivisao(ids, L, mult); const f = falha(t); if (soma(t) >= topo * .99 && f < f0 - 1e-6) { bom = t; f0 = f; } }
    const com = new Map(); for (const id of ids) for (const y of bom[id]) com.set(y.o, id); return { tem: bom, listas: L, com, est };
  }
  // O que muda de hoje pra divisão nova: cada um que entra, com quem sai no lugar dele.
  function monta(m) {
    const d = divide(m), r = {}, fim = {}, ide = Object.fromEntries(m.time.map(c => [c.id, ideal(c, m)])); for (const c of m.time) {
      const ve = c.veste || [], quer = d.tem[c.id]; fim[c.id] = quer.map(y => y.o.x); if (!ve.length) continue; const fica = new Set(quer.filter(y => y.o.dono === c.id).map(y => y.o.x)), L = d.listas[c.id], sai = ve.filter(x => !fica.has(x)).map(x => ({ x, w: (L.find(y => y.o.x === x) || { w: 0 }).w, v: valor(c, x, m).v, vai: d.com.has(d.est.find(o => o.x === x)) })).sort((a, b) => b.vai - a.vai || a.w - b.w), vaga = { t: ve.some(bota) ? 0 : 1, l: 6 - ve.filter(x => !bota(x)).length }, ent = quer.filter(y => y.o.dono !== c.id).sort((a, b) => bota(a.o.x) - bota(b.o.x) || b.w - a.w); if (!ent.length) continue;
      const casa = new Map(); for (const y of ent) { const i = sai.findIndex(z => z.x.id === y.o.x.id); if (i >= 0) casa.set(y, sai.splice(i, 1)[0]); } for (const y of ent) { if (casa.has(y)) continue; const t = bota(y.o.x) ? "t" : "l"; if (vaga[t] > 0) { vaga[t]--; continue; } const i = sai.findIndex(z => bota(z.x) === bota(y.o.x)); if (i >= 0) casa.set(y, sai.splice(i, 1)[0]); }
      r[c.id] = ent.map(y => { const s = casa.get(y); return { k: chave(y.o.x), x: y.o.x, sai: s && s.x, dif: y.v - (s ? s.v : 0), med: y.lido, de: y.o.dono || "moch", pos: y.pos, mo: y.mo || [], pino: y.pino && !y.vai, conj: y.vai, ac: y.ac, bom: y.bom }; });
    } return { trocas: r, fim, listas: d.listas, tem: d.tem, com: d.com, est: d.est, ideal: ide };
  }
  // Aprende com o que o jogo mostrou. lido: { chave: { dif, lugar } }: quanto muda o Poder e no lugar de quem. Sem o lugar, a comparação é com o mais fraco do corpo; em espaço vazio, é o valor cheio.
  function aprende(c, lido, veste, m) {
    const f = x => nota(c, x, m), s0 = (m.cal || {})[c.id] || nivelE(c.nivel), livre6 = veste.filter(x => !bota(x)).length < 6, bt = veste.find(bota), pts = [];
    const alvo = (x, e) => { const ig = veste.find(y => y.id === x.id); if (ig) return ig; if (bota(x)) return bt || null; if (livre6) return null; const l = e.lugar && veste.find(y => I[y.id][0].toLowerCase() === String(e.lugar).toLowerCase()); return l || veste.filter(y => !bota(y)).sort((a, b) => f(a) - f(b))[0] || null; };
    const med = {}, esc = []; for (const k in lido) { const e = lido[k]; if (!e) continue; const x = PW.daChave(k); if (e.v) { const velho = ((m.med || {})[c.id] || {})[k], vv = e.troca && e.veq ? Math.max(1, Math.round((e.veq + e.dif) * 10) / 10) : e.v; med[k] = !e.troca && velho && velho.f && Math.abs(velho.n - c.nivel) <= 5 ? velho : { v: vv, n: c.nivel, ...(e.troca ? { f: 1 } : {}) }; if (f(x)) esc.push(e.v / f(x)); if (e.veq && e.lugar) { const z = veste.find(y => I[y.id][0].toLowerCase() === String(e.lugar).toLowerCase()); if (z) med[chave(z)] = { v: e.veq, n: c.nivel }; } continue; } const a = alvo(x, e); pts.push({ k, x, a, d: e.dif, g: f(x) - (a ? f(a) : 0) }); }
    if (esc.length) { esc.sort((a, b) => a - b); return { cal: esc[esc.length >> 1], med }; }
    // A escala sai dos pares em que a wiki e o jogo concordam no sinal; a mediana ignora os estranhos.
    const q = pts.filter(p => Math.abs(p.g) > .03 && p.d / p.g > 0).map(p => p.d / p.g).sort((a, b) => a - b); let s = q.length >= 3 ? q[q.length >> 1] : s0; s = Math.max(s0 * .4, Math.min(s0 * 2.5, s || s0));
    for (const p of pts) med[p.k] = { v: Math.max(1, Math.round((p.a ? f(p.a) * s : 0) + p.d)), n: c.nivel }; return { cal: s, med };
  }
  return { melhorQue, encaixe, nota, valor, faixaDe, tipos: tiposM, ideal, estoque, opcoes, divide, monta, aprende, pede, bota, lend };
})();
const PWA = (() => {
  const { I, C } = PW;
  /* ---------- Dano ao acertar ----------
     O Poder do jogo já conta o efeito de cada lendário sozinho. Não conta o que REPETE esse efeito: talentos da árvore, o golpe fantasma da Guinsoo e as flechas do Runaan. Aqui sai quanto isso vale, em Poder.
     Dano por contato de cada item (wiki), como o jogo descreve. p: só vale no golpe principal. */
  const CONTATO = { "guinsoos-rageblade": [77], "wits-end": [83], "terminus": [77, .1, .1, 1], "kraken-slayer": [92, 0, 0, 1], "blade-of-the-ruined-king": [90], "madreds-bloodrazor": [150], "nashors-tooth": [28, 0, .15], "malady": [17, 0, .1], "reapers-toll": [40], "darksteel-talons": [60], "titanic-hydra": [60], "statikk-shiv": [15], "ravenous-hydra": [0, .2], "profane-hydra": [0, .2], "stridebreaker": [0, .2] };
  // [ataques, itens] por campeão (wiki, fórmulas/dano). Quanto 1 de dano ao acertar vale em Poder foi medido no que o jogo mostra.
  const FORTE = new Set(["draven", "ezreal", "twitch", "yasuo", "yone", "zeri"]), METADE = new Set(["darius", "garen", "irelia", "katarina", "sion"]), LONGE = new Set(["ahri", "aurelion-sol", "draven", "ezreal", "lulu", "lux", "twitch", "zeri"]), LEVA = { ezreal: .5, irelia: .5, yasuo: .5, yone: .5, katarina: .3 };
  const RITMO = { ataque: 1.1, Q: .3, W: .12, E: .15, R: .02 }, porPoder = (id, n) => (FORTE.has(id) ? .5 : METADE.has(id) ? .75 : 1.5) * (20 + 2.2 * Math.max(1, n)) / 229;
  const num = s => +String(s).replace(",", ".");
  // Quantos contatos a mais por segundo um talento dá, no nível máximo dele.
  function repete(id, t) {
    let r = 0; const q = { ...RITMO, Q: LEVA[id] && id !== "katarina" ? .5 : RITMO.Q }, soma = q.Q + q.W + q.E + q.R; for (const m of t[5].matchAll(/aplica ([\d,]+)% dos efeitos ao contato dos itens/g)) {
      const antes = t[5].slice(0, m.index), ini = Math.max(antes.lastIndexOf(". "), -2) + 2, fimF = t[5].indexOf(". ", m.index), frase = t[5].slice(ini, fimF < 0 ? undefined : fimF), dep = t[5].slice(m.index + m[0].length).split(";")[0].split(". ")[0], resto = t[5].slice(fimF < 0 ? 1e9 : fimF + 2), g = frase.split(":")[0]; let f = /ataque básico acerta/.test(g) ? q.ataque : /^A cada ([\d,]+) s/.test(g) ? 1 / num(/^A cada ([\d,]+) s/.exec(g)[1]) : /sofrer um golpe/.test(g) ? .6 : /habilidade acerta|usar uma habilidade/.test(g) ? soma : /(?:Quando|Ao usar|Ao abater com) ([QWER])\b/.test(g) ? q[/(?:Quando|Ao usar|Ao abater com) ([QWER])\b/.exec(g)[1]] : /abater/.test(g) ? .4 : .3;
      const n = /uma vez a cada (\d+)\)/.exec(g); if (n) f /= +n[1]; const mc = /o alvo tem (\d+) marcas/.exec(g); if (mc) f /= +mc[1]; else if (/, se /.test(g)) f *= .5; const vz = /(\d+) vezes/.exec(dep); if (vz) f *= +vz[1];
      const rc = /^(?:Recarga|No mesmo monstro, uma vez a cada):? ([\d,]+) s/.exec(resto); if (rc) f = Math.min(f, 1 / num(rc[1]));
      const al = dep + (/tudo (em|nos)/.test(frase) ? frase.slice(frase.indexOf("tudo ")) : ""), mais = /em mais (\d+) monstro/.exec(al), nos = /nos (\d+) monstros/.exec(al), k = mais ? .5 * mais[1] : nos ? 1 + .5 * (nos[1] - 1) : /em volta|linha|leque/.test(al) ? 1.5 : 1; r += num(m[1]) / 100 * f * k;
    } return r;
  }
  // rep: quanto a árvore repete de cada contato (0,3 = 30% a mais). ap e ad: os da build dele.
  function contato(id, arv, veste) {
    const base = RITMO.ataque + (LEVA[id] || 0); let r = 0, bonus = 0; for (const p of C[id].p) for (const t of p.t) { const n = (arv || {})[t[0]] || 0; if (!n) continue; const k = Math.min(1, n / t[3]); r += repete(id, t) * k; const b = /Dano com efeitos de itens \+([\d,]+)%/.exec(t[5]); if (b) bonus += num(b[1]) / 100 * k; }
    const m = Object.fromEntries(C[id].p.flatMap(p => p.t).map(t => [t[0], t])); for (const c of C[id].c || []) if (c[1].every(k => m[k] && ((arv || {})[k] || 0) >= m[k][3])) r += repete(id, ["", "", "", 1, "", c[2]]);
    const at = n => (veste || []).reduce((s, x) => s + I[x.id][4].reduce((a, y) => a + (y.startsWith(n + " +") ? +y.slice(n.length + 2).replace(/\./g, "") : 0), 0), 0), us = new Set((veste || []).map(x => x.id));
    return { rep: Math.min(1.5, (1 + r / base) * (1 + bonus) - 1), ad: at("Dano de ataque"), ap: at("Poder de habilidade"), us: [...us].filter(k => CONTATO[k]).sort(), gui: us.has("guinsoos-rageblade"), run: LONGE.has(id) && us.has("runaans-hurricane"), longe: LONGE.has(id) };
  }
  const DE_LONGE = { "titanic-hydra": .5, "ravenous-hydra": .5, "profane-hydra": .5, "stridebreaker": .5, "blade-of-the-ruined-king": .67, "kraken-slayer": .8, "reapers-toll": .7, "darksteel-talons": .5 }, dano1 = (k, z) => { const q = CONTATO[k]; return q ? (q[0] + (q[1] || 0) * z.ad + (q[2] || 0) * z.ap) * (z.longe && DE_LONGE[k] || 1) : 0; }, FANT = .8 / 3, FLECHA = .7;
  // Poder que o item vale a mais nesse campeão, além do que o jogo mostra.
  function aoAcertar(id, n, k, z) {
    if (!z) return 0; const v = porPoder(id, n), base = RITMO.ataque + (LEVA[id] || 0), g = FANT * RITMO.ataque / base, fl = FLECHA * RITMO.ataque / base, h = dano1(k, z), pr = (CONTATO[k] || [])[3];
    let e = h * z.rep; if (z.gui && k !== "guinsoos-rageblade") e += h * g; if (z.run && k !== "runaans-hurricane" && !pr) e += h * fl;
    if (k === "guinsoos-rageblade") e += z.us.reduce((s, y) => s + (y === k ? 0 : dano1(y, z)), 0) * g; if (k === "runaans-hurricane" && z.longe) e += z.us.reduce((s, y) => s + ((CONTATO[y] || [])[3] ? 0 : dano1(y, z)), 0) * fl;
    return Math.round(e * v);
  }
  return { contato, aoAcertar, CONTATO };
})();
