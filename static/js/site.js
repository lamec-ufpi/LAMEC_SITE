/* Comportamentos comuns a todas as páginas */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], L = (pt, en) => document.documentElement.lang === 'en' ? en : pt;
  // menu do celular
  const mn = $('.mn'), nav = $('#nav');
  if (mn && nav) { const abre = o => { nav.classList.toggle('on', o); mn.setAttribute('aria-expanded', o); mn.textContent = o ? L('Fechar', 'Close') : 'Menu' }; mn.onclick = () => abre(!nav.classList.contains('on')); nav.addEventListener('click', e => { if (e.target.closest('a')) abre(false) }); nav.addEventListener('keydown', e => { if (e.key === 'Escape') { abre(false); mn.focus() } }) }
  // ficha de pessoa
  const fx = $('#ficha');
  if (fx) {
    const pe = (k, v, html) => { const d = $(`[data-p=${k}]`, fx); d[html ? 'innerHTML' : 'textContent'] = v; d.hidden = !v; if (d.tagName === 'DD') d.previousElementSibling.hidden = !v };
    $$('[data-ficha]').forEach(b => b.onclick = () => { const d = b.dataset, im = $('img', fx); im.src = d.img; im.alt = L('Foto de ', 'Photo of ') + d.nome; $('h2', fx).textContent = d.nome; $('.o', fx).textContent = d.papel.trim(); pe('posicao', d.posicao); pe('tema', d.tema); pe('bio', d.bio, true); $('dl', fx).hidden = !d.posicao && !d.tema; const a = $('a.bt', fx); a.hidden = !d.link; a.style.display = d.link ? '' : 'none'; a.href = d.link || '#'; $('span', a).textContent = /linkedin/.test(d.link) ? 'LinkedIn' : L('Currículo Lattes', 'Lattes CV'); const rt = $('.rt', fx); rt.style.cssText = b.style.cssText; fx.showModal(); fx.scrollTop = 0 });
    $('.fechar', fx).onclick = () => fx.close(); fx.addEventListener('click', e => { if (e.target === fx) fx.close() })
  }
  // contagem regressiva
  $$('[data-contagem]').forEach(c => { const f = new Date(c.dataset.contagem).getTime(), s = $$('span', c); const t = () => { const d = Math.max(0, f - Date.now()) / 1e3; [d / 86400, d / 3600 % 24, d / 60 % 60, d % 60].forEach((v, i) => s[i].textContent = String(Math.floor(v)).padStart(2, '0')) }; t(); const id = setInterval(() => c.isConnected ? t() : clearInterval(id), 1000) });
  // prazos: marca o que já passou e o próximo
  $$('[data-prazos]').forEach(l => { const h = new Date; h.setHours(0, 0, 0, 0); let ag = false; $$('li', l).forEach(i => { const [d, m, a] = i.dataset.dia.split('/').map(Number), x = new Date(a, m - 1, d); if (x < h) i.classList.add('foi'); else if (!ag) { ag = true; i.classList.add('agora') } }) });
  // galerias
  $$('.gal').forEach(g => { const u = $('ul', g); $$('[data-ir]', g).forEach(b => b.onclick = () => { const w = u.children[0]?.getBoundingClientRect().width || 300; u.scrollBy({ left: +b.dataset.ir * (w + 14), behavior: 'smooth' }) }) });
  // publicações: ano, tipo e busca
  const pl = $('#pl');
  if (pl) {
    const its = $$('li', pl), lim = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), an = $('#an'), tp = $('#tp'), q = $('#q'); let ano = '', tipo = ''; its.forEach(l => l.k = lim(l.textContent));
    const pint = () => { const t = lim(q.value.trim()).split(/\s+/); let n = 0; its.forEach(l => { const ok = (!ano || l.dataset.a === ano) && (!tipo || l.dataset.t === tipo) && t.every(w => l.k.includes(w)); l.hidden = !ok; n += ok }); $('#qt').textContent = n === 0 ? L('Nenhum trabalho encontrado', 'No papers found') : n === 1 ? L('1 trabalho', '1 paper') : n + L(' trabalhos', ' papers'); $$('button', an).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === ano)); $$('button', tp).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === tipo)) };
    an.onclick = e => { const b = e.target.closest('button'); if (b) { ano = ano === b.dataset.v ? '' : b.dataset.v; pint() } }; tp.onclick = e => { const b = e.target.closest('button'); if (b) { tipo = b.dataset.v; pint() } }; q.oninput = pint;
    const h = location.hash.slice(1); if (/^\d{4}$/.test(h)) { ano = h; pint() }
  }
  // fotos sorteadas a cada visita: todas estão no HTML, só mudam a ordem e quais aparecem
  $$('[data-sorteio]').forEach(cx => { const f = [...cx.children], n = +cx.dataset.sorteio; for (let i = f.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[f[i], f[j]] = [f[j], f[i]] } f.forEach((e, i) => e.hidden = i >= n); cx.append(...f) });
})();
