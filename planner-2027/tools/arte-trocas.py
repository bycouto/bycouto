"""Troca no PDF: letra dos titulos, papel, pontilhado e icones, tudo por desenho proprio ou fonte livre."""
import pymupdf, io, math
from PIL import Image
K = .75
G = (.2941,) * 3
def R(x, y, w, h): return pymupdf.Rect(x * K, y * K, (x + w) * K, (y + h) * K)
def png(im): b = io.BytesIO(); im.save(b, 'PNG'); return b.getvalue()
def spans(p):
    return [(s, l['dir']) for b in p.get_text('dict')['blocks'] for l in b.get('lines', []) for s in l['spans'] if s['font'] == 'DreamAvenue' and s['text'].strip()]
def op_of(p, s):            # opacidade real, medida no desenho: ponto mais escuro contra o papel
    if s['size'] < 20: return 1
    import numpy as np
    x = p.get_pixmap(clip=pymupdf.Rect(s['bbox']), matrix=pymupdf.Matrix(5, 5)); a = np.frombuffer(x.samples, np.uint8).reshape(x.height, x.width, x.n)[..., 0].astype(float)
    c = s['color'] >> 16; o = (np.median(a) - np.percentile(a, .3)) / (np.median(a) - c); return 1 if o > .9 else round(o, 2)
# ---- icones, em coordenadas do Canva
def face(p, x, y, kind):
    s = p.new_shape(); C = lambda a, b: pymupdf.Point((x + a) * K, (y + b) * K); f = dict(color=G, width=1.15 * K, lineCap=1, lineJoin=1)
    s.draw_circle(C(14.5, 14.5), 13.8 * K); s.finish(**f)
    if kind != 'rindo':
        for ex in (10, 19): s.draw_oval(pymupdf.Rect(C(ex - 1.3, 9.6), C(ex + 1.3, 13.2)))
        s.finish(color=None, fill=G)
    if kind == 'bravo':
        s.draw_line(C(6.8, 7), C(11.6, 9)); s.draw_line(C(22.2, 7), C(17.4, 9)); s.draw_bezier(C(9.4, 21.4), C(11.6, 17.4), C(17.4, 17.4), C(19.6, 21.4))
    if kind == 'cansado':
        s.draw_line(C(7.4, 9.2), C(12.2, 8.2)); s.draw_line(C(21.6, 9.2), C(16.8, 8.2)); s.draw_bezier(C(10, 20.4), C(12, 18.4), C(17, 18.4), C(19, 20.4))
    if kind == 'triste': s.draw_bezier(C(9.6, 21), C(12, 17.8), C(17, 17.8), C(19.4, 21))
    if kind == 'feliz': s.draw_bezier(C(8.4, 17), C(10.6, 22.4), C(18.4, 22.4), C(20.6, 17))
    if kind == 'rindo':
        for ex in (9.4, 19.6): s.draw_bezier(C(ex - 2.4, 12), C(ex - 1.2, 9.2), C(ex + 1.2, 9.2), C(ex + 2.4, 12))
    s.finish(closePath=False, **f)
    if kind == 'rindo':
        s.draw_line(C(7.4, 15.6), C(21.6, 15.6)); s.draw_bezier(C(21.6, 15.6), C(20.6, 24.8), C(8.4, 24.8), C(7.4, 15.6)); s.finish(color=G, fill=G, width=.8 * K, closePath=True, lineJoin=1)
    s.commit()
def moon(p, x, y):
    s = p.new_shape(); C = lambda a, b: pymupdf.Point((x + a) * K, (y + b) * K)
    s.draw_bezier(C(10.5, 1.6), C(-3.6, 6.4), C(-1.2, 28.6), C(14.6, 28.4)); s.draw_bezier(C(14.6, 28.4), C(19.4, 28.4), C(23.4, 26), C(25, 22.2)); s.draw_bezier(C(25, 22.2), C(12, 26), C(4.4, 13.4), C(10.5, 1.6))
    s.finish(color=G, width=.75 * K, closePath=True, lineJoin=1); s.commit()
def cup(p, x, y):
    s = p.new_shape(); C = lambda a, b: pymupdf.Point((x + a) * K, (y + b) * K); f = dict(color=(.16,) * 3, width=.95 * K, lineCap=1, lineJoin=1)
    s.draw_oval(pymupdf.Rect(C(.6, .8), C(22.4, 7))); s.finish(**f)
    s.draw_polyline([C(.7, 4.2), C(3.4, 29.4)]); s.draw_bezier(C(3.4, 29.4), C(4.6, 32.6), C(18.4, 32.6), C(19.6, 29.4)); s.draw_line(C(19.6, 29.4), C(22.3, 4.2)); s.finish(closePath=False, **f)
    s.draw_bezier(C(2.1, 15.6), C(6, 13.4), C(9, 17.6), C(12, 15.6)); s.draw_bezier(C(12, 15.6), C(15, 13.6), C(18, 17), C(20.9, 15.4)); s.finish(closePath=False, color=(.55,) * 3, width=.7 * K); s.commit()
def note(p, x, y):
    s = p.new_shape(); C = lambda a, b: pymupdf.Point((x + a) * K, (y + b) * K); c = (.42, .38, .35); f = dict(color=c, width=.95 * K, lineCap=1, lineJoin=1)
    s.draw_polyline([C(12.4, 9.8), C(12.4, 15.4), C(.9, 15.4), C(.9, 2.6), C(9.4, 2.6)])
    for a in (3, 6, 9): s.draw_line(C(a, 1), C(a, 3.8))
    for b in (7, 9.8, 12.6): s.draw_line(C(3.3, b), C(7.2 if b > 8 else 8.4, b))
    s.finish(closePath=False, **f); s.draw_polyline([C(8.7, 12.4), C(9.4, 9.8), C(14.2, 4), C(15.8, 5.4), C(11, 11.2)]); s.finish(closePath=True, **f); s.commit()
