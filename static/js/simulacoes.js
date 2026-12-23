/* Palco das linhas de pesquisa. Cada simulação é um quadro que depende só de t (de 0 a 1), como a posição de um vídeo.
   Todas começam sozinhas e ficam em loop enquanto estão na tela. O botão de pausa vale para a linha aberta: ao trocar de linha, a simulação começa rodando.
   No computador: mexer no slider ou arrastar o desenho segura o quadro, e 2,5 s depois ele segue dali. A borracha não tem slider: clicar nela pausa o loop para puxar e soltar, e ele volta 3 s depois do último puxão.
   No celular e no tablet não há controle além da pausa. As linhas viram guias, e deslizar o desenho para o lado troca de linha.
   O arquivo js/sim/<nome>.js é baixado quando a linha dele abre. Para criar outra, registre:
   SIM.registra('nome', ferramentas => ({
     rotulo, inicio,              nome do slider e quadro que melhor resume a simulação (0 a 1)
     ciclo, volta,                segundos de 0 a 1 e o que fazer no fim:
                                  'emenda' (o fim é igual ao começo), 'recomeca' (segura, apaga e volta) ou 'elastico' (estica e solta)
     vista: [largura, altura],    tamanho do desenho; o palco ajusta à tela. Com livre: true, desenha em pixels, nessa proporção
     legenda,                     descrição para leitor de tela
     leitura(t, opcao),           frase embaixo do desenho
     desenha(c, t, opcao, W, H),
     opcoes?, escala?, dados?, prepara?(json), passo?, curso?
   }))
   Os textos usam L('português', 'English'). Com dados: true, o palco baixa js/sim/<nome>.json e entrega a prepara(). */
(() => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), en = document.documentElement.lang === 'en', L = (pt, ingles) => en ? ingles : pt;
  const ferramentas = { clamp, L, num: (v, d = 1) => en ? v.toFixed(d) : v.toFixed(d).replace('.', ',') };
  const fab = {}; window.SIM = { registra: (n, f) => fab[n] = f };
  document.querySelectorAll('[data-palco]').forEach(raiz => {
    const $ = s => raiz.querySelector(s), cv = $('canvas'), c = cv.getContext('2d'), abas = [...raiz.querySelectorAll('details[data-sim]')], guias = $('[data-guias]');
    const sl = $('[data-slider]'), nome = $('[data-rotulo]'), op = $('[data-opcoes]'), bt = $('[data-toca]'), txt = $('[data-texto]'), esc = $('[data-escala]');
    const mouse = matchMedia('(hover:hover) and (pointer:fine) and (min-width:901px)');        // só nele há controle manual
    const prontas = {}; let s = null, W = 0, H = 0, k = 1, atual = '';
    const pinta = () => {
      if (!s || !W) return; const [vw, vh] = s.vista; k = Math.min(W / vw, H / vh); c.clearRect(0, 0, W, H); c.save(); c.translate((W - vw * k) / 2, (H - vh * k) / 2);
      if (s.livre) s.desenha(c, s.t, s.o, vw * k, vh * k); else { c.scale(k, k); s.desenha(c, s.t, s.o) } c.restore();
      const frase = s.leitura(s.t, s.o); if (txt.textContent !== frase) txt.textContent = frase; sl.value = s.t * 1000; sl.style.setProperty('--p', s.t * 100 + '%')
    };
    const mede = () => { const r = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; if (!W) return; cv.width = Math.round(W * r); cv.height = Math.round(H * r); c.setTransform(r, 0, 0, r, 0, 0); pinta() };

    // ---------- loop: u é o tempo da simulação, em segundos ----------
    const FIM = 1.6, SOME = .4, SEGURA = .35, RETORNO = .8, DESCANSO = .3;
    let toca = true, visivel = false, mexe = false, espera = 0, raf = 0, antes = 0, u = 0, puxada = 1, soltou = false, brinca = false, volta = 0;
    // borracha solta: volta em 0,8 s, passa pelo repouso e ainda dá um repique pequeno
    const retorno = p => p >= 1 ? 0 : (1 - p) ** 2 * Math.abs(Math.cos(1.5 * Math.PI * p));
    const avanca = dt => {
      u += dt; const T = s.ciclo;
      if (s.volta === 'elastico') { if (u >= T + SEGURA + RETORNO + DESCANSO) { u = 0; puxada = 1; soltou = false } s.t = u < T ? Math.sin(Math.PI / 2 * u / T) : u < T + SEGURA ? 1 : puxada * retorno((u - T - SEGURA) / RETORNO) }
      else if (s.volta === 'recomeca') { if (u >= T + FIM + SOME) u = 0; s.t = Math.min(1, u / T); cv.style.opacity = u > T + FIM ? 1 - (u - T - FIM) / SOME : Math.min(1, u / SOME) }
      else { u %= T; s.t = u / T }
    };
    const quadro = agora => {
      raf = 0; if (!s || !(toca || soltou) || !visivel || document.hidden) return; raf = requestAnimationFrame(quadro);
      const dt = agora - antes; if (dt < 15) return; antes = agora; if (mexe || agora < espera) return; avanca(Math.min(dt, 100) / 1000); pinta()
    };
    const anda = () => { if (!raf) { antes = performance.now(); raf = requestAnimationFrame(quadro) } };
    const liga = v => { clearTimeout(volta); toca = v; brinca = false; espera = 0; const r = v ? L('Pausar a simulação', 'Pause the simulation') : L('Rodar a simulação', 'Play the simulation'); bt.setAttribute('aria-label', r); bt.title = r; bt.classList.toggle('parado', !v); if (v) anda(); else cv.style.opacity = '' };
    bt.hidden = false; liga(true); bt.onclick = () => liga(!toca); document.addEventListener('visibilitychange', anda);
    new IntersectionObserver(e => { visivel = e[e.length - 1].isIntersecting; if (visivel) anda() }, { threshold: .1 }).observe(cv);

    // ---------- controle manual ----------
    let vez = 0; const manual = t => { s.t = clamp(t, 0, 1); u = s.t * s.ciclo; cv.style.opacity = ''; espera = performance.now() + 2500; if (!vez) vez = requestAnimationFrame(() => { vez = 0; pinta() }) };        // no máximo um desenho por quadro da tela
    const larga = () => { if (!mexe) return; mexe = false; cv.classList.remove('puxa'); if (s?.volta === 'elastico') { puxada = s.t; u = s.ciclo + SEGURA; espera = 0; soltou = true; anda(); if (brinca) { clearTimeout(volta); volta = setTimeout(() => { if (brinca) liga(true) }, 3000) } } else espera = performance.now() + 2500 };
    sl.oninput = () => { if (s) { manual(sl.value / 1000); sl.setAttribute('aria-valuetext', s.leitura(s.t, s.o)) } }; sl.addEventListener('pointerdown', () => mexe = true); for (const n of ['pointerup', 'pointercancel', 'change', 'blur']) sl.addEventListener(n, larga);
    // pegar a borracha pausa o loop. Ele volta sozinho 3 s depois do último puxão
    const pega = () => { clearTimeout(volta); mexe = true; if (toca) { liga(false); brinca = true } cv.classList.add('puxa') };
    let x0 = null; cv.addEventListener('pointerdown', e => { if (!s || e.button) return; x0 = [e.clientX, s.t, e.clientY]; if (mouse.matches) { cv.setPointerCapture(e.pointerId); if (s.volta === 'elastico') pega() } });
    cv.addEventListener('pointermove', e => { if (!x0 || !s || !mouse.matches || Math.abs(e.clientX - x0[0]) < 3 && !mexe) return; mexe = true; manual(x0[1] + (e.clientX - x0[0]) / (s.vista[0] * k * (s.curso || .8))) });
    cv.addEventListener('pointerup', e => { if (x0 && !mouse.matches) { const d = e.clientX - x0[0], i = abas.findIndex(a => a.open) + (d < 0 ? 1 : -1); if (Math.abs(d) > 45 && Math.abs(d) > 1.5 * Math.abs(e.clientY - x0[2]) && abas[i]) abas[i].open = true } x0 = null; larga() }); cv.addEventListener('pointercancel', () => { x0 = null; larga() });
    // borracha pelo teclado: a seta para a direita puxa, soltar a tecla solta
    cv.addEventListener('keydown', e => { if (s?.volta === 'elastico' && e.key === 'ArrowRight') { e.preventDefault(); pega(); manual(s.t + .04) } }); cv.addEventListener('keyup', larga); cv.addEventListener('blur', larga);

    // ---------- troca de linha ----------
    const monta = n => {
      s = prontas[n]; s.t = 0; u = 0; puxada = 1; soltou = mexe = false; espera = 0; liga(true); cv.style.opacity = ''; const solta = s.volta === 'elastico';
      nome.textContent = s.rotulo; cv.setAttribute('aria-label', s.legenda); sl.hidden = solta; sl.step = s.passo || 1; cv.classList.toggle('elastica', solta); if (solta && mouse.matches) cv.tabIndex = 0; else cv.removeAttribute('tabindex');
      op.hidden = !s.opcoes; op.replaceChildren(); esc.hidden = !s.escala;
      if (s.opcoes) { const e = document.createElement('span'); e.textContent = s.opcoes.rotulo; op.setAttribute('aria-label', s.opcoes.rotulo); op.append(e, ...s.opcoes.itens.map(([v, r]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = r; b.setAttribute('aria-pressed', v === s.o); b.onclick = () => { s.o = v; [...op.querySelectorAll('button')].forEach(x => x.setAttribute('aria-pressed', x === b)); pinta() }; return b })) }
      if (s.escala) { const [q, d, f, a] = esc.children, m = s.escala.cores; q.textContent = s.escala.rotulo; d.textContent = s.escala.de; f.style.background = `linear-gradient(90deg,${m.map((x, i) => `${x} ${i / m.length * 100}% ${(i + 1) / m.length * 100}%`)})`; a.textContent = s.escala.ate }
      mede(); anda()
    };
    const baixa = src => new Promise((ok, nao) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = nao; document.head.append(e) });
    const abre = async t => {
      const n = t.dataset.sim, src = t.dataset.src; if (n === atual) return; atual = n; s = null; if (prontas[n]) return monta(n); txt.textContent = L('Carregando…', 'Loading…');
      try { if (!fab[n]) await baixa(src); const d = fab[n](ferramentas); if (d.dados) d.prepara(await (await fetch(src.replace(/\.js(?=\?|$)/, '.json'))).json()); d.t = 0; d.o = d.opcoes?.inicial; prontas[n] = d; if (atual === n) monta(n) }
      catch (e) { console.warn(e); if (atual === n) { atual = ''; txt.textContent = L('A simulação não carregou. Feche e abra esta linha para tentar de novo.', 'The simulation did not load. Close and open this area to try again.') } }
    };
    // guias do celular: um botão por linha, no lugar dos títulos que abrem e fecham
    const bs = abas.map(d => { const b = document.createElement('button'); b.type = 'button'; b.textContent = d.querySelector('summary').textContent; b.onclick = () => d.open = true; return b }); guias.append(...bs); guias.hidden = false; raiz.classList.add('pronto');
    const marca = () => abas.forEach((d, i) => { bs[i].setAttribute('aria-pressed', d.open); if (d.open) guias.scrollTo({ left: bs[i].offsetLeft - (guias.clientWidth - bs[i].offsetWidth) / 2, behavior: 'smooth' }) });
    abas.forEach(d => d.addEventListener('toggle', () => { if (d.open) { abas.forEach(x => { if (x !== d) x.open = false }); marca(); abre(d) } })); marca();
    new ResizeObserver(mede).observe(cv); mouse.addEventListener('change', () => { if (s) monta(atual) });
    const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { io.disconnect(); const d = abas.find(a => a.open) || abas[0]; d.open = true; abre(d) } }, { rootMargin: '600px' }); io.observe(raiz);
    raiz.sim = { get s() { return s }, prontas, pinta, get toca() { return toca && !!raf }, liga, para: (t, o) => { liga(false); soltou = false; s.t = t; if (o !== undefined) s.o = o; const a = performance.now(); pinta(); return performance.now() - a } };
  });
})();
