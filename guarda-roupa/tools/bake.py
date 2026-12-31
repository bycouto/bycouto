"""Gera data/corpo.bin e data/*.webp a partir dos dados CC0 do MakeHuman/MPFB2.

uso: bake.py <pasta mpfb2/data> <pasta proxies system assets> <pasta skins>
"""
import sys, json, gzip, os
import numpy as np, scipy.sparse as sp
from PIL import Image
MP, PX, SK = sys.argv[1:4]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
N = 19158

# ---------- malha base
V, VT, G = [], [], {}
g = None
for l in open(f'{MP}/3dobjs/base.obj'):
    s = l.split()
    if not s: continue
    if s[0] == 'v': V.append([float(x) for x in s[1:4]])
    elif s[0] == 'vt': VT.append([float(x) for x in s[1:3]])
    elif s[0] == 'g': g = s[1]
    elif s[0] == 'f': G.setdefault(g, []).append([[int(y) - 1 for y in x.split('/')[:2]] for x in s[1:]])
V, VT = np.array(V), np.array(VT)
assert len(V) == N

blobs, meta = [], {}
def put(name, arr, dtype):
    a = np.ascontiguousarray(arr).astype(dtype)
    off = sum(len(b) for b in blobs)
    b = a.tobytes(); b += b'\0' * (-len(b) % 4)
    blobs.append(b); meta[name] = [dtype, off, int(a.size)]

def split(faces):
    """quads (v,vt) -> triangulos com vertices unicos por uv"""
    m, src, uv, idx = {}, [], [], []
    for f in faces:
        c = []
        for v, t in f:
            k = (v, t)
            if k not in m: m[k] = len(src); src.append(v); uv.append(VT[t])
            c.append(m[k])
        for i in range(1, len(c) - 1): idx += [c[0], c[i], c[i + 1]]
    return np.array(src), np.array(uv), np.array(idx)

# ---------- pesos do esqueleto (4 por vertice)
rig = json.load(open(f'{MP}/rigs/standard/rig.mixamo.json'))['bones']
wt = json.load(open(f'{MP}/rigs/standard/weights.mixamo.json'))['weights']
names, todo = [], dict(rig)
while todo:
    for k in list(todo):
        if todo[k]['parent'] in ('', None) or todo[k]['parent'] in names: names.append(k); todo.pop(k)
sh = lambda n: n.replace('mixamorig:', '')
W = np.zeros((N, len(names)))
for i, n in enumerate(names):
    for v, w in wt.get(n, []): W[v, i] = w
miss = W.sum(1) < 1e-6
from scipy.spatial import cKDTree
ok = np.where(~miss)[0]
dk, ik = cKDTree(V[ok]).query(V[miss], k=8); kw = 1 / (dk + .02) ** 2; kw /= kw.sum(1, keepdims=True)
W[miss] = (W[ok[ik]] * kw[..., None]).sum(1)
W /= W.sum(1, keepdims=True)
def top4(M):
    i = np.argsort(-M, 1)[:, :4]; w = np.take_along_axis(M, i, 1); w /= w.sum(1, keepdims=True)
    w = np.round(w * 255); w[:, 0] += 255 - w.sum(1)   # soma exata: senão o vértice encolhe para a origem
    return i, w
def putw(name, M):
    i, w = top4(M); put(name + '_si', i, 'uint8'); put(name + '_sw', w, 'uint8')
bones = []
cubes = json.load(open(f'{MP}/mesh_metadata/basemesh_vertex_groups.json'))
def pts(e):
    if e['strategy'] == 'CUBE':
        a = cubes[e['cube_name']]
        return [v for r in a for v in (range(r[0], r[1] + 1) if isinstance(r, list) else [r])]
    return e['vertex_indices']
for n in names:
    b = rig[n]
    bones.append({'n': sh(n), 'p': names.index(b['parent']) if b['parent'] else -1, 'h': pts(b['head']), 't': pts(b['tail'])})
