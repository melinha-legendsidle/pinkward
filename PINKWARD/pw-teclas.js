"use strict";
// O que se digita na PINKWARD não vira atalho do jogo.
self.PW_TECLA = null; self.PW_BLINDA = false; // enquanto ela monta a build, tecla nenhuma chega no jogo
for (const t of ["keydown", "keyup", "keypress"]) window.addEventListener(t, e => { if (self.PW_BLINDA && e.isTrusted && !/^F\d+$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); return; } if (!e.target || e.target.id !== "pinkward") return; if (t === "keydown" && self.PW_TECLA && self.PW_TECLA(e)) e.preventDefault(); e.stopImmediatePropagation(); }, true);
// Clique fora da PINKWARD: chega aqui antes do jogo, então ele não consegue esconder.
self.PW_FORA = null; window.addEventListener("pointerdown", e => { if (e.isTrusted && self.PW_FORA && !(e.target && e.target.id === "pinkward")) self.PW_FORA(); }, { capture: true, passive: true });
