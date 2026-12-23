from hashlib import md5
from pathlib import Path
from flask import Flask, request
from .idioma import prepara, traduz, idioma
from .config import EVENT, CURRENT_YEAR, ANAIS_VISUAL

def create_app():
    # Aponta as pastas estáticas e templates subindo um nível, já que a pasta app/ está isolada
    app = Flask(__name__, template_folder='templates', static_folder='../static')
    app.config['ANAIS_VISUAL'] = ANAIS_VISUAL

    # Injeção Global: mata hardcodes nos templates
    @app.context_processor
    def inject_global():
        return dict(
            current_endpoint=request.endpoint, 
            event=traduz(EVENT), 
            current_year=CURRENT_YEAR,
            tem_ingles=app.url_map.is_endpoint_expecting(request.endpoint, 'lang') if request.endpoint else False,
            caminho_pt=request.path[:-3] if idioma() == 'en' else request.path
        )

    prepara(app)

    # Endereço de CSS e JS com a versão (?v=...). Quando um deles muda, o navegador baixa tudo de novo
    # em vez de misturar a página nova com um arquivo antigo guardado em cache.
    pasta = Path(app.static_folder)
    versao = md5(b''.join(f.read_bytes() for d in ('css', 'js') for f in sorted((pasta / d).rglob('*')) if f.is_file())).hexdigest()[:8]
    app.jinja_env.globals.update(versao='?v=' + versao)
    from .imagens import versoes
    app.jinja_env.globals.update(versoes=versoes)

    # Registro dos Blueprints
    from .blueprints.main import bp as main_bp
    from .blueprints.people import bp as people_bp
    from .blueprints.proceedings import bp as proceedings_bp

    app.register_blueprint(main_bp)
    app.register_blueprint(people_bp)
    app.register_blueprint(proceedings_bp)

    return app
