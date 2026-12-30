"""Gera pages/, icones e planner.json a partir dos PDFs exportados do Canva.
Uso: python3 -I build.py PASTA_DOS_PDFS PASTA_DO_APP Montserrat-Regular.ttf   (requer pymupdf e pillow)
O Canva so mantem no PDF os links entre paginas exportadas juntas; por isso l1..l3
repetem o menu junto com os destinos dele."""
import calendar, json, os, sys
import pymupdf
from PIL import Image
src, out, font = sys.argv[1:4]
MES = 'Janeiro Fevereiro Março Abril Maio Junho Julho Agosto Setembro Outubro Novembro Dezembro'.split()
T = ['Capa', 'Menu', 'Calendário 2027', 'Calendário 2028']
for m in MES: T += [m, f'{m}: visão mensal', f'{m}: semana', f'{m}: dia']
T += ['Dia (pautado)'] + [f'Projeto {i:02}' for i in range(1, 19)] + ['Projeto (em branco)', 'Metas do ano', 'Metas mensais', 'Objetivos', 'Financeiro', 'Rotina diária', 'Roda da vida', 'Checklist', 'Checklist semanal', 'Notas', 'Dia', 'Revisão diária']
months = list(range(5, 50, 4))
FULL = {'a': range(1, 11), 'b': range(11, 31), 'c': range(31, 51), 'd': range(51, 68), 'e': range(68, 84)}
LINK = {'l1': [2, 3, 4, *months, 73, 81], 'l2': [2, *range(53, 73)], 'l3': [2, *range(73, 84)]}
K = 96 / 72                                   # pontos do PDF -> px do Canva
def fix(page, year, month, x0, y0):
    """Redesenha os dias de um mini calendario (o original pula 6/abr e 6/jul de 2027 e 29/fev de 2028)."""
    area = pymupdf.Rect(x0 / K, y0 / K, (x0 + 190) / K, (y0 + 172) / K)
    sp = [s for b in page.get_text('dict')['blocks'] for l in b.get('lines', []) for s in l['spans'] if s['text'].strip().isdigit() and s['bbox'][0] >= area.x0 and s['bbox'][2] <= area.x1 and area.y0 <= s['bbox'][1] < area.y1]
    col = lambda s: round(((s['bbox'][0] + s['bbox'][2]) / 2 * K - x0 - 14) / 26.6)
    row = lambda s: round((s['origin'][1] * K - y0 - 10) / 27)
    r0 = min(row(s) for s in sp); xs, ys, inks = {}, {}, {}
    for s in sp: xs.setdefault(col(s), []).append((s['bbox'][0] + s['bbox'][2]) / 2); ys.setdefault(row(s) - r0, []).append(s['origin'][1]); inks[col(s) > 0] = s['color']; size = s['size']
    for s in sp: page.add_redact_annot(s['bbox'], fill=False, cross_out=False)
    page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE)
    f = pymupdf.Font(fontfile=font)
    for r, wk in enumerate(calendar.Calendar(6).monthdayscalendar(year, month)):
        for c, d in enumerate(wk):
            if d: page.insert_text((sum(xs[c]) / len(xs[c]) - f.text_length(str(d), size) / 2, sum(ys[r]) / len(ys[r])), str(d), fontsize=size, fontname='mont', fontfile=font, color=pymupdf.sRGB_to_pdf(inks[c > 0]), fill_opacity=.8)
links = {n: {} for n in range(1, 84)}; docs = {}
for name, nums in {**FULL, **LINK}.items():
    d = docs[name] = pymupdf.open(f'{src}/{name}.pdf'); nums = list(nums); assert len(d) == len(nums), name
    for n, p in zip(nums, d):
        for l in p.get_links():
            if l['kind'] == pymupdf.LINK_GOTO:
                r = l['from']; links[n][tuple(round(v * K) for v in (r.x0, r.y0, r.width, r.height)) + (nums[l['page']],)] = 1
fix(docs['a'][2], 2027, 4, 883, 158); fix(docs['a'][2], 2027, 7, 672, 390); fix(docs['a'][3], 2028, 2, 461, 158)
# As abas (MENU, CALENDARIO, METAS e meses) ocupam o mesmo lugar em todas as paginas.
TABS = {2, 3, 73, *months}
ref = [l for l in links[5] if l[4] in TABS]; print('abas:', len(ref), sorted({l[4] for l in ref}))
os.makedirs(f'{out}/pages', exist_ok=True); pages = []; bad = 0
for name, nums in FULL.items():
    for n, p in zip(nums, docs[name]):
        L = list(links[n])
        for l in L:                            # confere cada aba conhecida com a referencia
            if n > 2 and l[4] in TABS and not any(q[4] == l[4] and all(abs(a - b) <= 6 for a, b in zip(q, l)) for q in ref): bad += 1; print('difere', n, l)
        if n > 1:
            have = {l[4] for l in L if l[0] > 1000 or l[1] < 100}
            L += [q for q in ref if q[4] not in have and (n, q[4]) != (80, 3)]   # a 80 nao tem CALENDARIO impresso
        if n == 2: L.append((725, 710, 185, 29, 78))                        # RODA DA VIDA: o Canva nao exporta este link
        px = p.get_pixmap(matrix=pymupdf.Matrix(2246 / p.rect.width, 2246 / p.rect.width))
        im = Image.frombytes('RGB', (px.width, px.height), px.samples)
        im.save(f'{out}/pages/{n:02}.webp', quality=82, method=6); im.resize((360, 254), Image.LANCZOS).save(f'{out}/pages/t{n:02}.webp', quality=70)
        if n == 1:
            s = im.crop((im.width // 2 - 400, im.height // 2 - 400, im.width // 2 + 400, im.height // 2 + 400))
            for z in (180, 512): s.resize((z, z), Image.LANCZOS).save(f'{out}/icon-{z}.png')
        pages.append(dict(title=T[n - 1], img=f'pages/{n:02}.webp', thumb=f'pages/t{n:02}.webp', links=[[*l[:4], l[4] - 1] for l in L]))
assert len(T) == len(pages) == 83
with open(f'{out}/planner.json', 'w') as f:
    f.write('{"w":1123,"h":794,"menu":1,"pages":[\n' + ',\n'.join(json.dumps(p, ensure_ascii=False, separators=(',', ':')) for p in pages) + '\n]}\n')
print('divergencias:', bad)