joint = {b['n']: V[b['h']].mean(0) for b in bones}

# ---------- malhas
put('base', V, 'float32')
bodyfaces = G['body']
src, uv, idx = split(bodyfaces)
put('body_src', src, 'uint16'); put('body_uv', uv, 'float32'); put('body_idx', idx, 'uint16')
putw('v', W)

# roupa: helper-tights com 1 nivel de Catmull-Clark, como estencil esparso
def subdiv(faces, n):
    E, F = {}, faces
    ef = {}
    for fi, f in enumerate(F):
        for a, b in zip(f, f[1:] + f[:1]):
            ef.setdefault((min(a, b), max(a, b)), []).append(fi)
    ek = list(ef)
    eid = {e: n + len(F) + i for i, e in enumerate(ek)}
    R = n + len(F) + len(ek)
    M = sp.lil_matrix((R, n))
    fp = np.zeros((len(F), n)) if False else None
    vf, ve = {}, {}
    for fi, f in enumerate(F):
        for a in f:
            M[n + fi, a] += 1 / len(f); vf.setdefault(a, []).append(fi)
    for e in ek:
        for a in e: ve.setdefault(a, []).append(e)
    M = M.tocsr(); FM = M[n:n + len(F)]
    rows = {}
    I = sp.identity(n, format='csr')
    newv = []
    for v in range(n):
        if v not in vf: newv.append(I[v]); continue
        bd = [e for e in ve[v] if len(ef[e]) == 1]
        if bd:
            r = I[v] * .75
            for e in bd: r = r + I[e[0] if e[1] == v else e[1]] * (.25 / len(bd))
        else:
            k = len(vf[v])
            Fv = sum(FM[f] for f in vf[v]) / k
            Rv = sum((I[e[0]] + I[e[1]]) * .5 for e in ve[v]) / len(ve[v])
            r = (Fv + 2 * Rv + (k - 3) * I[v]) / k
        newv.append(r)
    newe = []
    for e in ek:
        fs = ef[e]
        r = (I[e[0]] + I[e[1]])
        newe.append(r * .5 if len(fs) == 1 else (r + FM[fs[0]] + FM[fs[1]]) * .25)
    S = sp.vstack(newv + [FM] + newe).tocsr()
    q = []
    for fi, f in enumerate(F):
        k = len(f)
        for i in range(k):
            a, b, c = f[i - 1], f[i], f[(i + 1) % k]
            q.append([b, eid[(min(b, c), max(b, c))], n + fi, eid[(min(a, b), max(a, b))]])
    return S, q
tv = sorted({v for f in G['helper-tights'] for v, _ in f})
loc = {v: i for i, v in enumerate(tv)}
S, q = subdiv([[loc[v] for v, _ in f] for f in G['helper-tights']], len(tv))
S.sum_duplicates()
print('tights', len(tv), '->', S.shape[0], 'nnz', S.nnz)
tv = np.array(tv)
# suaviza os pesos na malha de vestir
A = sp.lil_matrix((len(tv), len(tv)))
for f in G['helper-tights']:
    c = [loc[v] for v, _ in f]
    for a, b in zip(c, c[1:] + c[:1]): A[a, b] = A[b, a] = 1
A = A.tocsr(); A = sp.diags(1 / np.asarray(A.sum(1)).ravel()) @ A
Wt = W[tv]
for _ in range(5): Wt = .5 * Wt + .5 * (A @ Wt)
put('tg_src', tv, 'uint16'); put('tg_ptr', S.indptr, 'uint32'); put('tg_col', S.indices, 'uint16'); put('tg_val', S.data, 'float32')
put('tg_idx', np.array([[a, b, c, a, c, d] for a, b, c, d in q]), 'uint16')
TW = np.asarray(S @ Wt); TW = np.maximum(TW, 0); putw('tg', TW)

