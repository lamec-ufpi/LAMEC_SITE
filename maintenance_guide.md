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
  "bio": "<b>Posição Atual:</b> Opcional. <br> Aceita tags HTML."
}

## 3. Criar a Página de uma Edição Anterior (SIMCOMPI)

Crie o template em app/templates/simcompi/edicoes-anteriores/novo_arquivo.html.

Adicione a rota no arquivo app/blueprints/proceedings.py.

Adicione o link da nova página no menu dropdown em app/templates/components/navbar.html.

Para adicionar o carrossel de fotos (Slider): Utilize a variável slides injetando os caminhos da pasta static e passe via atributo data-slides diretamente no HTML, sem precisar tocar em JavaScript:

```html
{% set slides = [
  url_for('static', filename='images/simcompi/simcompi_4/slide/foto1.jpg'),
  url_for('static', filename='images/simcompi/simcompi_4/slide/foto2.jpg')
] %}
<img id="simcompi-4-slider" data-slides='{{ slides | tojson | safe }}' alt="Galeria">


```

## 4. Adicionar informações numa página já existente

A forma de adicionar conteúdo depende do tipo de página que você está editando. O site é dividido em **Páginas Estáticas** (textos fixos) e **Páginas Dinâmicas** (que puxam dados de listas).

### 4.1. Editando Páginas Estáticas (Ex: Sobre, Apresentação, Extensão)
Se você quiser alterar textos estruturais da página, adicionar novos parágrafos ou imagens:

1. Acesse a pasta `app/templates/`.
2. Navegue até a subpasta e abra o arquivo da página correspondente (ex: `app/templates/main/about.html`).
3. Adicione o novo conteúdo usando tags HTML convencionais (`<p>` para textos, `<h3>` para subtítulos, `<ul> e <li>` para listas). De preferência copiar uma section/div já existente para evitar a quebra do estilo. 

**Inserir imagens:**
Primeiro, salve o arquivo da imagem na pasta `static/images/` (ou em uma subpasta específica lá dentro). Depois, adicione o código abaixo no seu HTML para que o Flask encontre a imagem corretamente:
```html
<img src="{{ url_for('static', filename='images/nome-da-sua-imagem.jpg') }}" alt="Descrição da imagem" class="img-fluid">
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
