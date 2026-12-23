# LAMEC Site - Guia de Manutenção

Este documento contém instruções rápidas para manter e atualizar o conteúdo do site sem precisar alterar a lógica de roteamento ou de build.

## 1. Adicionar um Novo Volume de Anais

Quando o SIMCOMPI acabar e os PDFs forem gerados:
1. Vá em `data/proceedings/` e crie um arquivo novo (ex: `vol_4_2029.json`).
2. Siga exatamente esta estrutura (Nota: Não adicione comentários com `//` dentro do JSON, pois isso quebra o parser):

```json
{
  "id": "vol_4_2029",
  "title": "IV SIMCOMPI - Vol. 4 (2029)",
  "year": 2029,
  "cover_img": "simcompi/simcompi_4/capa.png",
  "full_pdf_link": "vol4/vol4_complete.pdf",
  "categories": [
    {
      "name": "Nome da Área/Categoria",
      "articles": [
        {
          "title": "Título do Artigo",
          "authors": "Autor A, Autor B",
          "doi": "[https://doi.org/10](https://doi.org/10)...",
          "abstract": "Resumo do artigo...",
          "keywords": "Palavra, Outra",
          "pdf": "vol4/artigo1.pdf"
        }
      ]
    }
  ]
}
```

Se um artigo não tiver DOI, coloque o valor como null (sem aspas).
3. Atualize o current_volume no arquivo app/config.py para apontar para o novo ID (vol_4_2029).


## 2. Atualizar Membros da Equipe ou Alumni

Abra data/team.json e adicione o novo membro na categoria apropriada. O site gera os modais e os links do Lattes automaticamente.

{
  "name": "Nome Sobrenome",
  "role": "Função ou Destino",
  "img": "images/team/foto.jpg",
  "lattes": "[https://lattes.cnpq.br/123456789](https://lattes.cnpq.br/123456789)",
  "posicao": "O que faz hoje, em uma frase.",
  "posicao_en": "Current position, in one sentence.",
  "tema": "Tema de pesquisa.",
  "tema_en": "Research topic.",
  "bio": "Opcional. Só aparece se posicao e tema não existirem. Aceita tags HTML."
}

Todos os campos do minicurrículo (`posicao`, `tema`, `lattes`, `bio`) são opcionais: o pop-up mostra só o que existir.

## 3. Criar a Página de uma Edição Anterior (SIMCOMPI)

Crie o template em app/templates/simcompi/novo_arquivo.html.

Adicione a rota no arquivo app/blueprints/proceedings.py.

Comece o template com `{% extends "simcompi/_base.html" %}`: ele traz o menu, as cores e o rodapé do SIMCOMPI. O link da nova página entra no menu desse mesmo arquivo.

Para a galeria de fotos, use a macro `galeria`. Não precisa tocar em JavaScript:

```html
{% from "components/macros.html" import galeria %}
{{ galeria([
  ('images/simcompi/simcompi_4/slide/foto1.jpg', 'Descrição para leitor de tela', 'Legenda da foto'),
  ('images/simcompi/simcompi_4/slide/foto2.jpg', 'Descrição para leitor de tela', 'Outra legenda')
], 'Fotos do IV SIMCOMPI') }}
```

## 4. Adicionar informações numa página já existente

A forma de adicionar conteúdo depende do tipo de página que você está editando. O site é dividido em **Páginas Estáticas** (textos fixos) e **Páginas Dinâmicas** (que puxam dados de listas).

### 4.1. Editando Páginas Estáticas (Ex: Sobre, Apresentação, Extensão)
Se você quiser alterar textos estruturais da página, adicionar novos parágrafos ou imagens:

1. Acesse a pasta `app/templates/`.
2. Navegue até a subpasta e abra o arquivo da página correspondente (ex: `app/templates/pages/about.html`).
3. Adicione o novo conteúdo usando tags HTML convencionais (`<p>` para textos, `<h3>` para subtítulos, `<ul> e <li>` para listas). De preferência copiar uma section/div já existente para evitar a quebra do estilo. 

**Inserir imagens:**
Primeiro, salve o arquivo da imagem na pasta `static/images/` (ou em uma subpasta específica lá dentro). Pode ser o original grande: o `build.py` gera sozinho as versões leves em WebP (`app/imagens.py`). Depois, use a macro `foto` no seu HTML:
```html
{% from "components/macros.html" import foto %}
{{ foto('images/nome-da-sua-imagem.jpg', 'Descrição da imagem') }}
```

**Inserir links**
<a href="[https://site-externo.com.br](https://site-externo.com.br)" target="_blank">Texto clicável aqui</a>

## 5. Atualizar a Bull Racing

A página de extensão fica em `/extension/bull-racing/`. Edite o conteúdo em `data/bull_racing.json`. A ordem de cada lista determina a ordem na página.

