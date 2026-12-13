"""Generates the ShelfWise book covers as SVG files.

Original artwork (no copyright issues): each cover has a genre colour
palette, a motif drawn from simple shapes, and the title/author typeset.

Run from the 01-shelfwise-app folder:
    python tools/generate_covers.py
Output: frontend/images/covers/<slug>.svg, the fallback art used when the real\n<slug>.jpg cover photo is missing.
"""
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "frontend" / "images" / "covers"

# ---------- Motifs: drawn around (0, 0), roughly 200 x 200 ----------
# `a` = accent colour, `i` = ink (light) colour, `d` = dark colour


def rings(a, i, d):
    leaves = "".join(
        f'<ellipse cx="{x}" cy="{y}" rx="7" ry="16" fill="{a}" opacity=".55" transform="rotate({r} {x} {y})"/>'
        for x, y, r in [(-95, 40, -40), (-80, 62, -70), (-102, 12, -15), (95, 40, 40), (80, 62, 70), (102, 12, 15)])
    return (f'{leaves}<circle cx="-28" cy="0" r="52" fill="none" stroke="{a}" stroke-width="7"/>'
            f'<circle cx="28" cy="0" r="52" fill="none" stroke="{i}" stroke-width="7"/>'
            f'<circle cx="0" cy="-58" r="8" fill="{i}"/>')


def heart(a, i, d):
    return (f'<circle r="92" fill="none" stroke="{i}" stroke-width="1.5" stroke-dasharray="2 7"/>'
            f'<path d="M0,55 C-95,0 -70,-90 0,-45 C70,-90 95,0 0,55 Z" fill="{a}"/>'
            f'<path d="M-30,-40 C-45,-35 -52,-15 -45,0" fill="none" stroke="{i}" stroke-width="5" stroke-linecap="round" opacity=".7"/>'
            + "".join(f'<circle cx="{x}" cy="{y}" r="3.5" fill="{i}"/>' for x, y in [(-78, -70), (82, -62), (70, 70), (-70, 72)]))


def lightning(a, i, d):
    return (f'<circle r="95" fill="{a}" opacity=".12"/><circle r="70" fill="{a}" opacity=".12"/>'
            f'<ellipse cx="-30" cy="-78" rx="55" ry="22" fill="{d}" opacity=".7"/>'
            f'<ellipse cx="30" cy="-84" rx="50" ry="24" fill="{d}" opacity=".85"/>'
            f'<polygon points="-10,-70 38,-70 10,-12 42,-12 -28,100 -6,18 -38,18" fill="{a}" stroke="{i}" stroke-width="3" stroke-linejoin="round"/>')


def magnifier(a, i, d):
    return (f'<line x1="28" y1="28" x2="88" y2="88" stroke="{d}" stroke-width="22" stroke-linecap="round"/>'
            f'<line x1="28" y1="28" x2="88" y2="88" stroke="{a}" stroke-width="14" stroke-linecap="round"/>'
            f'<circle cx="-18" cy="-18" r="62" fill="{a}" opacity=".18"/>'
            f'<circle cx="-18" cy="-18" r="62" fill="none" stroke="{i}" stroke-width="11"/>'
            f'<path d="M-52,-32 A40,40 0 0 1 -26,-58" fill="none" stroke="{i}" stroke-width="5" stroke-linecap="round" opacity=".7"/>'
            # a trail of footprints through the lens
            + "".join(f'<ellipse cx="{x}" cy="{y}" rx="5" ry="8" fill="{a}" transform="rotate(30 {x} {y})"/>'
                      for x, y in [(-50, 10), (-34, -4), (-20, -24), (-4, -38)]))


def moor(a, i, d):
    return (f'<circle cx="0" cy="-25" r="72" fill="{i}" opacity=".92"/>'
            f'<circle cx="22" cy="-40" r="10" fill="{d}" opacity=".08"/><circle cx="-20" cy="-5" r="14" fill="{d}" opacity=".07"/>'
            f'<path d="M-163,100 L-163,45 C-80,10 -40,35 0,22 C40,8 80,25 163,0 L163,100 Z" fill="{d}"/>'
            f'<path d="M-163,100 L-163,72 C-70,45 -20,62 30,50 C70,40 100,52 163,40 L163,100 Z" fill="#000" opacity=".45"/>'
            f'<ellipse cx="-12" cy="66" rx="6" ry="3.5" fill="{a}"/><ellipse cx="8" cy="66" rx="6" ry="3.5" fill="{a}"/>')


