from flask import Blueprint, render_template, abort, current_app
from ..data.loader import load_committees, load_event_info, load_proceedings_all, load_proceedings_volume
from ..config import EVENT
from ..idioma import rota

bp = Blueprint('proceedings', __name__)

# Evento
@rota(bp, '/simcompi/')
def simcompi(): return render_template('simcompi/simcompi.html')

@rota(bp, '/simcompi/submissions/')
def submissions(): return render_template('simcompi/submissions.html', event_info=load_event_info())

@rota(bp, '/simcompi/committees/')
def committees_page(): return render_template('simcompi/committees.html', committees=load_committees())

@rota(bp, '/simcompi/contact-us/')
def contact_us(): return render_template('simcompi/contact-us.html')

@rota(bp, '/simcompi/edicoes-anteriores/i-simcompi/')
def i_simcompi(): return render_template('simcompi/i_simcompi.html')

@rota(bp, '/simcompi/edicoes-anteriores/ii-simcompi/')
def ii_simcompi(): return render_template('simcompi/ii_simcompi.html')

# Anais: o visual (original ou novo) é escolhido em app/config.py. Os endereços são os mesmos nos dois.
def anais(pagina, **dados): return render_template(f'anais/{current_app.config["ANAIS_VISUAL"]}/{pagina}.html', **dados)

@bp.route('/simcompi/proceedings/')
def proceedings_index(): return anais('proceedings', proceedings_data=load_proceedings_all())

@bp.route('/simcompi/proceedings/apresentacao/')
def apresentacao(): return anais('apresentacao')

@bp.route('/simcompi/proceedings/expediente/')
def expediente(): return anais('expediente', committees=load_committees())

@bp.route('/simcompi/proceedings/normas/')
def normas(): return anais('normas')

@bp.route('/simcompi/proceedings/contato/')
def contato_anais(): return anais('contato_anais')

@bp.route('/simcompi/proceedings/arquivo/')
def arquivo(): return anais('arquivo', proceedings_data=load_proceedings_all())

@bp.route('/simcompi/proceedings/volume/<volume_id>/')
def volume(volume_id):
    vol = load_proceedings_volume(volume_id)
    if not vol:
        if volume_id == EVENT["current_volume"]:
            vol = {'id': EVENT["current_volume"], 'title': 'Volume Atual', 'year': EVENT["start_utc"][:4], 'categories': []}
        else:
            abort(404)
    return anais('volume', volume=vol)