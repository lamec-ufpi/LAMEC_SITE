/* Otimização topológica binária de uma viga em balanço, 120 x 40 elementos Quad4. Simulação de origem: cantilever-tobs-suavizado.html, do LAMEC.
   Método TOBS, estado plano de tensão, nu = 0,3. topologia.json guarda as 173 etapas: 0 é vazio e 1 a 24 é a sensibilidade (filtrada) do elemento,
   gravada como diferença em relação à etapa anterior, com repetições contadas (por exemplo, 12a = doze zeros). */
SIM.registra('topologia', ({ num, L: TX }) => {
  const palette = ['#2867b2', '#237fb9', '#1189b6', '#19b1af', '#4dd5b7', '#9dda6a', '#e1d94b', '#f5b737', '#ee8133', '#ed4943'], rgb = palette.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  let D, etapas, cores; const qual = t => Math.round(t * (etapas.length - 1));
  return {
    rotulo: TX('Etapa', 'Step'), inicio: .6, ciclo: 10, volta: 'recomeca', vista: [1000, 392], dados: true, passo: 1000 / 172,
    legenda: TX('Viga presa à esquerda, com uma força para baixo na ponta. A cada etapa sai um pouco de material, até sobrar uma treliça. As cores mostram o quanto cada elemento importa para a rigidez.', 'Beam fixed on the left with a downward force at the tip. At each step some material is removed until a truss is left. Colours show how much each element matters for stiffness.'),
    escala: { rotulo: TX('Sensibilidade', 'Sensitivity'), de: TX('Baixa', 'Low'), ate: TX('Alta', 'High'), cores: palette },
    prepara: j => {
      D = j; const n = j.nx * j.ny, k = j.niveis, v = new Uint8Array(n * j.elementos.length); let p = 0; for (const [, r, a] of j.campo.matchAll(/(\d*)([a-z])/g)) { const x = a.charCodeAt(0) - 97, m = +r || 1; if (x) v.fill(x, p, p + m); p += m }
      for (let i = n; i < v.length; i++) v[i] = (v[i] + v[i - n]) % (k + 1); etapas = j.elementos.map((_, i) => v.subarray(i * n, (i + 1) * n));
      cores = Array.from({ length: k }, (_, i) => { const x = i / (k - 1) * (rgb.length - 1), a = Math.min(rgb.length - 2, x | 0); return `rgb(${rgb[a].map((c, m) => Math.round(c + (rgb[a + 1][m] - c) * (x - a)))})` });
    },
    leitura: t => { const k = qual(t); return TX(`Etapa ${k + 1} de ${etapas.length}: ${Math.round(D.elementos[k] / 48)}% do material`, `Step ${k + 1} of ${etapas.length}: ${Math.round(D.elementos[k] / 48)}% of the material`) },
    desenha: (c, t) => {
      const e = etapas[qual(t)], d = 7.4, x0 = 60, y0 = 20, y = y0 + 40 * d, ax = x0 + 120 * d; c.fillStyle = '#ffffff12'; c.fillRect(x0, y0, 120 * d, 40 * d);
      for (let j = 0; j < e.length; j++) if (e[j]) { c.fillStyle = cores[e[j] - 1]; c.fillRect(x0 + (j % D.nx) * d, y0 + (j / D.nx | 0) * d, d - .7, d - .7) }
      c.fillStyle = '#f04c48'; c.fillRect(ax - 4, y + 5, 7, 40); c.beginPath(); c.moveTo(ax - 14, y + 42); c.lineTo(ax + 13, y + 42); c.lineTo(ax - .5, y + 66); c.fill(); c.fillStyle = '#f0f5f4'; c.fillRect(x0 - 12, y0 - 10, 12, y - y0 + 20);
    }
  };
});