def clock(a, i, d):
    ticks = "".join(
        f'<line x1="0" y1="-70" x2="0" y2="{-58 if k % 3 == 0 else -64}" stroke="{i}" stroke-width="{5 if k % 3 == 0 else 2.5}" transform="rotate({k * 30})"/>'
        for k in range(12))
    return (f'<circle r="95" fill="none" stroke="{a}" stroke-width="2" stroke-dasharray="4 6"/>'
            f'<circle r="80" fill="{d}" opacity=".55"/><circle r="80" fill="none" stroke="{a}" stroke-width="7"/>{ticks}'
            f'<line x1="0" y1="0" x2="0" y2="-48" stroke="{a}" stroke-width="7" stroke-linecap="round" transform="rotate(-50)"/>'
            f'<line x1="0" y1="0" x2="0" y2="-62" stroke="{i}" stroke-width="4" stroke-linecap="round" transform="rotate(75)"/>'
            f'<circle r="8" fill="{a}"/>')


def tripod(a, i, d):
    return (f'<circle cx="35" cy="-45" r="58" fill="{a}"/>'
            f'<circle cx="15" cy="-60" r="10" fill="{d}" opacity=".25"/><circle cx="55" cy="-25" r="14" fill="{d}" opacity=".2"/>'
            f'<line x1="-25" y1="5" x2="-85" y2="100" stroke="{d}" stroke-width="7"/>'
            f'<line x1="-25" y1="5" x2="-25" y2="105" stroke="{d}" stroke-width="7"/>'
            f'<line x1="-25" y1="5" x2="35" y2="100" stroke="{d}" stroke-width="7"/>'
            f'<path d="M-65,8 C-65,-30 15,-30 15,8 Z" fill="{d}" stroke="{i}" stroke-width="2"/>'
            f'<circle cx="-25" cy="-6" r="7" fill="{a}"/>'
            f'<line x1="-19" y1="-4" x2="70" y2="40" stroke="{a}" stroke-width="3" opacity=".8"/>')


def whale(a, i, d):
    waves = "".join(
        f'<path d="M-120,{y} q20,-12 40,0 t40,0 t40,0 t40,0 t40,0 t40,0" fill="none" stroke="{i}" stroke-width="{w}" opacity="{o}"/>'
        for y, w, o in [(55, 4, .9), (75, 3, .6), (95, 2, .4)])
    return (f'<path d="M0,55 C-4,20 -10,-5 -78,-48 C-40,-45 -14,-36 0,-14 C14,-36 40,-45 78,-48 C10,-5 4,20 0,55 Z" fill="{i}"/>'
            f'<path d="M0,55 C-4,20 -8,0 -50,-30" fill="none" stroke="{d}" stroke-width="2" opacity=".35"/>'
            + waves
            + "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{a}"/>' for x, y, r in [(-60, -80, 4), (-48, -95, 3), (-70, -100, 2.5)]))


def cards(a, i, d):
    def card(rot, symbol_color, symbol):
        return (f'<g transform="rotate({rot}) translate(0,10)">'
                f'<rect x="-45" y="-65" width="90" height="130" rx="9" fill="{i}" stroke="{d}" stroke-width="2"/>'
                f'<text x="0" y="22" font-family="Georgia, serif" font-size="58" fill="{symbol_color}" text-anchor="middle">{symbol}</text></g>')
    return (card(-22, d, "♠") + card(0, a, "♦") + card(22, a, "♥")
            + f'<circle cx="0" cy="-105" r="14" fill="none" stroke="{i}" stroke-width="3"/>'
              f'<line x1="0" y1="-91" x2="0" y2="-80" stroke="{i}" stroke-width="3"/>')


def mirror(a, i, d):
    squares = "".join(
        f'<rect x="{-60 + c * 20}" y="{-90 + r * 20}" width="20" height="20" fill="{i if (r + c) % 2 else d}" opacity=".55"/>'
        for r in range(9) for c in range(6))
    return (f'<defs><clipPath id="glass"><ellipse rx="52" ry="80"/></clipPath></defs>'
            f'<g clip-path="url(#glass)">{squares}</g>'
            f'<ellipse rx="52" ry="80" fill="none" stroke="{a}" stroke-width="12"/>'
            f'<ellipse rx="62" ry="90" fill="none" stroke="{a}" stroke-width="2" opacity=".6"/>'
            f'<path d="M-30,-50 C-38,-30 -38,-5 -32,15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/>'
            f'<line x1="0" y1="90" x2="0" y2="110" stroke="{a}" stroke-width="8"/><rect x="-30" y="108" width="60" height="8" rx="4" fill="{a}"/>')


def porthole(a, i, d):
    rivets = "".join(f'<circle cx="0" cy="-82" r="4.5" fill="{i}" transform="rotate({k * 45})"/>' for k in range(8))
    bubbles = "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="{i}" stroke-width="2" opacity=".8"/>'
                      for x, y, r in [(-20, 30, 9), (5, 0, 6), (-8, -25, 4), (20, -45, 7), (30, 20, 3), (-35, -5, 3)])
    return (f'<circle r="72" fill="{d}"/>'
            f'<path d="M-72,20 C-30,0 30,40 72,15 L72,80 L-72,80 Z" fill="{a}" opacity=".25"/>'
            f'<path d="M-50,45 q10,-8 20,0 q10,8 20,0" fill="none" stroke="{a}" stroke-width="3"/>{bubbles}'
            f'<circle r="76" fill="none" stroke="{a}" stroke-width="20"/>{rivets}')


