"""Português e inglês no mesmo site. O português é o principal e fica no endereço normal; o inglês fica no mesmo endereço com /en/ no fim.

Para traduzir, os dois textos ficam lado a lado:
  no HTML:  {{ t('Texto em português', 'Text in English') }}
  no JSON:  "titulo": "Texto em português",
            "titulo_en": "Text in English"
Sem o inglês, a página em inglês mostra o português. `python ferramentas/traducao.py` lista o que falta.
"""
from flask import g, has_request_context
from markupsafe import Markup

IDIOMAS = ('pt', 'en')

def idioma(): return g.get('lang', 'pt') if has_request_context() else 'pt'

def t(pt, en=''): return Markup(en if en and idioma() == 'en' else pt)

def data(d):
    """Data do JSON (15/06/2026). Em inglês vira 'Jun 15, 2026', porque 10/12 lá é lido como 12 de outubro."""
    if idioma() != 'en': return d
    dia, mes, ano = d.split('/')
    return f"{'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()[int(mes) - 1]} {int(dia)}, {ano}"

def traduz(dado):
    """Nas páginas em inglês, troca cada campo pelo irmão terminado em _en, quando ele existe."""
    if idioma() != 'en': return dado
    if isinstance(dado, list): return [traduz(v) for v in dado]
    if isinstance(dado, dict): return {k: traduz(dado.get(f'{k}_en') or v) for k, v in dado.items() if not k.endswith('_en')}
    return dado

def rota(bp, caminho):
    """Registra a página em português (/caminho/) e em inglês (/caminho/en/)."""
    def liga(f):
        bp.add_url_rule(caminho, f.__name__, f, defaults={'lang': 'pt'})
        bp.add_url_rule(f'{caminho}<any(en):lang>/', f.__name__, f)
        return f
    return liga

def prepara(app):
    @app.url_value_preprocessor
    def le(endpoint, valores): g.lang = (valores or {}).pop('lang', 'pt')

    @app.url_defaults
    def mantem(endpoint, valores):                      # os links de uma página em inglês levam a páginas em inglês
        if 'lang' not in valores and app.url_map.is_endpoint_expecting(endpoint, 'lang'): valores['lang'] = idioma()

    app.jinja_env.globals.update(t=t, idioma=idioma, dia=data)

def paginas_em_ingles(app):
    """Endpoints que têm versão em inglês, para o build gerar todas."""
    return sorted({r.endpoint for r in app.url_map.iter_rules() if 'lang' in r.arguments})
