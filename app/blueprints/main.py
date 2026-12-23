from flask import Blueprint, render_template, jsonify
from ..data.loader import load_team, load_alumni, load_professional, load_research_lines, load_bull_racing, load_publications, load_proceedings_all
from flask import Response
from ..idioma import rota, t
import re

bp = Blueprint('main', __name__)

TIPOS = (('journal_papers', 'Periódico', 'Journal'), ('conference_papers', 'Congresso', 'Conference'), ('conference_posters', 'Pôster', 'Poster'))

def lista_publicacoes():
    """Junta as três listas e lê o ano no nome do PDF (autor-autor-ANO-titulo.pdf)."""
    data, itens = load_publications(), []
    for chave, *tipo in TIPOS:
        for p in data.get(chave, []):
            ano = re.search(r'-((?:19|20)\d\d)-', p.get('pdf_link') or '')
            itens.append({**p, 'tipo': t(*tipo), 'ano': int(ano[1]) if ano else 0, 'doi': (p.get('doi') or '').strip()})
    itens.sort(key=lambda p: -p['ano'])
    anos = [p['ano'] for p in itens if p['ano']]
    por_ano = [(a, anos.count(a)) for a in range(min(anos), max(anos) + 1)] if anos else []
    return itens, por_ano

def linhas_de_pesquisa(itens):
    """Junta cada linha de data/research_lines.json com as publicações marcadas com "linha": "<id>"."""
    na_linha = lambda p, i: i in (p['linha'] if isinstance(p.get('linha'), list) else [p.get('linha')])
    return [{**l, 'trabalhos': [p for p in itens if na_linha(p, l['id'])]} for l in load_research_lines()]

@rota(bp, '/')
def index():
    itens, por_ano = lista_publicacoes()
    return render_template('pages/index.html', pubs=itens, por_ano=por_ano, linhas=linhas_de_pesquisa(itens), pessoas=load_alumni() + load_professional() + load_team())

@rota(bp, '/about/')
def about(): return render_template('pages/about.html', linhas=linhas_de_pesquisa(lista_publicacoes()[0]))

@rota(bp, '/publications/')
def publications():
    itens, por_ano = lista_publicacoes()
    return render_template('pages/publications.html', pubs=itens, por_ano=por_ano)

@rota(bp, '/extension/bull-racing/')
def bull_racing(): 
    return render_template('extension/bull_racing.html', bull=load_bull_racing())

@rota(bp, '/extension/faisca/')
def faisca(): 
    return render_template('extension/faisca.html')

@bp.route('/api/proceedings.json')
def proceedings_api():
    return jsonify(load_proceedings_all())
   
@bp.route('/robots.txt')
def robots():
    content = "User-agent: *\nAllow: /\nSitemap: https://lamec-ufpi.com.br/sitemap.xml"
    return Response(content, mimetype="text/plain")

@bp.route('/sitemap.xml')
def sitemap():
    # As principais páginas que o Google deve indexar
    pages = [
        {'loc': '/', 'changefreq': 'weekly', 'priority': '1.0'},
        {'loc': '/about/', 'changefreq': 'monthly', 'priority': '0.8'},
        {'loc': '/publications/', 'changefreq': 'monthly', 'priority': '0.9'},
        {'loc': '/research-team/', 'changefreq': 'monthly', 'priority': '0.8'},
        {'loc': '/alumni/', 'changefreq': 'yearly', 'priority': '0.6'},
        {'loc': '/extension/bull-racing/', 'changefreq': 'monthly', 'priority': '0.8'},
        {'loc': '/extension/faisca/', 'changefreq': 'monthly', 'priority': '0.8'},
        {'loc': '/simcompi/', 'changefreq': 'weekly', 'priority': '0.9'},
        {'loc': '/simcompi/submissions/', 'changefreq': 'weekly', 'priority': '0.8'},
        {'loc': '/simcompi/proceedings/', 'changefreq': 'monthly', 'priority': '0.8'},
        {'loc': '/simcompi/proceedings/arquivo/', 'changefreq': 'weekly', 'priority': '0.9'},
    ]
    
    pages += [{**p, 'loc': p['loc'] + 'en/'} for p in pages if 'proceedings' not in p['loc']]

    # Injetando dinamicamente os volumes no Sitemap
    from ..data.loader import load_proceedings_all
    all_vols = load_proceedings_all().get("volumes", [])
    for vol in all_vols:
        pages.append({
            'loc': f"/simcompi/proceedings/volume/{vol['id']}/",
            'changefreq': 'yearly',
            'priority': '0.7'
        })

    xml_template = render_template('components/sitemap.xml', pages=pages)
    return Response(xml_template, mimetype="text/xml") 

# Rota especial de erro que o GitHub Pages reconhece nativamente
@bp.route('/404.html')
def not_found():
    return render_template('pages/404.html')