def globe(a, i, d):
    return (f'<circle r="80" fill="{d}" opacity=".5"/>'
            f'<ellipse rx="30" ry="80" fill="none" stroke="{i}" stroke-width="2.5"/>'
            f'<ellipse rx="58" ry="80" fill="none" stroke="{i}" stroke-width="2.5"/>'
            f'<line x1="0" y1="-80" x2="0" y2="80" stroke="{i}" stroke-width="2.5"/>'
            f'<line x1="-80" y1="0" x2="80" y2="0" stroke="{i}" stroke-width="2.5"/>'
            f'<line x1="-69" y1="-40" x2="69" y2="-40" stroke="{i}" stroke-width="2"/>'
            f'<line x1="-69" y1="40" x2="69" y2="40" stroke="{i}" stroke-width="2"/>'
            f'<circle r="80" fill="none" stroke="{a}" stroke-width="6"/>'
            f'<path d="M-105,40 C-110,-80 80,-130 108,-20" fill="none" stroke="{a}" stroke-width="3" stroke-dasharray="7 7"/>'
            f'<polygon points="108,-20 96,-36 116,-34" fill="{a}"/>'
            f'<circle cx="-105" cy="40" r="6" fill="{a}"/>')


def bat(a, i, d):
    castle = ("M-163,100 L-163,62 L-104,62 L-104,50 L-94,50 L-94,62 L-66,62 L-66,30 L-58,18 L-50,30 L-50,62 "
              "L-22,62 L-22,6 L-10,-10 L2,6 L2,62 L28,62 L28,36 L37,24 L46,36 L46,62 L76,62 L76,52 "
              "L86,52 L86,62 L163,62 L163,100 Z")
    windows = "".join(f'<rect x="{x}" y="{y}" width="5" height="9" rx="2.5" fill="{a}"/>'
                      for x, y in [(-12, 22), (-60, 40), (34, 44), (-12, 42)])
    return (f'<circle cx="0" cy="-20" r="82" fill="{i}"/>'
            f'<circle cx="-32" cy="-48" r="12" fill="{d}" opacity=".06"/><circle cx="34" cy="8" r="18" fill="{d}" opacity=".06"/>'
            f'<path d="{castle}" fill="{d}"/>{windows}'
            f'<g transform="translate(18 -52) scale(1.35)" fill="{d}">'
            '<path d="M0,-8 C-8,-16 -20,-10 -30,-20 C-38,-8 -52,-10 -62,-4 C-50,0 -46,10 -40,16 '
            'C-32,8 -22,10 -14,16 C-10,6 -4,4 0,8 C4,4 10,6 14,16 C22,10 32,8 40,16 '
            'C46,10 50,0 62,-4 C52,-10 38,-8 30,-20 C20,-10 8,-16 0,-8 Z"/>'
            '<path d="M-5,-9 L-6,-16 L-2,-10 Z M5,-9 L6,-16 L2,-10 Z"/></g>'
            f'<g transform="translate(-62 -88) scale(.45)" fill="{d}" opacity=".85">'
            '<path d="M0,-8 C-8,-16 -20,-10 -30,-20 C-38,-8 -52,-10 -62,-4 C-50,0 -46,10 -40,16 '
            'C-32,8 -22,10 -14,16 C-10,6 -4,4 0,8 C4,4 10,6 14,16 C22,10 32,8 40,16 '
            'C46,10 50,0 62,-4 C52,-10 38,-8 30,-20 C20,-10 8,-16 0,-8 Z"/></g>')


