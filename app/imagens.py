"""Gera versões leves (WebP) das imagens de static/images dentro de static/web.

Roda sozinho no `python build.py`. Quem mantém o site continua salvando a foto original
em static/images e usando o mesmo caminho nos templates e nos JSON; a versão leve sai daqui.
Sem o Pillow instalado, o site usa as imagens originais.
"""
import json
from pathlib import Path

STATIC = Path(__file__).resolve().parent.parent / "static"
ORIGEM, DESTINO = STATIC / "images", STATIC / "web"
MANIFESTO = DESTINO / "manifesto.json"
LARGURAS = (480, 960, 1800)
_cache = {"mtime": None, "dados": {}}


def manifesto() -> dict:
    if not MANIFESTO.exists():
        return {}
    m = MANIFESTO.stat().st_mtime
    if _cache["mtime"] != m:
        _cache.update(mtime=m, dados=json.loads(MANIFESTO.read_text(encoding="utf-8")))
    return _cache["dados"]


def versoes(caminho: str) -> dict | None:
    """caminho: 'images/...' como nos templates. Devolve {w, h, v: [[arquivo, largura], ...]}."""
    return manifesto().get(caminho)


def gerar(verboso=True) -> None:
    try:
        from PIL import Image, ImageOps
    except ImportError:
        print("Pillow não instalado: o site vai usar as imagens originais.")
        return
    Image.MAX_IMAGE_PIXELS = None
    antigo, novo, feitos = manifesto(), {}, 0
    for f in sorted(ORIGEM.rglob("*")):
        if f.suffix.lower() not in (".jpg", ".jpeg", ".png", ".webp"):
            continue
        chave = f.relative_to(STATIC).as_posix()
        marca = f"{f.stat().st_size}"
        velho = antigo.get(chave)
        if velho and velho.get("m") == marca and all((STATIC / v[0]).exists() for v in velho["v"]):
            novo[chave] = velho
            continue
        with Image.open(f) as im:
            if im.format == "JPEG":
                im.draft("RGB", (LARGURAS[-1], LARGURAS[-1]))
            real = im.size
            im = ImageOps.exif_transpose(im)
            transp = im.mode in ("RGBA", "LA", "P") and "A" in im.convert("RGBA").getbands()
            im = im.convert("RGBA" if transp else "RGB")
            if transp and im.getchannel("A").getextrema()[0] == 255:
                im = im.convert("RGB")
            saidas = []
            for lar in LARGURAS:
                w = min(lar, im.width)
                if saidas and w <= saidas[-1][1] * 1.15:
                    break
                r = im if w == im.width else im.resize((w, max(1, round(im.height * w / im.width))), Image.LANCZOS)
                alvo = DESTINO / f.relative_to(ORIGEM).with_suffix("")
                alvo = alvo.with_name(f"{alvo.name.replace(' ', '-')}-{f.suffix[1:].lower()}-{w}.webp")
                alvo.parent.mkdir(parents=True, exist_ok=True)
                r.save(alvo, "WEBP", quality=80, method=4)
                saidas.append([alvo.relative_to(STATIC).as_posix(), w])
            novo[chave] = {"m": marca, "w": im.width, "h": im.height, "v": saidas}
            feitos += 1
    DESTINO.mkdir(exist_ok=True)
    MANIFESTO.write_text(json.dumps(novo, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    if verboso:
        print(f"Imagens: {feitos} otimizadas, {len(novo) - feitos} já prontas.")


if __name__ == "__main__":
    gerar()
