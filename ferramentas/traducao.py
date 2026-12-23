"""Lista os textos do site que ainda não têm versão em inglês. Uso, na raiz do repositório:  python ferramentas/traducao.py"""
import json, re, sys
from pathlib import Path
RAIZ = Path(__file__).resolve().parents[1]
CAMPOS = {'nome', 'descricao', 'posicao', 'tema', 'subtitle', 'title', 'description', 'label', 'lead', 'text', 'alt', 'caption', 'role', 'value', 'coordination', 'cad_title', 'archive_title', 'thanks'}
IGUAIS = {'Powertrain', 'Marketing', 'BR-02', 'XT660', 'ECU FuelTech 450', 'P185/70 R14', '340 kg'}      # iguais nos dois idiomas

def do_json(dado, onde):
    if isinstance(dado, list): return [x for i, v in enumerate(dado) for x in do_json(v, f'{onde}[{i}]')]
    if not isinstance(dado, dict): return []
    falta = [f'{onde}.{k}: {v if isinstance(v, str) else v[0]}' for k, v in dado.items() if k in CAMPOS and v and v not in list(IGUAIS) and not dado.get(k + '_en') and isinstance(v if isinstance(v, str) else v[0], str)]
    return falta + [x for k, v in dado.items() if not k.endswith('_en') for x in do_json(v, f'{onde}.{k}')]

def procura():
    falta = []
    for nome, chaves in (('research_lines', None), ('bull_racing', None), ('team', {'alumni', 'professional_career'})):
        dado = json.loads((RAIZ / 'data' / f'{nome}.json').read_text(encoding='utf-8'))
        if chaves: dado = {k: [{c: m.get(c) for c in ('posicao', 'posicao_en', 'tema', 'tema_en')} for m in v] for k, v in dado.items() if k in chaves}
        falta += do_json(dado, f'data/{nome}.json')
    for f in sorted((RAIZ / 'app' / 'templates').rglob('*.html')):
        if 'anais' in f.parts or f.name == '404.html': continue
        texto = f.read_text(encoding='utf-8')
        falta += [f'{f.relative_to(RAIZ)}: {m[1][:90]}' for m in re.finditer(r"\bt\('((?:[^'\\]|\\.)*)'\)", texto)]                                    # t() com um idioma só
        solto = re.sub(r'\{#.*?#\}|\{%.*?%\}|\{\{.*?\}\}|<script.*?</script>', '', texto, flags=re.S)
        falta += [f'{f.relative_to(RAIZ)}: {m[1].strip()[:90]}' for m in re.finditer(r'>([^<>]*[ãõçáéíóúâêô][^<>]*)<', solto) if not re.search(r'Petrônio|Projeto Faísca|Profa?\. |Dr\. |^\s*(?:[A-ZÀ-Ú][\wÀ-ú]+ ?){2,3}\s*$', m[1])]   # português fora do t()
    return falta

if __name__ == '__main__':
    lista = procura(); print('\n'.join(lista) or 'Tudo traduzido.'); print(f'\n{len(lista)} texto(s) sem inglês.' if lista else '')
    sys.exit(0)