# ---------- Books (must match database/03-seed-catalog.sql) ----------
# slug, title lines, title font size, author, (bg top, bg bottom, accent, ink, dark), motif
BOOKS = [
    ("pride-and-prejudice", ["Pride", "and Prejudice"], 38, "Jane Austen", ("#8a3445", "#4a1622", "#e8c27a", "#fbf1e4", "#2a0c13"), rings),
    ("emma", ["Emma"], 56, "Jane Austen", ("#b4566a", "#5e2333", "#f6d7a7", "#fff4ea", "#3a1320"), heart),
    ("frankenstein", ["Frankenstein"], 40, "Mary Shelley", ("#1c2b45", "#0a1020", "#f2c94c", "#eef3ff", "#05070d"), lightning),
    ("a-study-in-scarlet", ["A Study", "in Scarlet"], 40, "Arthur Conan Doyle", ("#7d1f22", "#3b0c0e", "#e9b44c", "#fbeee0", "#1d0506"), magnifier),
    ("the-hound-of-the-baskervilles", ["The Hound of the", "Baskervilles"], 32, "Arthur Conan Doyle", ("#2e3d33", "#101813", "#e9b44c", "#f3ead2", "#0a100c"), moor),
    ("the-time-machine", ["The Time", "Machine"], 42, "H. G. Wells", ("#203a4c", "#0c1923", "#5ec8e5", "#e9f6fb", "#06121a"), clock),
    ("the-war-of-the-worlds", ["The War of", "the Worlds"], 40, "H. G. Wells", ("#3a1f2b", "#120a10", "#e0603a", "#f7e3d6", "#0b0609"), tripod),
    ("moby-dick", ["Moby-Dick"], 46, "Herman Melville", ("#1f4e5f", "#0c2630", "#e7c58f", "#eaf4f2", "#06161c"), whale),
    ("alices-adventures-in-wonderland", ["Alice's Adventures", "in Wonderland"], 30, "Lewis Carroll", ("#4b2c6b", "#21122f", "#e7426a", "#fdf3f7", "#1a0d26"), cards),
    ("through-the-looking-glass", ["Through the", "Looking-Glass"], 36, "Lewis Carroll", ("#2f3f73", "#141b38", "#f2b5d4", "#f4f1ff", "#0d1228"), mirror),
    ("twenty-thousand-leagues-under-the-seas", ["Twenty Thousand", "Leagues Under", "the Seas"], 30, "Jules Verne", ("#0f4c5c", "#05232b", "#d9a441", "#e5f6f8", "#021317"), porthole),
    ("around-the-world-in-eighty-days", ["Around the World", "in Eighty Days"], 31, "Jules Verne", ("#8a5a2b", "#3e2510", "#f4d58d", "#fff8ea", "#24150a"), globe),
    ("dracula", ["Dracula"], 52, "Bram Stoker", ("#3a0d12", "#120406", "#e0453a", "#f1e6c8", "#0a0203"), bat),
]


def quill(a, i, d):
    return (f'<g><path d="M-60,70 C-20,20 30,-40 70,-90 C40,-30 10,20 -50,78 Z" fill="{i}" opacity=".92"/>'
            f'<path d="M-60,70 L40,-60" stroke="{d}" stroke-width="2"/>'
            f'<rect x="-80" y="72" width="70" height="8" rx="2" fill="{a}"/>'
            f'<circle cx="-30" cy="60" r="5" fill="{a}"/></g>')