# olhos e cilios auxiliares nao sao usados: entram como proxies
def proxy(name, path, tex=None, size=512, gray=False):
    d = json.load(open(path))
    ref = np.array(d.get('ref_vIdxs') or d['metadata']['ref_vIdxs']); w = np.array(d.get('weights') or d['metadata']['weights'])
    off = np.array(d.get('offsets') or d['metadata']['offsets'])
    f, i, uvs = d['faces'], 0, d['uvs'][0]
    m, src, uv, idx = {}, [], [], []
    while i < len(f):
        t = f[i]; i += 1; k = 4 if t & 1 else 3
        vs = f[i:i + k]; i += k
        if t & 2: i += 1
        ts = [None] * k
        if t & 8: ts = f[i:i + k]; i += k
        if t & 16: i += 1
        if t & 32: i += k
        c = []
        for v, x in zip(vs, ts):
            if (v, x) not in m: m[v, x] = len(src); src.append(v); uv.append(uvs[2 * x:2 * x + 2])
            c.append(m[v, x])
        for j in range(1, k - 1): idx += [c[0], c[j], c[j + 1]]
    src = np.array(src)
    PW = sum(W[ref[:, j]] * w[:, j:j + 1] for j in range(3)); PW = np.maximum(PW, 0) + 1e-9
    put(name + '_ref', ref, 'uint16'); put(name + '_w', w, 'float32'); put(name + '_off', off, 'float32')
    put(name + '_src', src, 'uint16'); put(name + '_uv', np.array(uv), 'float32'); put(name + '_idx', np.array(idx), 'uint16')
    putw(name, PW)
    if tex:
        im = Image.open(tex)
        if gray:
            a = np.asarray(im.convert('RGBA')).astype(float)
            L = a[..., :3] @ [.3, .59, .11]; m_ = a[..., 3] > 128
            L = np.clip(150 * (L / max(L[m_].mean(), 1)) ** .8, 0, 255)
            a[..., :3] = L[..., None]; im = Image.fromarray(a.astype('uint8'), 'RGBA')
        im.save(f'{OUT}/{name}.webp', quality=88)
    print(name, len(src), len(idx) // 3)
H = f'{PX}/hair'
for n in 'short01 short02 short03 short04 bob01 bob02 long01 ponytail01 Braid01 afro01'.split():
    t = [x for x in os.listdir(f'{H}/{n}/textures') if x.endswith('diffuse.png')][0]
    proxy('h_' + n.lower(), f'{H}/{n}/{n}.json', f'{H}/{n}/textures/{t}', gray=True)
for i in (1, 6, 8, 9, 12):
    d = f'{PX}/eyebrows/eyebrow{i:03d}'
    t = [x for x in os.listdir(d + '/textures') if x.endswith('.png')][0]
    proxy(f'b_{i}', f'{d}/eyebrow{i:03d}.json', f'{d}/textures/{t}', gray=True)
d = f'{PX}/eyelashes/'
ln = [x for x in os.listdir(d) if '03' in x][0]
t = [x for x in os.listdir(d + ln + '/textures') if x.endswith('.png')][0]
proxy('lash', f'{d}{ln}/{ln}.json', f'{d}{ln}/textures/{t}')
d = f'{PX}/eyes/Low-Poly'
t = [x for x in os.listdir(d + '/textures') if x.startswith('brown') and 'light' not in x][0]
proxy('eye', f'{d}/Low-Poly.json', f'{d}/textures/{t}')
for n in ('shoes01', 'shoes06'):
    d = f'{PX}/clothes/{n}'
    proxy('s_' + n, f'{d}/{n}.json', f'{d}/textures/{n}_diffuse.png', gray=True)

# ---------- morphs
import glob
T = {}
def tgt(p):
    i, d = [], []
    for l in gzip.open(f'{MP}/targets/{p}.target.gz', 'rt'):
        s = l.split()
        if len(s) == 4 and s[0][0] != '#':
            x = [float(k) for k in s[1:]]
            if any(abs(k) > 5e-4 for k in x): i.append(int(s[0])); d.append(x)
    return i, d
def tgts(p, s):
    if isinstance(p, str): return tgt(p.format(s))
    r = [tgt(q) for q in p]
    return sum((a for a, _ in r), []), sum((b for _, b in r), [])
EXPR = dict(blink=['eye-left-closure', 'eye-right-closure'], grin=['mouth-corner-puller', 'mouth-elevation'])
M = 'macrodetails/'
for gd in ('female', 'male'):
    for m in ('min', 'average', 'max'):
        for w in ('min', 'average', 'max'):
            T[f'{gd[0]}_{m[:3]}_{w[:3]}'] = M + f'universal-{gd}-young-{m}muscle-{w}weight'
    for r in ('african', 'asian', 'caucasian'): T[f'{r[:2]}_{gd[0]}'] = M + f'{r}-{gd}-young'
    for h in ('min', 'max'):
        T[f'{gd[0]}_h{h}'] = M + f'height/{gd}-young-averagemuscle-averageweight-{h}height'
    T[f'{gd[0]}_ideal'] = M + f'proportions/{gd}-young-averagemuscle-averageweight-idealproportions'
for c in ('min', 'max'): T[f'cup{c}'] = f'breast/female-young-averagemuscle-averageweight-{c}cup-averagefirmness'
pair = dict(
    bust='torso/measure-bust-circ', waist='torso/measure-waist-circ', hips='torso/measure-hips-circ', shoulder='torso/measure-shoulder-dist',
    thigh='legs/measure-thigh-circ', calf='legs/measure-calf-circ', arm='arms/measure-upperarm-circ', butt='buttocks/buttocks-volume',
    belly='stomach/stomach-tone', neckw='neck/measure-neck-circ', neckh='neck/measure-neck-height',
    age='head/head-age', headfat='head/head-fat', headw='head/head-scale-horiz', headh='head/head-scale-vert',
    nosew='nose/nose-scale-horiz', noseh='nose/nose-scale-vert', nosed='nose/nose-scale-depth', nosehump='nose/nose-hump', nosetip='nose/nose-point-width', noseflare='nose/nose-flaring',
    mouthw='mouth/mouth-scale-horiz', lipup='mouth/mouth-upperlip-volume', liplow='mouth/mouth-lowerlip-volume', liph='mouth/mouth-scale-vert',
    chinw='chin/chin-width', chinh='chin/chin-height', chinp='chin/chin-prominent', jaw='chin/chin-bones', forehead='forehead/forehead-scale-vert')
for k, p in pair.items():
    for s in ('decr', 'incr'): T[f'{k}-{s}'] = f'{p}-{s}'
for k in ('head-oval', 'head-round', 'head-square', 'head-rectangular', 'head-triangular', 'head-invertedtriangular', 'head-diamond'): T[k] = 'head/' + k
for k, a, b in (('nosepoint', 'nose/nose-point-down', 'nose/nose-point-up'), ('smile', 'mouth/mouth-angles-down', 'mouth/mouth-angles-up'),
                ('browang', 'eyebrows/eyebrows-angle-down', 'eyebrows/eyebrows-angle-up'), ('browh', 'eyebrows/eyebrows-trans-down', 'eyebrows/eyebrows-trans-up')):
    T[k + '-decr'], T[k + '-incr'] = a, b
U = 'expression/units/caucasian/'
for k, f in (('blink', '{}-eye-slit'), ('grin', 'mouth-corner-puller')):
    fs = [x[:-10] for x in sorted(os.listdir(f'{MP}/targets/{U}')) if x[:-10] in EXPR[k]]
    T['x_' + k] = [U + x for x in fs]
two = dict(eyesize=('eyes/{}-eye-scale-decr', 'eyes/{}-eye-scale-incr'), eyedist=('eyes/{}-eye-trans-in', 'eyes/{}-eye-trans-out'),
           eyeang=('eyes/{}-eye-corner1-down', 'eyes/{}-eye-corner1-up'), eyeopen=('eyes/{}-eye-height2-decr', 'eyes/{}-eye-height2-incr'),
           epic=('eyes/{}-eye-epicanthus-out', 'eyes/{}-eye-epicanthus-in'), cheekbone=('cheek/{}-cheek-bones-decr', 'cheek/{}-cheek-bones-incr'),
           cheekvol=('cheek/{}-cheek-volume-decr', 'cheek/{}-cheek-volume-incr'))
for k, (a, b) in two.items(): T[k + '-decr'], T[k + '-incr'] = a, b
U = 'expression/units/caucasian/'
T['x_blink'] = (U + 'eye-left-closure', U + 'eye-right-closure')
T['x_grin'] = (U + 'mouth-corner-puller',) if os.path.exists(f'{MP}/targets/{U}mouth-corner-puller.target.gz') else (U + 'mouth-elevation',)
ti, td, tm = [], [], {}
for k, p in T.items():
    acc = {}
    for s in (['l', 'r'] if '{}' in p and not isinstance(p, list) else ['']):
        for i, d in zip(*tgts(p, s)): acc[i] = np.array(d) + acc.get(i, 0)
    if not acc: print('morph vazio, ignorado:', k); continue
    i = np.array(sorted(acc)); d = np.array([acc[j] for j in i])
    if not len(i): print('vazio', k); continue
    if '-' in k:
        # morphs de detalhe so precisam do que e desenhado
        keep = np.abs(d).max(1) > 1.5e-3; i, d = i[keep], d[keep]
    if not len(i): print('morph vazio', k); continue
    sc = np.abs(d).max() / 32767
    tm[k] = [len(ti), len(i), float(sc)]
    ti += i.tolist(); td += np.round(d / sc).astype(int).tolist()
put('t_i', np.diff(np.array(ti), prepend=0) & 0xffff, 'uint16')
put('t_d', np.array(td).T, 'int16')   # planar comprime melhor
lip = np.zeros(N)
for k in ('lipup-incr', 'liplow-incr'):
    o, n, s = tm[k]; lip[np.array(ti[o:o + n])] = np.maximum(lip[np.array(ti[o:o + n])], np.abs(np.array(td[o:o + n]) * s).max(1))
put('lip', np.clip(lip / lip.max() * 255, 0, 255), 'uint8')

head = json.dumps(dict(n=N, bones=bones, targets=tm, bufs=meta)).encode()
head += b' ' * (-len(head) % 4)
raw = np.uint32(len(head)).tobytes() + head + b''.join(blobs)
z = gzip.compress(raw, 9)
open(f'{OUT}/corpo.bin', 'wb').write(z)
print('corpo.bin', len(raw), '->', len(z))

# ---------- pele: vira mapa de detalhe neutro; o tronco fica liso (nunca aparece sem roupa de baixo)
im = np.asarray(Image.open(f'{SK}/young_caucasian_female/textures/young_lightskinned_female_diffuse.png').convert('RGB')).astype(float)
from PIL import ImageDraw, ImageFilter
mask = Image.new('L', (512, 512)); dr = ImageDraw.Draw(mask)
hipy = joint['Hips'][1]; 
for f in bodyfaces:
    c = V[[v for v, _ in f]].mean(0)
    if abs(c[0]) < 1.9 and hipy - 2.2 < c[1] < joint['Neck'][1] - .9 : dr.polygon([(VT[t][0] * 512, (1 - VT[t][1]) * 512) for _, t in f], fill=255, outline=255)
m = np.asarray(mask.filter(ImageFilter.GaussianBlur(3))).astype(float)[..., None] / 255
skin = np.median(im[np.asarray(mask) > 128], 0)
im = im * (1 - m) + skin * m
det = np.clip(im / skin * 200, 0, 255).astype('uint8')
Image.fromarray(det).save(f'{OUT}/pele.webp', quality=92)
print('pele', skin)
