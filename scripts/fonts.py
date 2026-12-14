"""Prépare les polices utilisées par les SVG du profil.

À lancer une seule fois, ou après avoir élargi le jeu de caractères :

    pip install fonttools
    python -I scripts/fonts.py

Télécharge les polices variables de theofabiano.com depuis google/fonts
(licence SIL OFL 1.1), les fige aux graisses utilisées sur le site puis les
réduit au jeu de caractères du profil. Sortie : scripts/fonts/*.ttf, lus par
build.mjs (opentype.js) pour convertir le texte en contours.

Pourquoi des contours plutôt qu'une police embarquée : GitHub sert les SVG du
dépôt avec `Content-Security-Policy: default-src 'none'`, ce qui peut bloquer
une police en data: URI. Les contours s'affichent partout, à l'identique.
"""

import pathlib
import tempfile
import urllib.request

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

BASE = "https://raw.githubusercontent.com/google/fonts/main/ofl/"
SOURCES = {
    "newsreader": "newsreader/Newsreader%5Bopsz,wght%5D.ttf",
    "newsreader-italic": "newsreader/Newsreader-Italic%5Bopsz,wght%5D.ttf",
    "hanken": "hankengrotesk/HankenGrotesk%5Bwght%5D.ttf",
    "jetbrains": "jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf",
}
# (fichier de sortie, source, graisse) — mêmes graisses que le site.
OUTPUTS = [
    ("newsreader-500", "newsreader", 500),
    ("newsreader-500-italic", "newsreader-italic", 500),
    ("hanken-400", "hanken", 400),
    ("hanken-600", "hanken", 600),
    ("jetbrains-400", "jetbrains", 400),
    ("jetbrains-600", "jetbrains", 600),
]

# ASCII, Latin-1 (accents français), Œ/œ, ponctuation typographique, flèches,
# puces, filets et blocs (terminal neofetch).
CHARSET = (
    "".join(chr(c) for c in range(0x20, 0x7F))
    + "".join(chr(c) for c in range(0xA0, 0x100))
    + "ŒœŸ"
    + "  –—‘’‚“”„•…‹›€"
    + "←↑→↓↗↘"
    + "●○■□▪▸▶★☆✓✦"
    + "─│┌┐└┘├┤┬┴┼━"
    + "░▒▓█▀▄▌▐"
)

OUT_DIR = pathlib.Path(__file__).resolve().parent / "fonts"


def main() -> None:
    OUT_DIR.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        downloaded = {}
        for key, path in SOURCES.items():
            dest = pathlib.Path(tmp) / f"{key}.ttf"
            print(f"Téléchargement {key}…")
            urllib.request.urlretrieve(BASE + path, dest)
            downloaded[key] = dest

        for name, source, weight in OUTPUTS:
            font = TTFont(downloaded[source])
            axes = [a.axisTag for a in font["fvar"].axes]
            # wght figé ; les autres axes (opsz) restent à leur valeur par
            # défaut, comme le sert Google Fonts au site (next/font).
            static = instancer.instantiateVariableFont(
                font, {"wght": weight}, static=True
            )
            options = subset.Options()
            options.layout_features = ["kern", "liga", "clig", "calt", "ccmp", "locl", "mark", "mkmk"]
            options.hinting = False
            options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]  # copyright et licence conservés
            subsetter = subset.Subsetter(options)
            subsetter.populate(text=CHARSET)
            subsetter.subset(static)
            out = OUT_DIR / f"{name}.ttf"
            static.save(out)
            print(f"  {out.name:28} {out.stat().st_size // 1024:>4} Ko  (axes source : {', '.join(axes)})")


if __name__ == "__main__":
    main()