# ---------- More books, styled automatically by genre ----------
# (palette, motifs to rotate through) per genre
GENRE_STYLE = {
    "Romance":         (("#8a3445", "#4a1622", "#e8c27a", "#fbf1e4", "#2a0c13"), [heart, rings]),
    "Mystery":         (("#7d1f22", "#3b0c0e", "#e9b44c", "#fbeee0", "#1d0506"), [magnifier, moor]),
    "Science Fiction": (("#203a4c", "#0c1923", "#5ec8e5", "#e9f6fb", "#06121a"), [clock, tripod, lightning]),
    "Adventure":       (("#0f4c5c", "#05232b", "#d9a441", "#e5f6f8", "#021317"), [globe, whale, porthole]),
    "Fantasy":         (("#4b2c6b", "#21122f", "#e7426a", "#fdf3f7", "#1a0d26"), [cards, mirror]),
    "Horror":          (("#3a0d12", "#120406", "#e0453a", "#f1e6c8", "#0a0203"), [bat, moor]),
    "Classics":        (("#2e4a3a", "#122019", "#e2c47a", "#f4efe0", "#0a120d"), [quill]),
}

# slug, title, author, genre (must match database/03-seed-catalog.sql)
MORE_BOOKS = [
    ("sense-and-sensibility", "Sense and Sensibility", "Jane Austen", "Romance"),
    ("persuasion", "Persuasion", "Jane Austen", "Romance"),
    ("northanger-abbey", "Northanger Abbey", "Jane Austen", "Romance"),
    ("the-sign-of-the-four", "The Sign of the Four", "Arthur Conan Doyle", "Mystery"),
    ("the-adventures-of-sherlock-holmes", "The Adventures of Sherlock Holmes", "Arthur Conan Doyle", "Mystery"),
    ("the-lost-world", "The Lost World", "Arthur Conan Doyle", "Adventure"),
    ("the-invisible-man", "The Invisible Man", "H. G. Wells", "Science Fiction"),
    ("the-island-of-doctor-moreau", "The Island of Doctor Moreau", "H. G. Wells", "Science Fiction"),
    ("journey-to-the-center-of-the-earth", "Journey to the Center of the Earth", "Jules Verne", "Adventure"),
    ("great-expectations", "Great Expectations", "Charles Dickens", "Classics"),
    ("a-tale-of-two-cities", "A Tale of Two Cities", "Charles Dickens", "Classics"),
    ("oliver-twist", "Oliver Twist", "Charles Dickens", "Classics"),
    ("a-christmas-carol", "A Christmas Carol", "Charles Dickens", "Classics"),
    ("jane-eyre", "Jane Eyre", "Charlotte Brontë", "Romance"),
    ("wuthering-heights", "Wuthering Heights", "Emily Brontë", "Romance"),
    ("treasure-island", "Treasure Island", "Robert Louis Stevenson", "Adventure"),
    ("strange-case-of-dr-jekyll-and-mr-hyde", "Strange Case of Dr Jekyll and Mr Hyde", "Robert Louis Stevenson", "Horror"),
    ("kidnapped", "Kidnapped", "Robert Louis Stevenson", "Adventure"),
    ("the-adventures-of-tom-sawyer", "The Adventures of Tom Sawyer", "Mark Twain", "Adventure"),
    ("adventures-of-huckleberry-finn", "Adventures of Huckleberry Finn", "Mark Twain", "Adventure"),
    ("the-picture-of-dorian-gray", "The Picture of Dorian Gray", "Oscar Wilde", "Horror"),
    ("the-moonstone", "The Moonstone", "Wilkie Collins", "Mystery"),
    ("the-woman-in-white", "The Woman in White", "Wilkie Collins", "Mystery"),
    ("the-count-of-monte-cristo", "The Count of Monte Cristo", "Alexandre Dumas", "Adventure"),
    ("the-three-musketeers", "The Three Musketeers", "Alexandre Dumas", "Adventure"),
    ("the-wonderful-wizard-of-oz", "The Wonderful Wizard of Oz", "L. Frank Baum", "Fantasy"),
    ("peter-pan", "Peter Pan", "J. M. Barrie", "Fantasy"),
    ("the-wind-in-the-willows", "The Wind in the Willows", "Kenneth Grahame", "Fantasy"),
    ("gullivers-travels", "Gulliver's Travels", "Jonathan Swift", "Fantasy"),
    ("robinson-crusoe", "Robinson Crusoe", "Daniel Defoe", "Adventure"),
    ("little-women", "Little Women", "Louisa May Alcott", "Classics"),
    ("anna-karenina", "Anna Karenina", "Leo Tolstoy", "Classics"),
    ("crime-and-punishment", "Crime and Punishment", "Fyodor Dostoevsky", "Classics"),
    ("les-miserables", "Les Misérables", "Victor Hugo", "Classics"),
    ("carmilla", "Carmilla", "Sheridan Le Fanu", "Horror"),
    ("a-princess-of-mars", "A Princess of Mars", "Edgar Rice Burroughs", "Science Fiction"),
    ("the-innocence-of-father-brown", "The Innocence of Father Brown", "G. K. Chesterton", "Mystery"),
]