def dots():                  # mesma malha: 18,3 de passo em 550x800
    z = 4; from PIL import ImageDraw; m = Image.new('L', (550 * z, 800 * z)); d = ImageDraw.Draw(m)
    for i in range(31):
        for j in range(45):
            x, y = (0.70 + i * 18.252) * z, (0.66 + j * 18.128) * z; d.ellipse([x - .95 * z, y - .95 * z, x + .95 * z, y + .95 * z], fill=62)
    im = Image.new('RGBA', m.size, (0,) * 3 + (0,)); im.putalpha(m.resize((550, 800), Image.LANCZOS).resize(m.size) if 0 else m); return png(im)
def wheel(p):
    s = p.new_shape(); c = pymupdf.Point(553 * K, 400 * K); r = 258 * K
    for i in range(1, 11): s.draw_circle(c, r * i / 10)
    for i in range(8): a = i * math.pi / 4; s.draw_line(c, pymupdf.Point(c.x + r * math.cos(a), c.y + r * math.sin(a)))
    s.finish(color=G, width=1.1 * K); s.commit()
def trocar(doc, nums, fonte, papel, alturax, larg=1.0):
    """fonte: arquivo ttf; alturax: tamanho relativo para a letra ficar com a mesma altura da antiga"""
    f = pymupdf.Font(fontfile=fonte) if fonte else None; done = set(); D = dots()
    for n, p in zip(nums, doc):
        S = [(s, d, op_of(p, s)) for s, d in spans(p)] if fonte else []; info = p.get_image_info(hashes=True, xrefs=True)
        for i in info:
            h = i['digest'].hex()[:8]; x = i['xref']
            if x in done: continue
            if h == '96d1f2a9': p.replace_image(x, stream=papel); done.add(x)
            elif h == '129c9571': p.replace_image(x, stream=D); done.add(x)
            elif h in ('760846fa', '9cfb89a0', '11ab1ece'): p.delete_image(x); done.add(x)
        for s, d, o in S:          # so uma faixa no meio da letra, para nao levar o texto vizinho junto
            b = pymupdf.Rect(s['bbox']); m = (b.y0 + b.y1) / 2; l = (b.x0 + b.x1) / 2
            if abs(d[1]) < .01: b = pymupdf.Rect(b.x0 + 1, m, b.x1 - 1, m + 2)
            elif abs(d[0]) < .01: b = pymupdf.Rect(l, b.y0 + 1, l + 2, b.y1 - 1)
            p.add_redact_annot(b, fill=False, cross_out=False)
        if S: p.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE)
        if n % 4 == 0 and 4 < n < 53:                # as barras da data saem: o app escreve a data inteira, com espacos iguais
            for b in p.get_text('dict')['blocks']:
                for l in b.get('lines', []):
                    for t in l['spans']:
                        if t['text'].strip() == '/ /': q = pymupdf.Rect(t['bbox']); m = (q.y0 + q.y1) / 2; p.add_redact_annot(pymupdf.Rect(q.x0 + 1, m, q.x1 - 1, m + 2), fill=False, cross_out=False)
            p.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE)
        gone = []
        if n % 4 == 3 and 4 < n < 52: gone = [(1045, 443, 17, 20), (1045, 627, 17, 20)]
        if n == 83: gone = [(x - 1, 169, 31, 32) for x in (816, 869, 922, 974, 1026)] + [(x - 1, 326, 28, 32) for x in (816, 847, 877, 909, 940, 972, 1003, 1035)]
        for g in gone: p.add_redact_annot(R(*g), fill=False, cross_out=False)
        if gone: p.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_REMOVE_IF_COVERED, text=pymupdf.PDF_REDACT_TEXT_NONE)
        if n % 4 == 3 and 4 < n < 52: note(p, 1046, 444.5); note(p, 1046, 628.5)
        if n == 78: wheel(p)
        if n == 83:
            for x, k in zip((816, 869, 922, 974, 1026), ('bravo', 'cansado', 'triste', 'feliz', 'rindo')): face(p, x, 170, k)
            for x in (816, 847, 877, 909, 940, 972, 1003, 1035): moon(p, x, 327)
            for x in (813, 844, 876, 908, 939, 970, 1002, 1033): cup(p, x, 700)
        for s, d, o in S:
            t = s['text']; z = s['size'] * alturax; w0 = (s['bbox'][2] - s['bbox'][0]) if abs(d[1]) < .01 else None; c = tuple(v / 255 for v in pymupdf.sRGB_to_rgb(s['color'])); q = pymupdf.Point(s['origin'])
            if w0 and s['size'] > 20:
                w = f.text_length(t, z); sx = min(1, w0 * larg / w) if s['size'] < 60 or w > w0 * 1.12 else 1
                if s['size'] < 60 or n == 1: q = pymupdf.Point(q.x + (w0 - w * sx) / 2, q.y)
                p.insert_text(q, t, fontsize=z, fontname='bkt', fontfile=fonte, color=c, fill_opacity=o, morph=(q, pymupdf.Matrix(sx, 1)))
            else:
                if s['size'] > 60: z = s['size'] * (s['bbox'][3] - s['bbox'][1]) / f.text_length(t, s['size']); z = min(z, s['size'] * alturax * 1.12) / .96
                a = math.degrees(math.atan2(-d[1], d[0])); p.insert_text(q, t, fontsize=z * .96, fontname='bkt', fontfile=fonte, color=c, fill_opacity=o, morph=(q, pymupdf.Matrix(-a if 0 else a)))
    return doc
