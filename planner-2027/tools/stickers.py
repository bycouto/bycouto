"""Desenha os stickers do planner e grava stickers-arte.js.  Uso: python3 tools/stickers.py PASTA_DAS_FONTES SAIDA
As letras viram contorno (fontes livres OFL do pacote @fontsource), então não dependem das fontes do aparelho."""
import sys, json, math
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
R, OUT = sys.argv[1], sys.argv[2]
F = dict(retro='caprasimo/files/caprasimo-latin-400-normal', cursiva='shrikhand/files/shrikhand-latin-400-normal', serif='dm-serif-display/files/dm-serif-display-latin-400-normal', serifi='dm-serif-display/files/dm-serif-display-latin-400-italic',
         mao='architects-daughter/files/architects-daughter-latin-400-normal', caneta='architects-daughter/files/architects-daughter-latin-400-normal', script='yellowtail/files/yellowtail-latin-400-normal', sans='jost/files/jost-latin-500-normal', sansb='jost/files/jost-latin-700-normal')
FN = {k: TTFont(f'{R}/@fontsource/{v}.woff2') for k, v in F.items()}
def width(f, t, s, sp=0):
    q = FN[f]; c = q.getBestCmap(); h = q['hmtx']; return sum(h[c[ord(x)]][0] for x in t) * s / q['head'].unitsPerEm + sp * (len(t) - 1)
MW = 999   # largura máxima das letras de mão no desenho atual
def T(f, t, x, y, s, sp=0, rot=0, arc=0, anchor=.5):
    """contorno do texto; arc = raio do círculo (positivo: texto por cima; negativo: por baixo) com centro em x,y"""
    if f in ('mao', 'caneta'): sp = 0; s = min(s * .84, s * .84 * MW / width(f, t, s * .84))
    q = FN[f]; c = q.getBestCmap(); h = q['hmtx']; g = q.getGlyphSet(); k = s / q['head'].unitsPerEm; pen = SVGPathPen(g, ntos=lambda v: ('%.1f' % v).rstrip('0').rstrip('.')); w = width(f, t, s, sp); u = -w * anchor; a0 = math.radians(rot)
    for ch in t:
        n = c[ord(ch)]; adv = h[n][0] * k
        if arc:
            m = (u + adv / 2) / abs(arc)
            if arc > 0: px, py, r = x + arc * math.sin(m), y - arc * math.cos(m), m
            else: px, py, r = x + abs(arc) * math.sin(m), y + abs(arc) * math.cos(m), -m
            cs, sn = math.cos(r), math.sin(r); g[n].draw(TransformPen(pen, (k * cs, k * sn, k * sn, -k * cs, px - adv / 2 * cs, py - adv / 2 * sn)))
        else:
            cs, sn = math.cos(a0), math.sin(a0); g[n].draw(TransformPen(pen, (k * cs, k * sn, k * sn, -k * cs, x + u * cs, y + u * sn)))
        u += adv + sp
    return pen.getCommands()
def P(d, fill='none', st=None, w=0, ex=''): return f'<path d="{d}" fill="{fill}"' + (f' stroke="{st}" stroke-width="{w}"' if st else '') + f' {ex}/>'
def G(i, a, b, v=1, mid=None): return f'<linearGradient id="{i}" x1="0" y1="0" x2="{0 if v else 1}" y2="{1 if v else 0}"><stop stop-color="{a}"/>' + (f'<stop offset=".5" stop-color="{mid}"/>' if mid else '') + f'<stop offset="1" stop-color="{b}"/></linearGradient>'
def RG(i, a, b, cx=.35, cy=.3): return f'<radialGradient id="{i}" cx="{cx}" cy="{cy}" r=".8"><stop stop-color="{a}"/><stop offset="1" stop-color="{b}"/></radialGradient>'
def rect(x, y, w, h, r=0, fill='none', st=None, sw=0, ex=''): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"' + (f' stroke="{st}" stroke-width="{sw}"' if st else '') + f' {ex}/>'
def circ(x, y, r, fill='none', st=None, sw=0): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}"' + (f' stroke="{st}" stroke-width="{sw}"' if st else '') + '/>'
def ell(x, y, a, b, fill='none', st=None, sw=0, ex=''): return f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{fill}"' + (f' stroke="{st}" stroke-width="{sw}"' if st else '') + f' {ex}/>'
def heart(x, y, s): return f'M{x} {y+30*s:.1f}C{x-50*s:.1f} {y} {x-32*s:.1f} {y-34*s:.1f} {x} {y-13*s:.1f}C{x+32*s:.1f} {y-34*s:.1f} {x+50*s:.1f} {y} {x} {y+30*s:.1f}z'
def spark(x, y, r): return f'M{x} {y-r}Q{x+r*.15:.1f} {y-r*.15:.1f} {x+r} {y}Q{x+r*.15:.1f} {y+r*.15:.1f} {x} {y+r}Q{x-r*.15:.1f} {y+r*.15:.1f} {x-r} {y}Q{x-r*.15:.1f} {y-r*.15:.1f} {x} {y-r}z'
ROSA, BLUSH, VINHO, CEREJA, TERRA, CREME, MATCHA, CAFE, OURO, TINTA, PINK = '#f9ccd7', '#f0a3b4', '#9c1c31', '#c8263f', '#b5634c', '#fbf5ea', '#7d9f3f', '#5a2f1f', '#d3a14a', '#2f2523', '#d9427a'
A = []
def add(n, body, defs='', edge=9, cut=None):
    """edge = borda branca de adesivo (0 = sem); cut = silhueta usada na borda, quando não é o desenho todo"""
    A.append([n, defs, (cut if cut is not None else body) if edge else '', body, edge])