def wrap(title, width=16):
    """Split a title into lines of at most `width` characters."""
    lines, line = [], ""
    for word in title.split():
        if line and len(line) + 1 + len(word) > width:
            lines.append(line); line = word
        else:
            line = f"{line} {word}".strip()
    lines.append(line)
    return lines


def styled(index, slug, title, author, genre):
    colors, motifs = GENRE_STYLE[genre]
    lines = wrap(title)
    size = min(52, int(300 / max(len(l) for l in lines) * 1.6), 44 if len(lines) > 1 else 52)
    if len(lines) >= 3:
        size = min(size, 30)
    return slug, lines, size, author, colors, motifs[index % len(motifs)]


def svg(title_lines, size, author, colors, motif):
    top, bottom, accent, ink, dark = colors
    line_h = size * 1.15
    title_y0 = 112 - (len(title_lines) - 1) * line_h / 2 + size / 3
    title = "".join(
        f'<text x="200" y="{title_y0 + n * line_h:.0f}" font-family="Georgia, \'Times New Roman\', serif" '
        f'font-size="{size}" font-weight="bold" fill="{ink}" text-anchor="middle" letter-spacing="0.5">{line}</text>'
        for n, line in enumerate(title_lines))
    ornament_y = title_y0 + (len(title_lines) - 1) * line_h + 26
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="400" height="600" role="img">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="{top}"/><stop offset="1" stop-color="{bottom}"/></linearGradient>
  <radialGradient id="glow" cx="0.5" cy="0.58" r="0.45"><stop offset="0" stop-color="{accent}" stop-opacity=".22"/><stop offset="1" stop-color="{accent}" stop-opacity="0"/></radialGradient>
  <pattern id="grain" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="#fff"/></pattern>
</defs>
<rect width="400" height="600" fill="url(#bg)"/>
<rect width="400" height="600" fill="url(#grain)" opacity=".05"/>
<rect width="400" height="600" fill="url(#glow)"/>
<rect x="0" y="0" width="16" height="600" fill="#000" opacity=".22"/>
<rect x="16" y="0" width="2" height="600" fill="#fff" opacity=".12"/>
<rect x="32" y="26" width="344" height="548" fill="none" stroke="{accent}" stroke-width="2" opacity=".7"/>
<rect x="40" y="34" width="328" height="532" fill="none" stroke="{accent}" stroke-width=".8" opacity=".5"/>
{title}
<g transform="translate(204 {ornament_y:.0f})" fill="{accent}"><rect x="-50" y="-0.75" width="38" height="1.5"/><rect x="12" y="-0.75" width="38" height="1.5"/><rect x="-5" y="-5" width="10" height="10" transform="rotate(45)"/></g>
<g transform="translate(204 352)">{motif(accent, ink, dark)}</g>
<text x="204" y="520" font-family="Georgia, 'Times New Roman', serif" font-size="17" fill="{accent}" text-anchor="middle" letter-spacing="3">{author.upper()}</text>
<text x="204" y="550" font-family="Georgia, 'Times New Roman', serif" font-size="9.5" fill="{ink}" text-anchor="middle" letter-spacing="4" opacity=".55">SHELFWISE CLASSICS</text>
</svg>
'''


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    books = BOOKS + [styled(n, *b) for n, b in enumerate(MORE_BOOKS)]
    for slug, lines, size, author, colors, motif in books:
        (OUT / f"{slug}.svg").write_text(svg(lines, size, author, colors, motif), encoding="utf-8")
    print(f"Wrote {len(books)} covers to {OUT}")


if __name__ == "__main__":
    main()