| Conteúdo | Onde editar | Como atualizar |
| --- | --- | --- |
| Diretoria e coordenação | `board.members` e `board.coordinators` | Em cada cartão, preencha `name`, `role` e `img`. Preencha `profile_url` com um link direto do Lattes ou LinkedIn. O botão “Ver perfil” fica inativo enquanto o valor for `null`. |
| Competição | `competition.slides` e `competition.album` | Para cada slide, informe `img`, descrição visual em `alt`, legenda em `caption` e as dimensões originais em pixels em `width` e `height`. Defina em `album.url` o destino do botão “Ver mais”. |
| Patrocínio e apoio | `partners` | Atualize os créditos atuais em `institutions`. A lista `logos` pertence à edição identificada em `archive_title`. Cada marca tem `name`, `img` e, opcionalmente, `url`. |
| Protótipos | `prototype` e `archive` | Edite o carro em desenvolvimento em `prototype.specs`. A ficha histórica usa `archive.groups`, com linhas `label` e `value`. Atualize as vistas em `cad` e a revista em `source`. |
| Textos e contato | `brand`, `hero`, `about` e `recruitment` | Edite os textos, legendas e destinos dos botões. Mantenha os valores de `nav[].anchor` associados aos IDs das seções do template. |

Para as imagens, siga a [seção 4.1](#41-editando-páginas-estáticas-ex-sobre-apresentação-extensão). A pasta desta página é `static/images/extension/bull/`. No JSON, escreva apenas o caminho dentro dela, como `diretores/luiza-simm.jpeg` ou `competicao/fsae-2023-01.webp`. O nome e a extensão devem corresponder ao arquivo, inclusive nas maiúsculas.

Para compilar, testar e abrir a prévia, consulte [Desenvolvimento Local no README](README.md#-desenvolvimento-local). O fluxo de publicação está descrito em [Arquitetura](README.md#-arquitetura).

## 6. Linhas de pesquisa

Os textos ficam em `data/research_lines.json`, uma entrada por linha: `id`, `nome` (aba), `descricao` (lista de parágrafos) e `simulacao`. Eles aparecem na página inicial e na página Sobre.

**Para ligar um trabalho a uma linha**, acrescente `"linha"` à publicação em `data/publications.json`:

```json
{
  "title": "Título do trabalho",
  "linha": "taludes",
  "pdf_link": "publications/autor-2027-titulo.pdf"
}
```

Os ids atuais são `solo`, `offshore`, `otimizacao`, `taludes` e `elastomeros`. Se o trabalho for de duas linhas, use uma lista: `"linha": ["solo", "offshore"]`. Enquanto uma linha não tem trabalhos, a página mostra só o convite para pesquisar nela. O teste de integridade avisa se o id não existir.

## 7. Visual dos anais: original ou novo

Os anais usam o visual original. A versão redesenhada está guardada e entra trocando uma linha em `app/config.py`:

```python
ANAIS_VISUAL = os.environ.get("ANAIS_VISUAL", "original")   # troque "original" por "novo"
```

Para só espiar, sem mudar nada: `ANAIS_VISUAL=novo python build.py`. Os endereços, os PDFs e a API são os mesmos nos dois. Os templates ficam em `app/templates/anais/original/` e `app/templates/anais/novo/`. O visual original usa `static/style.css`, `static/main.js` e `static/proceedings.js`; não apague esses arquivos.

Não mude as rotas de `app/blueprints/proceedings.py`: o ISSN e os DOIs apontam para elas.

## 8. Estilo e simulações

* **Uma folha de estilo só para o site novo:** `static/css/site.css`. Cada subsite muda as variáveis de cor no começo do arquivo: `.t-bull`, `.t-faisca`, `.t-simcompi` e `.t-anais`.
* **Simulações:** uma por arquivo em `static/js/sim/`, com o desenho tirado das simulações feitas no LAMEC (o cabeçalho de cada arquivo diz de qual HTML veio). Elas rodam sozinhas, em loop, enquanto estão na tela, e há um botão de pausa. No computador, o slider acompanha e também controla; a borracha não tem slider: clicar nela pausa o loop para a pessoa puxar e soltar, e ele volta 3 s depois. No celular e no tablet só há a pausa. A seção ocupa a altura da tela e não muda de tamanho: um texto de linha muito maior que os atuais ganha rolagem interna. A duração e o tipo de loop são os campos `ciclo` e `volta` de cada arquivo. O começo de `static/js/simulacoes.js` explica como criar outra.
* **Dados das simulações:** `sim/topologia.json` guarda as 173 etapas da otimização (malha 120 × 40) e `sim/borracha.json` os estados da borracha. São os resultados dos HTMLs originais, só compactados. Ondas, torre e talude são calculados na hora.
* **Camaleão 3D:** `static/js/camaleao3d.js`, sem biblioteca. Só liga em computador (tela de 1024 px ou mais, com mouse). Em celular e tablet fica o desenho 2D em SVG e nada do 3D é baixado. O mesmo vale para navegador sem WebGL2.

## 9. Português e inglês

O português é o idioma principal e fica no endereço normal. O inglês fica no mesmo endereço com `/en/` no fim: `/about/` e `/about/en/`. O build gera os dois, e o botão EN/PT do topo troca de um para o outro. Os anais não têm versão em inglês, e o endereço deles não mudou.

Para traduzir, escreva os dois textos lado a lado.

No HTML:

```html
<h2>{{ t('Texto em português', 'Text in English') }}</h2>
```

No JSON (e no `EVENT` de `app/config.py`), repita o campo com `_en` no fim:

```json
"title": "Texto em português",
"title_en": "Text in English"
```

Se faltar o inglês, nada quebra: a página em inglês mostra o português. Para ver o que falta traduzir:

```bash
python ferramentas/traducao.py
```

Página nova: registre a rota com `@rota(bp, '/minha-pagina/')` em vez de `@bp.route(...)`, e ela já nasce com `/minha-pagina/en/`.
