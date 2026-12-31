"""Refaz so as imagens das paginas (os links ficam como estao no planner.json).
Uso: python3 arte-paginas.py PASTA_DOS_PDFS PASTA_DO_APP Montserrat-Regular.ttf papel.png LETRA(a..e)"""
import calendar, datetime, importlib, os, re, sys
import pymupdf
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
trocar = importlib.import_module('arte-trocas').trocar
src, out, font, papel, d = sys.argv[1:6]; K = 96 / 72
b = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build.py')).read(); exec(b[b.index('def fix('):b.index('links = {n')])   # a mesma correcao dos mini calendarios
nums = dict(a=range(1, 11), b=range(11, 31), c=range(31, 51), d=range(51, 68), e=range(68, 84))[d]; doc = pymupdf.open(f'{src}/{d}.pdf')
if d == 'a': fix(doc[2], 2027, 4, 883, 158); fix(doc[2], 2027, 7, 672, 390); fix(doc[3], 2028, 2, 461, 158)
def pascoa(a):                # Meeus/Butcher
    x, b, c = a % 19, a // 100, a % 100; h = (19 * x + b - b // 4 - (b - (b + 8) // 25 + 1) // 3 + 15) % 30; l = (32 + 2 * (b % 4) + 2 * (c // 4) - h - c % 4) % 7; m = (x + 11 * h + 22 * l) // 451
    return datetime.date(a, (h + l - 7 * m + 114) // 31, (h + l - 7 * m + 114) % 31 + 1)
def feriados(ano):            # os nacionais (leis 662/1949, 6.802/1980, 9.093/1995 e 14.759/2023)
    S = pascoa(ano) - datetime.timedelta(2)
    return sorted([(1, 1, 'Ano Novo'), (S.month, S.day, 'Sexta-feira Santa'), (4, 21, 'Tiradentes'), (5, 1, 'Dia do Trabalho'), (9, 7, 'Independência'), (10, 12, 'N. Sra. Aparecida'), (11, 2, 'Finados'), (11, 15, 'República'), (11, 20, 'Consciência Negra'), (12, 25, 'Natal')])
def marca(p, ano):
    red = (0xc4 / 255, 0x2a / 255, 0x46 / 255); D = [(int(s['text']), (s['bbox'][0] + s['bbox'][2]) / 2 * K, (s['bbox'][1] + s['bbox'][3]) / 2 * K) for b in p.get_text('dict')['blocks'] for l in b.get('lines', []) for s in l['spans'] if s['text'].strip().isdigit() and int(s['text']) < 32 and s['size'] < 14]
    cel = {}
    for n, x, y in D: cel.setdefault((sum(y > v for v in (350, 585)) * 4 + sum(x > v for v in (455, 666, 877)) + 1), {}).setdefault(n, []).append((x, y))
    for m in range(1, 13):    # confere o calendario inteiro: cada dia uma vez, na coluna do seu dia da semana
        N = calendar.monthrange(ano, m)[1]; assert sorted(cel[m]) == list(range(1, N + 1)) and all(len(v) == 1 for v in cel[m].values()), (ano, m, sorted(cel[m]))
        x0 = min(v[0][0] for v in cel[m].values())
        for n, v in cel[m].items(): w = (datetime.date(ano, m, n).weekday() + 1) % 7; assert round((v[0][0] - x0) / 26.6) == w, (ano, m, n)
    f = pymupdf.Font(fontfile=font); y = 288; P = pascoa(ano); d = lambda n: P + datetime.timedelta(n); cinza = (.42,) * 3
    def linha(t, z, c, dy): nonlocal y; assert f.text_length(t, z) * K < 94, t; p.insert_text((152 / K, y / K), t, fontsize=z, fontname='mont', color=c); y += dy
    def volta(m, n, **k): x, c = cel[m][n][0]; p.draw_circle((x / K, c / K), 9.6 / K, width=.75, **k)
    p.insert_font('mont', fontfile=font); linha('FERIADOS', 7.6, (0, 0, 0), 13); linha('NACIONAIS', 7.6, (0, 0, 0), 20)
    for m, n, nome in feriados(ano): volta(m, n, color=red); linha(f'{n:02}/{m:02}', 7.6, red, 11.5); linha(nome, 6.4, (.29,) * 3, 17.5)
    y += 8; linha('PONTO', 7.6, (0, 0, 0), 13); linha('FACULTATIVO', 7.6, (0, 0, 0), 20); S, T, Q, C = d(-48), d(-47), d(-46), d(60)
    for x in (S, T, Q, C): volta(x.month, x.day, color=cinza, dashes='[2 1.6] 0')
    for q, nome in ((f'{S:%d/%m} e {T:%d/%m}', 'Carnaval'), (f'{Q:%d/%m}', 'Cinzas (até 14h)'), (f'{C:%d/%m}', 'Corpus Christi')): linha(q, 7.6, cinza, 11.5); linha(nome, 6.4, (.29,) * 3, 17.5)
    assert y < 794, y
trocar(doc, nums, None, open(papel, 'rb').read(), 1)
if d == 'a': marca(doc[2], 2027); marca(doc[3], 2028)
for n, p in zip(nums, doc):
    px = p.get_pixmap(matrix=pymupdf.Matrix(2246 / p.rect.width, 2246 / p.rect.width)); im = Image.frombytes('RGB', (px.width, px.height), px.samples)
    im.save(f'{out}/pages/{n:02}.webp', quality=82, method=6); im.resize((360, 254), Image.LANCZOS).save(f'{out}/pages/t{n:02}.webp', quality=70)
    if n == 1:
        s = im.crop((im.width // 2 - 400, im.height // 2 - 400, im.width // 2 + 400, im.height // 2 + 400))
        for z in (180, 512): s.resize((z, z), Image.LANCZOS).save(f'{out}/icon-{z}.png')