def letters(n, lines, col, edge=13, extra='', shadow=None):
    d = ' '.join(T(*l) for l in lines); b = (f'<g transform="translate(2.500 3)">{P(d, shadow)}</g>' if shadow else '') + P(d, col) + extra; add(n, b, edge=edge)

# ---- laços ----
def bow(c1, c2, c3, long=0):
    d = G('a', c1, c2) + G('b', c2, c1); L = 'M100 74C78 46 44 26 22 34 8 40 10 98 24 108 46 116 80 98 100 84z'; t = 60 if long else 0
    tail = f'M94 88C84 120 66 {150+t} 44 {176+t}L66 {172+t} 76 {190+t}C96 {150+t*.6:.0f} 104 120 106 92z'
    m = lambda p: f'<g transform="matrix(-1 0 0 1 200 0)">{p}</g>'
    one = P(tail, 'url(#b)', c3, 2.5) + P(f'M92 104C86 128 76 {146+t*.7:.0f} 64 {164+t}', 'none', c3, 1.6, 'opacity=".55"')
    loop = P(L, 'url(#a)', c3, 2.5) + P('M94 78C74 66 52 58 34 60M94 82C74 84 52 90 36 96M26 44C34 52 36 58 34 66', 'none', c3, 1.6, 'opacity=".55"')
    return one + m(one) + loop + m(loop) + rect(86, 64, 28, 32, 10, 'url(#a)', c3, 2.5) + P('M94 68v24M104 68v24', 'none', c3, 1.4, 'opacity=".5"'), d
b, d = bow('#fbd9e2', '#f0a3b8', '#c56a86'); add('Laço rosa', b, d)
b, d = bow('#d8455a', '#a3182d', '#6e0f1f', 1); add('Laço vermelho', b, d)

# ---- frases ----
letters('Romantize a sua vida', [('serif', 'romantize', 150, 60, 62), ('serif', 'a sua vida', 150, 112, 56)], '#d98196')
letters('Energia de protagonista', [('cursiva', 'energia de', 140, 50, 44, 0, -7), ('cursiva', 'protagonista', 156, 98, 50, 0, -7)], CEREJA, extra=P(spark(18, 92, 13) + spark(296, 34, 14) + spark(36, 20, 8), PINK))
letters('Um dia de cada vez', [('retro', 'um dia', 120, 48, 52), ('retro', 'de cada vez', 120, 96, 44)], PINK, extra=P(heart(232, 30, .32) + heart(12, 24, .24), BLUSH))
letters('Mas antes, matcha', [('sans', 'MAS ANTES,', 78, 30, 28), ('script', 'matcha', 138, 84, 74, 0, -4)], MATCHA)
A[-1][3] = P(T('sans', 'MAS ANTES,', 78, 30, 28), TINTA) + P(T('script', 'matcha', 138, 84, 74, 0, -4), MATCHA)
letters('Mas antes, café', [('sans', 'MAS ANTES,', 78, 30, 28), ('script', 'café', 138, 84, 78, 0, -4)], CAFE)
A[-1][3] = P(T('sans', 'MAS ANTES,', 78, 30, 28), TINTA) + P(T('script', 'café', 138, 84, 78, 0, -4), CAFE)
letters('Se cuida', [('mao', 'se cuida', 110, 50, 62)], VINHO, extra=P(heart(216, 32, .36), VINHO))
letters('Sobrevivendo', [('serifi', 'sobrecarga', 140, 56, 64)], '#8e3a22')
A[-1][0] = 'Sobrecarga'
letters('Vai dar certo', [('retro', 'vai', 60, 50, 52), ('retro', 'dar', 88, 94, 52), ('retro', 'certo', 116, 138, 52)], CEREJA, extra=P(spark(136, 30, 16) + spark(24, 120, 12), PINK), edge=16)

