"use strict";
const PW_IRELIA = false;
// Na versão pública, tudo que ela faz sozinha começa pausado. Cada pessoa liga o que quiser nas Regras.
const PW_PAUSA = true; // Irelia: ao acertar na frente (Guinsoo primeiro), gastando no máximo 3% de Poder. false: não existe.
const PW_MERCADO = false; // false: Mercado pausado. Não olha preço, não avisa, não abre e não prepara venda.
// Contas da PINKWARD. Nada aqui mexe na página, então dá pra testar fora do jogo.
const PW = (() => {
  const D = PW_D, I = D.itens, C = D.camp;
  const LETRAS = ["D", "C", "B", "A", "S", "SS", "SSS"], PESO = { D: .73, C: .82, B: .91, A: 1, S: 1.1, SS: 1.21, SSS: 1.34 }, GANHO = [0, 2, 4, 7, 10, 14, 18, 23, 29, 36, 45];
  const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’`´]/g, "'").toLowerCase().replace(/\s+/g, " ").trim();
  // Texto escrito no masculino, falado certo pra cada campeão.
  const FEM = /^(zeri|irelia|lux|ahri|katarina|lulu)$/, ge = (id, t) => PWI.lg !== "pt" ? Tx(t) : FEM.test(id) && t ? t.replace(/(^|[^a-zà-ÿ])([Ee])le(?![a-zà-ÿ])/g, "$1$2la").replace(/(^|[^a-zà-ÿ])([DdNn])ele(?![a-zà-ÿ])/g, "$1$2ela") : t;
  const PORNOME = {}; for (const k in I) PORNOME[norm(I[k][0])] = k;
  const CAMPNOME = {}; for (const k in C) CAMPNOME[norm(C[k].n)] = k;
  const SUF = { pt: [" bi", " mi", " mil"], en: ["B", "M", "K"], es: [" B", " M", " k"] }[PWI.lg] || ["B", "M", "K"];
  const inteiro = n => Math.round(n).toLocaleString(PWI.LOC);
  const curto = n => { if (n === null || n === undefined || !isFinite(n)) return "?"; const f = (x, s) => x.toLocaleString(PWI.LOC, { maximumFractionDigits: x < 10 ? 2 : x < 100 ? 1 : 0 }) + s; return n >= 1e9 ? f(n / 1e9, SUF[0]) : n >= 1e6 ? f(n / 1e6, SUF[1]) : n >= 1e4 ? f(n / 1e3, SUF[2]) : inteiro(n); };
  const numero = s => { const m = /([\d.]+(?:,\d+)?)\s*(bi|mi(?!l)|mil|k)?/i.exec(String(s)); if (!m) return 0; const u = (m[2] || "").toLowerCase(); return parseFloat(m[1].replace(/\./g, "").replace(",", ".")) * (u === "bi" ? 1e9 : u === "mi" ? 1e6 : u ? 1e3 : 1) || 0; };
  function tempo(ms) { if (!(ms > 0)) return Tx("agora"); const m = Math.floor(ms / 6e4), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return !m ? Tx("menos de 1 min") : d ? `${d}d ${h}h` : h ? `${h}h ${m % 60}min` : `${m} min`; }

  /* ---------- time e zonas ---------- */
  const ZN = D.zonas.map(z => ({ n: z[0], de: z[1], ate: z[2], abre: z[3], chefe: z[4] })).map(z => ({ ...z, k: norm(z.n) }));
  function cartao(rot) {
    const m = /^(.+?), nível (\d+)(?:, (.*))?$/.exec(String(rot || "").trim()); if (!m) return null; const id = CAMPNOME[norm(m[1])]; if (!id) return null;
    const r = m[3] || "", rn = norm(r), z = ZN.filter(x => rn.includes(x.k)).sort((a, b) => b.n.length - a.n.length)[0], v = /vida em (\d+)%/.exec(r);
    return { id, nivel: +m[2], zona: z ? z.n : "", cacando: /caçando/i.test(r), vida: v ? +v[1] : null };
  }
  const zonaDe = n => ZN.filter(z => z.de <= n && z.abre <= n).pop() || ZN[0], parteXp = (n, z) => n <= z.ate ? 100 : Math.max(10, 100 - 5 * (n - z.ate));
  function conselho(c) {
    const z = ZN.find(x => x.n === c.zona), i = zonaDe(c.nivel);
    if (!c.cacando) return { t: "ruim", titulo: "Está parado", texto: Lx`Manda caçar em ${i.n}.`, z: i.n };
    if (!z || z === i) return z ? { t: "ok", titulo: "Zona certa", texto: Lx`${z.n} vai do nível ${z.de} ao ${z.ate}.` } : { t: "ok", titulo: "Caçando", texto: "" };
    if (c.nivel < z.de) return { t: "aviso", titulo: "Zona acima do nível", texto: Lx`${z.n} começa no ${z.de}. Compara o XP por hora com ${i.n}.` };
    if (c.nivel > z.ate) return { t: "aviso", titulo: Lx`Muda pra ${i.n}`, texto: Lx`Passou do teto de ${z.n} e recebe só ${parteXp(c.nivel, z)}% do XP.`, z: i.n };
    return { t: "dica", titulo: Lx`Já dá pra testar ${i.n}`, texto: Lx`Ela começa no nível ${i.de}. Se morrer ou o XP por hora cair, volta pra ${z.n}.`, z: i.n };
  }
  const xpAte = (n, alvo) => alvo > n && n >= 1 && alvo <= 500 ? D.xp[alvo - 1] - D.xp[n - 1] : 0;

  /* ---------- itens ---------- */
  function rotulo(s, src) {
    const m = /^(.+?), qualidade (SSS|SS|S|A|B|C|D)(?=,|$)(.*)$/.exec(s || ""); if (!m) return null;
    const f = /\/items\/([a-z0-9-]+)\./.exec(src || ""), id = f && I[f[1]] ? f[1] : PORNOME[norm(m[1])]; if (!id) return null; const r = m[3];
    return { id, l: m[2], r: Math.min(10, +(/, \+(\d+)/.exec(r) || [0, 0])[1]), min: +(/Precisa do nível (\d+)/i.exec(r) || [0, 0])[1], tr: /trancado/i.test(r) };
  }
  // cp: a faixa da cópia, só quando há outra igual por fora em faixa diferente.
  const chaveI = x => x.id + "|" + x.l + "|" + x.r + (x.cp ? "|" + x.cp : ""), nomeI = x => `${I[x.id][0]} ${x.l}${x.r ? " +" + x.r : ""}${x.cp ? Lx` (faixa ${x.cp})` : ""}`, daChave = k => { const [id, l, r, cp] = k.split("|"); return cp ? { id, l, r: +r, cp: +cp } : { id, l, r: +r }; };
  const FAIXAS = [1, 20, 50, 100, 150, 200, 250, 300, 350, 400, 450, 500];
  const forcaDaFaixa = (f, n) => { const i = FAIXAS.indexOf(f), fim = i >= 0 && i < FAIXAS.length - 1 ? FAIXAS[i + 1] : f + 50; return n <= fim ? 1 : 1 / (1 + .12 * (n - fim) / 50); };
  const forca = (l, r) => PESO[l] * (1 + GANHO[r || 0] / 100);
  // Quanto o item combina com o campeão: 3 = conjunto do caminho dele ou brilha com talento que ele já tem, 2 = brilha no caminho ou é de outro conjunto dele, 1 = família dele.
  function combina(item, id, p, arv) {
    const c = C[id]; if (!c || !I[item]) return { n: 0, por: "" };
    if (p !== undefined && p !== null && c.p[p].s.includes(item)) return { n: 3, por: Lx`está no conjunto do caminho ${c.p[p].n}` };
    const brilha = c.p.flatMap((q, j) => q.t.filter(t => t[7].includes(item)).map(t => ({ t, j }))), ja = arv && brilha.find(x => arv[x.t[0]] > 0); if (ja) return { n: 3, por: Lx`brilha com ${ja.t[1]}, que ${ge(id, "ele")} já tem` };
    const cam = brilha.find(x => x.j === p); if (cam) return { n: 2, por: Lx`brilha com ${cam.t[1]}` };
    const o = c.p.find(q => q.s.includes(item)); if (o) return { n: 2, fora: o.n, por: Lx`serve se você trocar pro caminho ${o.n}` };
    const f = I[item][2].split(", ").find(x => x && c.f.includes(x)); return f ? { n: 1, por: Lx`é de ${f}, família ${ge(id, "dele")}` } : { n: 0, por: "" };
  }
  // leitura: { campeão: { itens: { chave: {dif, total, lugar} } } }. Cada item vai pra quem ganha mais com ele, até 3 trocas por campeão.
  function planejar(leitura, quantos, time) {
    const op = [], us = {}, pl = {};
    for (const id of time) { const l = leitura[id]; if (!l) continue; for (const k in l.itens) { const x = l.itens[k]; if (x.dif >= .5 && quantos[k]) op.push({ id, k, ...x }); } }
    op.sort((a, b) => b.dif - a.dif);
    for (const o of op) { const v = pl[o.id] = pl[o.id] || [], it = daChave(o.k).id; if (v.length >= 3 || (us[o.k] || 0) >= quantos[o.k] || v.some(x => x.lugar === o.lugar || daChave(x.k).id === it)) continue; v.push(o); us[o.k] = (us[o.k] || 0) + 1; }
    for (const k in pl) if (!pl[k].length) delete pl[k]; return pl;
  }
  // Quando o jogo não mostra a dica, sobra o palpite: wiki + letra + refino, contra a peça mais fraca que ele usa.
  function palpite(bolsa, veste, id, p, arv, nivel) {
    if (!veste || !veste.length) return null; const base = { l: 1, e: .6, b: .3, t: .5 }, v = x => base[I[x.id][1]] * forca(x.l, x.r) * (1 + .16 * combina(x.id, id, p, arv).n);
    const corpo = veste.filter(x => I[x.id][1] !== "t").sort((a, b) => v(a) - v(b)), pior = corpo[0]; if (!pior) return null;
    const b = bolsa.filter(x => I[x.id][1] !== "t" && (!x.min || x.min <= nivel) && !veste.some(y => y.id === x.id)).sort((a, c) => v(c) - v(a))[0]; return b && v(b) > v(pior) * 1.05 ? { it: b, lugar: pior } : null;
  }
  // Trios que juntam com 100% de chance (D em C, C em B). Fora: trancado, refinado e lendário.
  function trios(bolsa) { const n = {}; for (const x of bolsa) if (!x.tr && !x.r && (x.l === "D" || x.l === "C") && I[x.id][1] !== "l") { const k = x.id + "|" + x.l; n[k] = (n[k] || 0) + 1; } return Object.entries(n).filter(([, q]) => q >= 3).map(([k, q]) => { const [id, l] = k.split("|"); return { id, l, vira: l === "D" ? "C" : "B", vezes: Math.floor(q / 3) }; }); }

  /* ---------- árvore ---------- */
  const ABRE = [0, 0, 6, 6, 14, 30, 30, 45, 45, 45, 70, 100, 100, 140, 190, 190, 190], CUSTA = [1, 1, 1, 1, 4, 3, 3, 7, 7, 7, 8, 5, 5, 13], POSTURA = [7, 8, 9], APICE = [14, 15, 16], TECNICA = [4, 10, 13];
  const pontos = n => n < 6 ? n + 1 : Math.min(n, 500), nivelCom = p => p <= 6 ? Math.max(1, p - 1) : p, mapas = {};
  function mapa(id) { if (mapas[id]) return mapas[id]; const m = { root: { t: C[id].r, p: -1, r: -1 } }, n = { [norm(C[id].r[1])]: "root" }; C[id].p.forEach((c, p) => c.t.forEach((t, r) => { m[t[0]] = { t, p, r }; n[norm(t[1])] = t[0]; })); return mapas[id] = { m, n }; }
  const custo = (no, l) => no.p < 0 ? l : no.r >= 14 ? [0, 40, 100][l] : CUSTA[no.r] * l;
  function gasto(id, b, p) { const { m } = mapa(id); let s = 0; for (const k in b) if (m[k] && (p === undefined || m[k].p === p)) s += custo(m[k], b[k]); return s; }
  const abaixo = (id, b, p, r) => C[id].p[p].t.reduce((s, t, i) => s + (b[t[0]] && ABRE[i] < ABRE[r] ? custo({ p, r: i }, b[t[0]]) : 0), 0);
  // A fileira desse talento já abriu, com os pontos que estão na árvore agora?
  const abriu = (id, b, k) => { const no = mapa(id).m[k]; return !!no && (no.r < 0 || abaixo(id, b, no.p, no.r) >= ABRE[no.r]); };
  function lerNo(rot) { const x = String(rot || "").split(" · "); if (x.length < 3) return null; const m = /^(\d+)\s*\/\s*(\d+)/.exec(x[x.length - 1].trim()); return m && /^(P|Q|W|E|R|Passiva)$/.test(x[0].trim()) ? { n: x[1].trim(), tem: +m[1], max: +m[2] } : null; }
  function lerArvore(rots) {
    const nos = rots.map(lerNo).filter(Boolean); if (nos.length < 40) return null; let melhor = null;
    for (const id in C) { const { n } = mapa(id), b = {}; let q = 0; for (const x of nos) { const k = n[norm(x.n)]; if (k) { q++; if (x.tem) b[k] = x.tem; } } if (!melhor || q > melhor.q) melhor = { id, b, q }; } return melhor.q >= 40 ? melhor : null;
  }
  const ATR = { vida: /^Vida \+/, ap: /^Poder de habilidade/, ad: /^Dano de ataque/, arm: /^Armadura/ };
  const quantosDao = (itens, a) => itens.filter(i => I[i] && I[i][4].some(x => ATR[a].test(x))).length;
  // Nota de um talento, na ordem do que importa pra caçar: item que ela tem > pegar vários > dano > recarga > defesa.
  function nota(t, ctx) {
    const e = t[5], por = []; let s = 0; const br = t[7].find(i => ctx.tem.has(i)); if (br) { s += 3; por.push(Lx`brilha com ${I[br][0]}, que você tem`); } else if (t[7].some(i => ctx.conj.includes(i))) s += .5;
    if (/em mais \d+ monstros|em volta|em um leque|em uma linha|todos os/i.test(e)) { s += 2; por.push("pega vários monstros"); }
    if (/causa|mais dano|[Dd]ano (com|crítico|de ataque) |Poder de habilidade \+|Dano de ataque \+|Velocidade de ataque|Chance de crítico|Ganha A[DP]/.test(e)) { s += 2; por.push("aumenta o dano"); }
    if (/[Rr]ecarga de [QWER]|Aceleração/.test(e)) { s += 1; por.push("habilidade volta antes"); }
    if (/escudo|cura|Vida máxima|Armadura \+|Resistência mágica \+|menos dano/.test(e)) { s += .5; por.push("aguenta mais"); }
    const pede = [[/Vida de bônus/, "vida", "Vida"], [/% do AP|Ganha AP/, "ap", "Poder de habilidade"], [/AD de bônus/, "ad", "Dano de ataque"], [/% da Armadura|Armadura de bônus/, "arm", "Armadura"]].filter(([re]) => re.test(e)), falta = pede.filter(([, a]) => quantosDao(ctx.usa, a) < 2);
    if (pede.length && falta.length === pede.length) { s -= 1.5; por.push(Lx`só rende com itens de ${falta[0][2]}`); } return { s, por };
  }
  function contexto(id, p, veste, bolsa) { const conj = C[id].p[p].s, v = (veste || []).map(x => x.id); return { conj, usa: v.length >= 4 ? v : conj, tem: new Set([...v, ...(bolsa || []).filter(x => I[x.id][1] === "l").map(x => x.id)]) }; }
  function caminho(id, b, fixo, veste, bolsa) {
    if (fixo === 0 || fixo === 1 || fixo === 2) return { p: fixo, por: "Você escolheu esse." };
    const g = [0, 1, 2].map(p => gasto(id, b || {}, p)), mx = Math.max(...g); if (mx >= 12) return { p: g.indexOf(mx), por: "É onde ele já tem mais pontos." };
    const tem = new Set([...(veste || []), ...(bolsa || [])].map(x => x.id)), n = C[id].p.map((c, i) => c.s.filter(x => tem.has(x)).length * 2 - (c.dep ? 1 : 0) - i * .1), m = Math.max(...n), p = n.indexOf(m), q = C[id].p[p].s.filter(x => tem.has(x)).length;
    return { p, por: q ? Lx`Você já tem ${q} ${q > 1 ? "itens" : "item"} do conjunto dele.` : "É o que menos depende de item específico." };
  }
  function escolhido(id, p, grupo, b, ctx, esc) { const t = grupo.map(r => C[id].p[p].t[r]), ja = t.find(x => b[x[0]] > 0); if (ja) return ja[0]; const f = esc && esc[id + p + grupo[0]]; if (f && t.some(x => x[0] === f)) return f; return t.map(x => [nota(x, ctx).s, x[0]]).sort((a, c) => c[0] - a[0])[0][1]; }
  function segundo(id, p) { const { m } = mapa(id); return [0, 1, 2].filter(q => q !== p).map(q => [C[id].c.filter(([, k]) => { const s = k.map(x => m[x] && m[x].p); return s.includes(p) && s.includes(q); }).length - (C[id].p[q].dep ? .5 : 0), q]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(x => x[1]); }
  // Ordem dos pontos, um nível por vez: fecha técnica, postura e ápice assim que a fileira abre; a raiz entra depois da primeira técnica; no resto, a nota.
  function rota(id, p, b0, ctx, esc, max, sem) {
    const { m } = mapa(id), b = { ...b0 }, saida = [], ordem = [p, ...segundo(id, p)], fila = {}, notas = {}; let total = gasto(id, b);
    for (const q of ordem) { const post = escolhido(id, q, POSTURA, b, ctx, esc), api = escolhido(id, q, APICE, b, ctx, esc); fila[q] = C[id].p[q].t.map((t, r) => ({ t, r, k: t[0] })).filter(x => !(POSTURA.includes(x.r) && x.k !== post) && !(APICE.includes(x.r) && x.k !== api) && !(sem && [POSTURA, APICE].some(g => g.includes(x.r) && !(b[x.k] > 0) && !(esc && esc[id + q + g[0]])))); for (const x of fila[q]) notas[x.k] = nota(x.t, ctx); }
    const maior = x => x.r < 0 || TECNICA.includes(x.r) || POSTURA.includes(x.r) || APICE.includes(x.r);
    for (let volta = 0; volta < 600 && total < 500; volta++) {
      let x = null;
      for (const q of ordem) {
        const ab = fila[q].filter(y => (b[y.k] || 0) < y.t[3] && abaixo(id, b, q, y.r) >= ABRE[y.r]);
        x = ab.filter(maior).sort((a, c) => a.r - c.r)[0]; if (x) break;
        if (q === p && (b.root || 0) < C[id].r[3] && gasto(id, b, p) >= 26) { x = { t: C[id].r, r: -1, k: "root" }; break; }
        x = ab.sort((a, c) => (b[c.k] > 0) - (b[a.k] > 0) || notas[c.k].s - notas[a.k].s || a.r - c.r)[0]; if (x) break;
      }
      if (!x) break; const no = m[x.k], de = b[x.k] || 0, c = custo(no, de + 1) - custo(no, de); if (total + c > 500) break; b[x.k] = de + 1; total += c;
      const u = saida[saida.length - 1]; if (u && u.id === x.k) { u.para++; u.custo += c; u.total = total; u.nivel = nivelCom(total); } else { if (max && saida.length >= max) break; saida.push({ id: x.k, t: x.t, p: no.p, r: no.r, de, para: de + 1, custo: c, cada: c, total, nivel: nivelCom(total), por: x.k === "root" ? ["não tranca nada e melhora sempre"] : maior(x) ? [TECNICA.includes(x.r) ? "técnica: muda a habilidade" : POSTURA.includes(x.r) ? "postura do caminho" : "ápice do caminho"].concat(notas[x.k].por.slice(0, 1)) : notas[x.k].por.slice(0, 2) }); }
    }
    return saida;
  }
  // Sem ler a árvore de verdade, supõe que ela seguiu a nossa ordem.
  function supor(id, p, pts, ctx, esc) { const b = {}; let r = pts; const { m } = mapa(id); for (const s of rota(id, p, {}, ctx, esc)) for (let l = s.de + 1; l <= s.para; l++) { const c = custo(m[s.id], l) - custo(m[s.id], l - 1); if (c > r) return b; b[s.id] = l; r -= c; } return b; }

  /* ---------- mercado ---------- */
  const quando = v => typeof v === "number" ? (v < 1e12 ? v * 1000 : v) : Date.parse(v) || 0, chaveV = v => [v.itemId, v.quality, v.refine || 0, v.pct ?? "", v.band ? v.band.born : "", v.band ? v.band.raised : ""].join("|");
  const faixaV = v => (v.band && (v.band.raised || v.band.born)) || 0, normalV = v => v.median > 0 ? v.median : v.lastPrice > 0 ? v.lastPrice : 0, desconto = v => normalV(v) && v.lowest > 0 ? Math.round((1 - v.lowest / normalV(v)) * 100) : null;
  const valido = v => !!v && !!I[v.itemId] && LETRAS.includes(v.quality) && v.stock > 0 && v.lowest > 0, foto = cat => { const o = {}; for (const v of cat) o[chaveV(v)] = [quando(v.newest), v.lowest]; return o; };
  function mudou(antes, cat) { const r = []; if (!antes) return r; for (const v of cat) { if (!valido(v)) continue; const a = antes[chaveV(v)]; if (!a || quando(v.newest) > a[0]) r.push({ v, tipo: "novo" }); else if (v.lowest < a[1]) r.push({ v, tipo: "barato" }); } return r; }
  const nl = l => LETRAS.indexOf(l);
  function quemUsa(v, time) { return time.map(c => ({ id: c.id, nivel: c.nivel, ...combina(v.itemId, c.id, c.p, c.arv) })).filter(c => c.n > 0 && faixaV(v) <= c.nivel).sort((a, b) => b.n - a.n); }
  function passa(v, R, time) {
    const i = I[v.itemId]; if (!i) return false; if (R.quero[v.itemId]) return nl(v.quality) >= Math.min(nl("A"), nl(R.letra));
    if (nl(v.quality) < nl(R.letra) || !(i[1] === "l" || (R.epicos && i[1] === "e") || (R.botas && i[1] === "t"))) return false;
    if (R.teto && v.lowest > R.teto) return false; if (R.soBarganha && !(desconto(v) >= R.barganha)) return false; return !(R.soTime && !quemUsa(v, time).length);
  }
  function selos(v, R) { const d = desconto(v), s = []; if (R.quero[v.itemId]) s.push(["quero", "você quer"]); if (nl(v.quality) >= 5) s.push(["raro", "raro"]); if (d !== null && d >= R.barganha) s.push(["barato", "barganha"]); return s; }
  function indicados(cat, c, R, n = 3) { return cat.filter(v => valido(v) && I[v.itemId][1] === "l" && nl(v.quality) >= nl(R.letra) && faixaV(v) <= c.nivel && (!R.teto || v.lowest <= R.teto) && !(c.veste || []).some(x => x.id === v.itemId && nl(x.l) >= nl(v.quality))).map(v => ({ v, ...combina(v.itemId, c.id, c.p, c.arv) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n || forca(b.v.quality, b.v.refine) * forcaDaFaixa(faixaV(b.v) || 1, c.nivel) - forca(a.v.quality, a.v.refine) * forcaDaFaixa(faixaV(a.v) || 1, c.nivel) || a.v.lowest - b.v.lowest).slice(0, n); }

  /* ---------- forja ---------- */
  const OURO = { D: 1250, C: 2500, B: 5000, A: 1e4, S: 2e4, SS: 4e4, SSS: 8e4 }, CH = [[97, 95, 92, 90, 88, 84, 78], [93, 90, 87, 84, 80, 75, 67], [88, 85, 81, 77, 72, 66, 56], [83, 80, 75, 70, 65, 57, 46], [74, 70, 65, 60, 55, 45, 40], [54, 50, 45, 40, 35, 28, 24], [50, 47, 43, 39, 34, 27, 23], [44, 41, 37, 33, 29, 24, 21], [38, 35, 31, 27, 24, 21, 18], [32, 29, 25, 21, 18, 15, 12]], CERTA = [[2, 2, 2, 2, 2, 2, 2], [2, 2, 2, 2, 2, 2, 3], [2, 2, 2, 2, 3, 3, 3], [2, 2, 2, 3, 3, 3, 4], [3, 3, 3, 3, 3, 4, 4], [3, 3, 4, 4, 5, 6, 7], [3, 4, 4, 4, 5, 6, 7]];
  function refino(l, de, para) {
    const c = nl(l), t = [0], o = [0]; // tentativas e ouro médios pra ir de n-1 a n
    for (let n = 1; n <= 10; n++) { const p = CH[n - 1][c] / 100, g = OURO[l] * n; if (n <= 7) { let e = 0, vivo = 1; for (let k = 0; k <= CERTA[n - 1][c]; k++) { e += vivo; vivo *= 1 - p; } t[n] = e; o[n] = e * g; } else { t[n] = (1 + (1 - p) * t[n - 1]) / p; o[n] = (g + (1 - p) * o[n - 1]) / p; } }
    const passos = []; for (let n = de + 1; n <= para; n++) passos.push({ n, chance: CH[n - 1][c], ouro: o[n], ess: t[n] }); return { ouro: passos.reduce((s, x) => s + x.ouro, 0), ess: passos.reduce((s, x) => s + x.ess, 0), essencia: l === "D" ? "C" : l === "SSS" ? "SS" : l, passos };
  }
  const FAIXA_OURO = { 20: 34792, 50: 69500, 100: 130308, 150: 188000, 200: 248500, 250: 328000, 300: 390000, 350: 461250, 400: 537500, 450: 613750, 500: 695000 }, JUNTAR = [["D", "C", "100%"], ["C", "B", "100%"], ["B", "A", "25%"], ["A", "S", "8%"], ["S", "SS", "3%"], ["SS", "SSS", "até 0,5%"]];

  /* ---------- relógio do jogo: o dia vira às 6h de Brasília ---------- */
  const dia = a => new Date(a - 9 * 36e5).toISOString().slice(0, 10); function viraEm(a, segunda) { const d = new Date(a); d.setUTCHours(9, 0, 0, 0); while (+d <= a || (segunda && d.getUTCDay() !== 1)) d.setUTCDate(d.getUTCDate() + 1); return d - a; }
  return { ge, abriu, D, I, C, LETRAS, GANHO, POSTURA, APICE, ZN, PORNOME, FAIXA_OURO, JUNTAR, norm, inteiro, curto, numero, tempo, cartao, zonaDe, parteXp, conselho, xpAte, rotulo, chaveI, nomeI, daChave, forca, FAIXAS, forcaDaFaixa, combina, planejar, palpite, trios, pontos, gasto, mapa, lerNo, lerArvore, nota, contexto, caminho, escolhido, segundo, rota, supor, quando, chaveV, faixaV, normalV, desconto, valido, foto, mudou, quemUsa, passa, selos, indicados, refino, dia, viraEm, nl };
})();
