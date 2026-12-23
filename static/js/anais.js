/* Arquivo dos anais: busca (?q=) e organização (#author, #title, #category) a partir de /api/proceedings.json */
(async () => {
  const alvo = document.getElementById('archive-results'), molde = document.getElementById('article-card-template'); if (!alvo || !molde) return;
  const capas = alvo.innerHTML, res = document.getElementById('resumo-busca'), form = document.getElementById('searchForm'), campo = document.getElementById('searchInput');
  const lim = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); let artigos = [];
  const cartao = a => { const n = molde.content.cloneNode(true), $ = k => n.querySelector(`[data-c=${k}]`); $('title').textContent = a.title; $('authors').textContent = a.authors; $('volume').textContent = a.volumeTitle; $('abstract').textContent = a.abstract || 'Não informado.'; if (a.keywords && !/informad/i.test(a.keywords)) $('keywords').lastChild.textContent = ' ' + a.keywords; else $('keywords').remove(); if (a.doi) $('doi').href = a.doi; else $('doi').remove(); if (a.pdf_path && a.pdf_path !== '#') $('pdf').href = window.LAMEC_CONFIG.staticRoot + a.pdf_path; else $('pdf').remove(); return n };
  const mostra = (l, grupos) => { alvo.replaceChildren(); const g = new Map; l.forEach(a => { const k = grupos ? a.categoryName : ''; g.has(k) || g.set(k, []); g.get(k).push(a) }); g.forEach((v, k) => { if (k) { const h = document.createElement('h2'); h.textContent = k; h.style.cssText = 'font-size:clamp(22px,2.2vw,28px);margin:44px 0 10px'; alvo.append(h) } const u = document.createElement('ul'); u.className = 'ar sem'; u.append(...v.map(cartao)); alvo.append(u) }) };
  const por = k => [...artigos].sort((a, b) => lim(a[k]).localeCompare(lim(b[k])));
  const busca = q => { const t = lim(q).trim(), l = artigos.filter(a => lim(`${a.title} ${a.authors} ${a.doi || ''}`).includes(t)); mostra(l); res.textContent = l.length ? `${l.length} ${l.length === 1 ? 'artigo encontrado' : 'artigos encontrados'} para “${q.trim()}”` : `Nenhum artigo encontrado para “${q.trim()}”` };
  const pelaHash = () => { const h = location.hash.slice(1), m = { author: ['authors', 'em ordem de autor'], title: ['title', 'em ordem de título'], category: ['categoryName', 'por categoria'] }[h]; if (m) { mostra(por(m[0]), h === 'category'); res.textContent = `${artigos.length} artigos, ${m[1]}` } else { alvo.innerHTML = capas; res.textContent = '' } document.querySelectorAll('[data-ordem] a').forEach(a => a.getAttribute('href') === '#' + (m ? h : 'volumes') ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')) };
  try {
    const r = await fetch(window.LAMEC_CONFIG.proceedingsApiUrl); if (!r.ok) throw r.status; const d = await r.json();
    artigos = d.volumes.flatMap(v => v.categories.flatMap(c => c.articles.map(a => ({ ...a, volumeTitle: v.title, categoryName: c.name }))));
    addEventListener('hashchange', pelaHash); form.addEventListener('submit', e => { e.preventDefault(); busca(campo.value) });
    const q = new URLSearchParams(location.search).get('q'); if (q) { campo.value = q; busca(q) } else pelaHash()
  } catch { res.textContent = 'Não foi possível carregar a busca agora. Os volumes continuam disponíveis abaixo.' }
})();