# ---- corações ----
add('Coração respira', P(heart(100, 92, 2.6), CEREJA) + P(T('cursiva', 'respira', 100, 78, 31, 0, -5) + T('cursiva', 'e vai', 102, 108, 33, 0, -5), '#fbd9e2'), cut=P(heart(100, 92, 2.6), CEREJA))
add('Coração chocolate', P(heart(60, 56, 1.5), 'url(#a)') + ell(36, 36, 12, 7, '#fff', ex='opacity=".28" transform="rotate(-35 36 36)"'), RG('a', '#8a4a30', '#4a2113'))
rows = ''.join(P(f'M{x-6} {y-6}h12.500v12.500h-12.500z', ['#fbd9e2', '#f0a3b8', '#e58aa5', '#fff0f4', '#d9738f', '#f7bccb'][(x * 7 + y * 5 + x * y) // 13 % 6], '#fff6f8', 1.2) for x in range(6, 200, 13) for y in range(6, 190, 13))
add('Coração de discoteca', f'<g clip-path="url(#c)">{rows}<path d="{heart(100, 92, 2.6)}" fill="url(#a)"/></g>' + P(heart(100, 92, 2.6), 'none', '#c56a86', 3) + P(spark(48, 44, 16) + spark(150, 100, 11), '#fff'), f'<clipPath id="c"><path d="{heart(100, 92, 2.6)}"/></clipPath>' + '<radialGradient id="a" cx=".3" cy=".25" r=".9"><stop stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#9c1c31" stop-opacity=".4"/></radialGradient>', cut=P(heart(100, 92, 2.6), '#fff'))
lips = 'M8 46C24 22 46 4 62 8c8 2 12 6 18 6s10-4 18-6c16-4 38 14 54 38-20 34-44 50-72 50S28 80 8 46z'
kiss = lambda c, c2: P(lips, c) + P('M20 46c22-6 38-10 48-6 8 3 16 3 24 0 10-4 26 0 48 6-22 6-36 12-60 12S42 52 20 46z', c2) + P('M44 20l4 16M62 14l1 18M98 14l-1 18M116 20l-4 16M46 76l5-16M66 86l2-20M94 86l-2-20M114 76l-5-16', 'none', c2, 2.2, 'opacity=".75"')
add('Beijo', kiss(CEREJA, '#fff'), cut=P(lips, '#fff'))

# ---- bebidas ----
cup = lambda c1, c2, lid, straw, l1, l2, lc: (P('M112 6l16 3-9 48h-15z', straw) + P('M30 66h132l-16 158q-1 10-12 10H58q-11 0-12-10z', 'url(#a)') + P('M22 62q0-20 74-20t74 20v8H22z', lid, '#d9c8a4', 1.5) + ell(96, 56, 66, 9, '#fff', ex='opacity=".35"') + P('M36 82h120', 'none', '#0002', 3) + circ(96, 142, 42, '#fbd9e2') + P(T('sansb', l1, 78, 134, 26), TINTA) + P(heart(108, 125, .42), lc) + P(T('sansb', l2, 96, 161, 16.5), TINTA), G('a', c1, c2, 0, c1))
b, d = cup('#8fb14c', '#64842d', CREME, '#e98d8d', 'eu', 'MATCHA', MATCHA); add('Copo de matcha', b, d)
b, d = cup('#c79a72', '#94653f', CREME, '#9c1c31', 'eu', 'CAFÉ', CEREJA); add('Copo de café', b, d)
add('Xícara', P('M146 62c36-8 44 46-4 52', 'none', '#eadfca', 13) + P('M14 50h140c0 60-22 88-46 88H60C36 138 14 110 14 50z', 'url(#a)') + ell(84, 50, 70, 19, '#f6eedd') + ell(84, 53, 60, 14, '#3d1f12') + ell(70, 50, 26, 5, '#7a4a30', ex='opacity=".6"'), G('a', '#fdf8ec', '#dccdb0', 0))
add('Caneca', P('M158 66c44-6 44 74-6 72', 'none', '#d9738f', 13) + P('M16 40h146v92q0 32-32 32H48q-32 0-32-32z', 'url(#a)', '#b9506f', 2.5) + ell(89, 40, 73, 13, '#4a2618', '#b9506f', 2.5) + P(T('cursiva', 'movida', 88, 102, 34) + T('cursiva', 'a café', 88, 134, 34), VINHO) + ''.join(P(f'M{x} 58c-10-12-20-12-20-3s10 9 20 3c10 6 20 6 20-3s-10-9-20 3zM{x} 58l-6 15M{x} 58l6 15', '#fff', '#b9506f', 1.8) for x in (44, 134)), G('a', '#fbd0db', '#f0a3b8'))
MW = 80
add('Beba água', ell(150, 80, 122, 62, '#fbd3cf') + P('M34 28h72l-9 112q-1 8-9 8H52q-8 0-9-8z', '#eaf6fb', '#4d7688', 3) + P('M38 62q16-8 32 0t32 0l-6 76q-1 7-8 7H52q-7 0-8-7z', '#8fcbd9') + ''.join(f'<rect x="{x}" y="{y}" width="21" height="21" rx="4" fill="#ffffffaa" stroke="#4d7688" stroke-width="2" transform="rotate({r} {x+10} {y+10})"/>' for x, y, r in ((48, 74, 14), (68, 92, -18), (50, 112, 8))) + P('M74 126L96 6l18-6', 'none', CEREJA, 6) + P(T('caneta', 'beba', 178, 66, 50, 0, -4) + T('caneta', 'mais', 184, 98, 50, 0, -4) + T('caneta', 'água', 190, 132, 50, 0, -4), '#3f6f86'))
add('Vela', ell(80, 34, 62, 12, '#fdf3e4', '#d9b48f', 2) + P('M80 36V24', 'none', TINTA, 3) + P('M80 2c10 12 10 24 0 24s-10-12 0-24z', '#f7b64b') + P('M80 12c5 6 5 13 0 13s-5-7 0-13z', '#fff0b8') + P('M18 34v96q0 16 62 16t62-16V34q-4 12-62 12T18 34z', 'url(#a)', '#d9a98f', 2) + rect(38, 66, 84, 58, 4, '#fff9ef', TINTA, 2) + P(T('serif', 'hora da', 80, 90, 18) + T('cursiva', 'calma', 80, 114, 24), TINTA), G('a', '#f9d2bd', '#eeb097', 0))
add('Taça', P('M12 14h136L80 88z', '#eef5ee', '#8aa095', 3) + P('M32 34h96L80 86z', '#cfe0a8', ex='opacity=".85"') + P('M80 88v72M50 164q30-9 60 0', 'none', '#8aa095', 4) + P('M54 56L130 4', 'none', '#a87f45', 3) + circ(74, 43, 10, '#8aa83f') + circ(94, 29, 10, '#8aa83f') + circ(78, 41, 3, CEREJA) + circ(98, 27, 3, CEREJA) + P('M80 116c-14-14-28-12-28-3s14 10 28 3c14 7 28 6 28-3s-14-11-28 3zM80 116l-12 24M80 116l12 24', ROSA, '#c56a86', 2.2), cut=P('M12 14h136L80 88zM80 88v72M50 164q30-9 60 0', '#fff', '#fff', 4) + P('M54 56L130 4', 'none', '#fff', 3) + P('M80 116c-14-14-28-12-28-3s14 10 28 3c14 7 28 6 28-3s-14-11-28 3zM80 116l-12 24M80 116l12 24', '#fff', '#fff', 2))

# ---- papelaria ----
ln = ''.join(P(f'M12 {y}h176', 'none', '#cf5b7c', 1) for y in range(98, 236, 16))
MW = 112
add('Comanda', rect(0, 0, 200, 284, 2, '#fdeadb') + rect(0, 62, 200, 178, 0, '#f9bfd2') + P(T('serif', 'COMANDA', 100, 32, 26, 1), '#b52c50') + rect(12, 40, 176, 20, 0, 'none', '#b52c50', 1.2) + P('M52 40v20M98 40v20M140 40v20', 'none', '#b52c50', 1.2) + P(T('serif', 'data', 32, 53, 9) + T('serif', 'mesa', 75, 53, 9) + T('serif', 'quem', 119, 53, 9) + T('serif', 'nº 27', 164, 53, 9), '#b52c50') + ln + P('M26 66v170M150 66v170', 'none', '#cf5b7c', 1) + P(T('caneta', 'OCUPADA', 100, 108, 42, 1) + T('caneta', 'CRIANDO', 100, 142, 42, 1) + T('caneta', 'A VIDA DOS', 100, 176, 38, 1) + T('caneta', 'MEUS', 100, 206, 38, 1) + T('caneta', 'SONHOS!', 100, 236, 38, 1), TINTA) + rect(12, 250, 176, 20, 0, 'none', '#b52c50', 1.2) + P(T('serif', 'TOTAL: TUDO', 100, 264, 11, 1), '#b52c50'), cut=rect(0, 0, 200, 284, 2, '#fff'))
MW = 156
add('Bilhete pra mim', rect(0, 0, 200, 206, 0, '#fbd6e2') + rect(12, 12, 176, 182, 0, 'none', TINTA, 1.4) + P('M12 30h176M12 170h176M100 170v24', 'none', TINTA, 1.4) + P(T('sansb', 'LEMBRETE PRA MIM', 100, 25, 11, .5) + T('sansb', 'PARA', 17, 180, 7, 0, 0, 0, 0) + T('sansb', 'DE', 105, 180, 7, 0, 0, 0, 0), TINTA) + P(T('mao', 'coisas boas', 100, 78, 34) + T('mao', 'estão a', 100, 110, 34) + T('mao', 'caminho', 100, 142, 34) + T('mao', 'mim', 64, 190, 24) + T('mao', 'mim', 152, 190, 24), TINTA), cut=rect(0, 0, 200, 206, 0, '#fff'))
MW = 146
add('Post-it', P('M6 18h168v128l-34 34H6z', '#fcdde0', '#d79aa6', 1.6) + P('M174 146h-26q-8 0-8 8v26z', '#f0b3bf', '#d79aa6', 1.6) + rect(66, 4, 48, 26, 0, '#c98d7b', ex='opacity=".8" transform="rotate(-3 90 17)"') + P(T('caneta', 'você é mais', 90, 74, 32) + T('caneta', 'forte do que', 90, 106, 32) + T('caneta', 'pensa', 84, 138, 32), TINTA), cut=P('M6 18h168v128l-34 34H6z', '#fff') + rect(66, 4, 48, 26, 0, '#fff'))
hs = [(48, 48), (112, 48), (80, 78), (48, 112), (112, 112)]
MW = 124
add('Carta de copas', rect(0, 0, 160, 226, 12, '#fffdf8', '#e2d8cc', 1.5) + ''.join(P(heart(x, y, .62), VINHO) for x, y in hs) + ''.join(f'<g transform="rotate(180 {x} {y})">{P(heart(x, y, .62), VINHO)}</g>' for x, y in ((48, 178), (112, 178))) + P(T('mao', 'sorte no amor,', 80, 143, 19, 0, -4) + T('mao', 'na vida...', 82, 160, 19, 0, -4), TINTA), cut=rect(0, 0, 160, 226, 12, '#fff'))
ma = ''.join(rect(120, 14 + i * 11.5, 62, 6, 0, '#eccb94') + ell(184, 17 + i * 11.5, 9, 5, '#e58aa5') for i in range(8))
add('Caixa de fósforos', rect(110, 4, 92, 106, 2, '#e9e0d2', '#c9bda9', 1.5) + ma + rect(0, 0, 130, 114, 2, '#fffdf8', '#ddd2c2', 1.5) + f'<g transform="translate(32 8) scale(.33)">{bow("#e06a78", "#c8263f", "#8c1527")[0]}</g>' + P(T('serif', 'sempre acesa', 65, 98, 18), CEREJA), bow('#e06a78', '#c8263f', '#8c1527')[1], cut=rect(0, 0, 204, 114, 2, '#fff'))
sc = 'M6 6' + ''.join('q5 7 10 0' for _ in range(16)) + ''.join('q-7 5 0 10' for _ in range(20)) + ''.join('q-5-7-10 0' for _ in range(16)) + ''.join('q7-5 0-10' for _ in range(20)) + 'z'
fl = lambda x, y, s, c, m: ''.join(f'<ellipse cx="{x}" cy="{y-9*s}" rx="{6*s}" ry="{9*s}" fill="{c}" transform="rotate({a} {x} {y})"/>' for a in range(0, 360, 60)) + circ(x, y, 5 * s, m)
add('Selo autocuidado', P(sc, '#fdf6ee', '#e3cfc0', 1) + rect(20, 22, 132, 172, 64, 'none', '#c9566b', 2.4) + P(T('sansb', 'CLUBE DO', 86, 92, 14, 2, 0, 52) + T('sansb', 'AUTOCUIDADO', 86, 122, 14, 2, 0, -58), '#c9566b') + P('M86 158V92M86 132c-18 0-26-10-28-20 16 0 26 6 28 20zM86 122c18 0 26-10 28-20-16 0-26 6-28 20z', 'none', '#c9566b', 2.4) + fl(86, 82, 1.35, '#c9566b', '#fdf6ee'), edge=6)
tk = 'M0 0h200v24a12 12 0 0 0 0 24v0a12 12 0 0 0 0 24v24H0V72a12 12 0 0 0 0-24 12 12 0 0 0 0-24z'
add('Ingresso', P(tk, '#e58fb6') + P('M22 8h156v80H22z', 'none', VINHO, 1.6) + P('M42 8v80M158 8v80', 'none', VINHO, 1.6, 'stroke-dasharray="4 4"') + P(T('retro', 'CLUBE DO', 100, 34, 18) + T('retro', 'AMOR', 100, 56, 24) + T('retro', 'PRÓPRIO', 100, 76, 18), VINHO) + P(heart(32, 48, .2) + heart(168, 48, .2), VINHO))
bars = ''.join(rect(10 + x, 14, w, 76, 0, TINTA) for x, w in ((0, 3), (5, 1.5), (9, 4), (15, 1.5), (19, 3), (24, 1.5)))
add('Passagem', rect(0, 0, 260, 104, 4, '#fbd6e2', '#d9427a', 2) + rect(0, 0, 260, 104, 4) + bars + P('M46 6v92M198 6v92', 'none', '#d9427a', 1.6, 'stroke-dasharray="5 4"') + P(T('sansb', 'SEUS SONHOS', 56, 34, 18, 0, 0, 0, 0) + T('sans', 'EMBARQUE IMEDIATO', 56, 54, 10, .6, 0, 0, 0) + T('sansb', '27', 228, 42, 32), TINTA) + rect(56, 66, 128, 24, 2, '#d9427a') + P(T('sansb', 'SÓ DE IDA', 120, 84, 17, 1), '#fff') + P(T('sans', 'ASSENTO', 228, 60, 9, .5), TINTA) + P(heart(228, 80, .36), '#d9427a'), cut=rect(0, 0, 260, 104, 4, '#fff'))
add('Envelope', rect(0, 0, 200, 132, 6, '#fbf2df', '#e2d3b6', 1.6) + P('M4 4l96 70 96-70', 'none', '#d8c6a2', 2) + f'<g transform="translate(68 42) scale(.4)">{kiss(CEREJA, "#fbf2df")}</g>' + P(T('script', 'com amor', 100, 114, 28), TINTA), cut=rect(0, 0, 200, 132, 6, '#fff'))
add('Lembrete', rect(3, 3, 214, 116, 26, '#fff', MATCHA, 6) + P('M6 82h208', 'none', '#ddd', 1.4) + P(T('sansb', 'LEMBRETE', 110, 36, 17) + T('sans', 'Beba água. Respira.', 110, 62, 17), TINTA) + P(T('sans', 'Tá bom!', 110, 106, 18), '#3657b8'), edge=5)
MW = 166
add('Crachá', rect(0, 0, 200, 124, 10, '#f3a9c4', VINHO, 2.5) + rect(8, 44, 184, 62, 0, '#fff') + P(T('sansb', 'OI, HOJE EU', 100, 32, 22, 1), VINHO) + P(T('caneta', 'tô de folga', 100, 90, 44), TINTA), cut=rect(0, 0, 200, 124, 10, '#fff'))
MW = 132
add('Polaroide', rect(0, 0, 160, 188, 3, '#fffdf9', '#e2d8cc', 1.4) + rect(12, 12, 136, 124, 0, 'url(#a)') + circ(104, 62, 20, '#fff2c9') + P('M12 104q34-16 68 0t68 0v32H12z', '#d9738f') + P('M12 118q34-12 68 0t68 0v18H12z', '#b9506f') + P(T('mao', 'dia bom', 80, 168, 30), TINTA), G('a', '#fbc4a8', '#f6a5b8'), cut=rect(0, 0, 160, 188, 3, '#fff'))
gin = lambda c, c2: ''.join(rect(x, 0, 14, 42, 0, c, ex='opacity=".45"') for x in range(4, 220, 28)) + ''.join(rect(0, y, 224, 14, 0, c, ex='opacity=".45"') for y in (0, 28))
zz = 'M0 0l5 7-5 7 5 7-5 7 5 7-5 7h224l-5-7 5-7-5-7 5-7-5-7 5-7z'
for n, c, bg in (('Fita xadrez rosa', '#e0708f', '#fdeef1'), ('Fita xadrez verde', '#7d9f3f', '#f6f7e6'), ('Fita xadrez vinho', '#9c1c31', '#fbeeee')): add(n, f'<g clip-path="url(#c)"><path d="{zz}" fill="{bg}"/>{gin(c, bg)}</g>', f'<clipPath id="c"><path d="{zz}"/></clipPath>', edge=0)

# ---- objetos ----
MW = 90
add('Disquete', P('M8 0h170l22 22v170q0 8-8 8H8q-8 0-8-8V8q0-8 8-8z', 'url(#a)', '#cf7f95', 2) + rect(46, 0, 104, 66, 3, 'url(#b)') + rect(112, 8, 26, 50, 2, '#eda5b7') + rect(22, 84, 156, 104, 5, '#f8f3ee') + P(heart(100, 132, 1.5), ROSA) + P(T('mao', 'que bom que', 100, 126, 19) + T('mao', 'você veio', 100, 146, 19), TINTA) + rect(7, 176, 9, 9, 0, TINTA), G('a', '#f8c3d0', '#eda5b7') + G('b', '#d5d3d2', '#a9a6a5', 0, '#ecebea'), cut=P('M8 0h170l22 22v170q0 8-8 8H8q-8 0-8-8V8q0-8 8-8z', '#fff'))
ear = lambda x, m: f'<g transform="matrix({m} 0 0 1 {x} 0)">' + rect(-2, 78, 15, 62, 7, '#6f7a74') + P('M10 72h20q24 0 24 38t-24 38H10z', 'url(#a)', '#7f8a83', 1.6) + '</g>'
add('Fone', P('M22 98C16 20 60 8 92 8s76 12 70 90', 'none', '#aab4ae', 12) + P('M34 60C42 26 70 20 92 20s50 6 58 40', 'none', '#e7ebe8', 5) + ear(62, -1) + ear(122, 1), G('a', '#dfe6e1', '#98a49c', 0))
add('Olho grego', circ(80, 80, 76, 'url(#a)') + circ(80, 80, 48, '#fff') + circ(80, 80, 34, '#78b7e6') + circ(80, 80, 17, '#141a2e') + ell(48, 36, 22, 9, '#fff', ex='opacity=".3" transform="rotate(-38 48 36)"'), RG('a', '#2f59d6', '#122a86'))
pet = 'M100 100C70 84 56 40 78 18c10-10 34-10 44 0 22 22 8 66-22 82z'
add('Hibisco', ''.join(f'<g transform="rotate({a} 100 100)">{P(pet, "url(#a)", "#a51d2f", 1.6)}{P("M100 92C98 66 98 46 100 28M94 80C88 62 84 48 86 36M106 80c6-18 10-32 8-44", "none", "#a51d2f", 1.4, "opacity=\'.55\'")}</g>' for a in range(0, 360, 72)) + circ(100, 100, 12, '#7c1222') + P('M100 100Q126 84 146 50', 'none', '#f4c35d', 5) + ''.join(circ(x, y, 3.6, '#f9dc8a') for x, y in ((146, 48), (138, 52), (148, 58), (134, 62), (142, 66), (128, 70))), G('a', '#f0616b', '#c8263f'))
seg = lambda a: f'<g transform="rotate({a} 100 20)">' + P('M100 30C108 60 112 84 110 100Q100 106 90 100C88 84 92 60 100 30z', '#f9a13a') + P('M100 48v40', 'none', '#fccf8c', 2) + '</g>'
add('Laranja', P('M8 20h184c0 58-40 98-92 98S8 78 8 20z', '#f28a1e') + P('M18 20h164c0 50-36 88-82 88S18 70 18 20z', '#fff3dc') + f'<g clip-path="url(#c)">{"".join(seg(a) for a in (-75, -45, -15, 15, 45, 75))}</g>', '<clipPath id="c"><path d="M20 22h160v90H20z"/></clipPath>')
add('Bolsa', P('M56 74C54 8 146 8 144 74', 'none', '#9d5440', 10) + P('M18 70h164l12 122q0 10-10 10H16q-10 0-10-10z', 'url(#a)', '#8d4633', 2) + P('M14 70h172l6 44q-46 20-92 20T8 114z', '#c97c66', '#8d4633', 2) + P('M16 80q84 40 168 0', 'none', '#e4a794', 1.6, 'stroke-dasharray="5 4"') + rect(84, 110, 32, 24, 5, OURO, '#9b7028', 1.6) + circ(100, 122, 4.5, '#7a5418') + P('M144 72c10 20 8 34 4 48', 'none', '#9d5440', 4) + P(heart(148, 134, .5), CEREJA, '#7c1222', 1.4), G('a', '#c9775f', '#a8583f'))
cl = 'M20 128C12 74 60 48 72 44c-10-14-6-34 38-34s48 20 38 34c12 4 60 30 52 84-3 10-13 10-15 0l-3-14-6 18c-3 10-13 9-14-1l-2-15-7 19c-4 9-13 7-13-2l-1-16-9 18c-4 7-12 4-12-4v-14l-9 16c-5 6-12 2-11-6l1-13-11 15c-6 5-12 1-10-7l4-14-14 16c-6 5-11 0-9-7l2-12-10 18c-3 8-12 8-15 0z'
add('Presilha', P(cl, 'url(#a)', '#dfc39c', 2) + P('M74 46q36 12 72 0', 'none', '#e6cfa9', 3) + rect(84, 34, 52, 7, 3, OURO) + P(T('script', 'bonita', 110, 94, 46), '#c9628a'), G('a', '#fff9ec', '#f0d9b4'))
add('Patch pilates', ell(130, 92, 126, 88, '#b0564d') + ell(130, 92, 120, 82, 'none', '#f3e3cd', 9) + ell(130, 92, 120, 82, 'none', '#d9bf9d', 9, 'stroke-dasharray="2 3.500"') + P(T('script', 'clube do', 124, 84, 50, 0, -4) + T('sansb', 'PILATES', 130, 128, 34, 2), '#f8ead8'), edge=6)
add('Clube da leitura', circ(90, 90, 86, '#fbd6e2') + circ(90, 90, 80, 'none', CEREJA, 3) + P(T('sansb', 'CLUBE DA', 90, 90, 19, 2, 0, 60) + T('sansb', 'LEITURA', 90, 90, 19, 2, 0, -73), CEREJA) + P('M90 74C76 64 60 64 48 68v44c12-4 28-4 42 6 14-10 30-10 42-6V68c-12-4-28-4-42 6z', CEREJA) + P('M90 76v40M56 78q14-4 26 4M56 90q14-4 26 4M124 78q-14-4-26 4M124 90q-14-4-26 4', 'none', '#fbd6e2', 2.4) + P(heart(18, 92, .2) + heart(162, 92, .2), CEREJA))
MW = 118
add('Bateria social', '<g transform="rotate(24 100 60)">' + rect(186, 38, 14, 40, 5, '#8a7f80', TINTA, 3) + rect(4, 14, 184, 88, 16, '#fbd6e2', TINTA, 3.5) + P('M20 14h24v88H20q-16 0-16-16V30q0-16 16-16z', CEREJA, TINTA, 3.5) + P(T('caneta', 'BATERIA', 118, 48, 32) + T('caneta', 'SOCIAL', 118, 72, 32) + T('caneta', 'NO FIM', 118, 95, 30), TINTA) + '</g>')
MW = 84
add('Espelho', P('M66 146l6 72q2 14 12 14t12-14l6-72z', 'url(#a)', '#7d5519', 2) + ell(84, 80, 72, 80, 'url(#a)', '#7d5519', 2) + ell(84, 80, 58, 66, '#fbd6e2', '#7d5519', 2) + P('M46 116L112 34M66 134L132 58', 'none', '#fff', 9, 'opacity=".6"') + P(heart(84, 8, .42), OURO, '#7d5519', 2) + P(T('mao', 'que', 84, 66, 25) + T('mao', 'beleza,', 84, 90, 25) + T('mao', 'hein?', 84, 114, 25), VINHO), G('a', '#e8c27a', '#b07f33'))
add('Raquete', P('M58 150l14 34h16l14-34q-22 14-44 0z', '#eb9f97', '#cd7a72', 2) + rect(71, 180, 18, 74, 6, '#6b3d28') + P('M71 196l18-6M71 212l18-6M71 228l18-6M71 244l18-6', 'none', '#8d5a40', 2.5) + ell(80, 84, 62, 78, '#fff7ea') + '<g clip-path="url(#c)">' + ''.join(P(f'M{x} 0v170', 'none', '#e3cda6', 1.6) for x in range(24, 144, 12)) + ''.join(P(f'M10 {y}h140', 'none', '#e3cda6', 1.6) for y in range(12, 164, 12)) + '</g>' + ell(80, 84, 62, 78, 'none', '#eb9f97', 11) + circ(164, 30, 24, '#cfd84a') + P('M146 16q14 14 4 34M184 44q-16-8-8-34', 'none', '#fff', 3.5), '<clipPath id="c"><ellipse cx="80" cy="84" rx="58" ry="74"/></clipPath>')
keys = ''.join(rect(28 + c * 15.4, 128 + r * 9, 12, 6, 1.5, '#f9dfe3') for r in range(3) for c in range(9))
MW = 120
add('Notebook', rect(20, 4, 160, 112, 8, '#e59aa4', '#b9606d', 2.5) + rect(29, 13, 142, 92, 3, '#3a2430') + P(heart(100, 52, .8), PINK) + P(T('mao', 'foco!', 100, 96, 24), '#fbd6e2') + P('M14 118h172l14 38q1 6-6 6H6q-7 0-6-6z', '#eeb0b8', '#b9606d', 2.5) + keys)
bt = ''.join(rect(18 + c * 28, 78 + r * 24, 22, 18, 4, [CEREJA, '#fff4f6'][not (c == 3)], '#b9506f', 1.5) for r in range(4) for c in range(4))
MW = 100
add('Calculadora', rect(0, 0, 144, 184, 14, '#f7bccb', '#b9506f', 3) + rect(16, 16, 112, 46, 5, '#eef0dd', '#b9506f', 2) + P(T('caneta', 'eu mereço', 72, 50, 32), TINTA) + bt)
add('Batom', rect(20, 90, 50, 74, 4, '#3b2226') + rect(26, 70, 38, 24, 2, OURO, '#9b7028', 1.4) + P('M31 70V30q2-20 28-26v66z', 'url(#a)', '#7c1222', 1.4) + rect(20, 104, 50, 5, 0, OURO) + P('M37 62V32', 'none', '#fff', 3, 'opacity=".4"'), G('a', '#dc4058', '#a3182d', 0))
add('Cereja', P('M70 14C50 40 40 60 38 84M70 14c20 26 40 40 48 70M70 14c14-12 34-12 46-4-12 14-32 16-46 4z', '#8aa83f', '#5f7a2a', 3.5) + P('M70 14C50 40 40 60 38 84M70 14c20 26 40 40 48 70', '#0000', '#5f7a2a', 3.5) + circ(36, 104, 28, 'url(#a)') + circ(118, 104, 28, 'url(#a)') + ell(26, 92, 8, 5, '#fff', ex='opacity=".6" transform="rotate(-35 26 92)"') + ell(108, 92, 8, 5, '#fff', ex='opacity=".6" transform="rotate(-35 108 92)"'), RG('a', '#e23c50', '#8f1226'))
A[-1][3] = A[-1][3].replace('M70 14C50 40 40 60 38 84M70 14c20 26 40 40 48 70M70 14c14', 'M70 14c14', 1)
A[-1][2] = A[-1][3]
# ---- etiquetas ----
for n, t, bg, c in (('Hoje', 'hoje', '#fbd6e2', VINHO), ('Importante', 'importante', CEREJA, '#fff'), ('Pagar', 'pagar', '#f6e3c5', CAFE), ('Consulta', 'consulta', '#dfe8c4', '#4d6620'), ('Treino', 'treino', '#eeb0a0', '#6e2a1b'), ('Trabalho', 'trabalho', '#e6d5cc', CAFE), ('Viagem', 'viagem', '#cfe0ea', '#2e5268'), ('Aniversário', 'aniversário', '#f3a9c4', VINHO), ('Reunião', 'reunião', '#efe6da', TINTA), ('Descanso', 'descanso', '#dccbe6', '#57386b')):
    w = width('cursiva', t, 32) + 40; add(n, rect(0, 0, round(w), 52, 26, bg) + rect(4, 4, round(w) - 8, 44, 22, 'none', c, 1.4, 'opacity=".5"') + P(T('cursiva', t, w / 2, 37, 32), c), edge=6, cut=rect(0, 0, round(w), 52, 26, '#fff'))
# fim
json.dump(A, open(OUT, 'w'))
