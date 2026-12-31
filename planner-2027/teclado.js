'use strict';
/* Teclado do próprio app, preso embaixo da tela. O Safari antigo às vezes não abre o do iPad quando o app roda pelo ícone: se em 0,9 s ele não veio, este aparece. */
const Teclado = (() => {
  const css = `#kb{position:fixed;left:0;right:0;bottom:0;z-index:90;margin:0;padding:8px max(6px,calc(50vw - 460px)) max(8px,env(safe-area-inset-bottom));background:#d9d5cc;color:#2b2926;box-shadow:0 -1px 0 #0002;display:grid;gap:6px;touch-action:none;-webkit-user-select:none;user-select:none;font:400 20px/1 -apple-system,"Segoe UI",sans-serif;text-align:center}
#kb[hidden]{display:none}#kb div{display:flex;gap:6px;justify-content:center}#kb button{all:unset;box-sizing:border-box;flex:1 1 0;min-width:0;max-width:88px;height:clamp(36px,6.2vh,52px);line-height:clamp(36px,6.2vh,52px);text-align:center;border-radius:7px;background:#faf8f4;box-shadow:0 1px 0 #0003;cursor:pointer;overflow:hidden;white-space:nowrap}
#kb button.on,#kb button:active{background:#2b2926;color:#faf8f4}#kb button.w{flex:1.6 1 auto;max-width:150px;font-size:16px;background:#c4bfb4}#kb button.go{background:#2b2926;color:#faf8f4}#kb button.sp{flex-grow:4;max-width:none}#kb.num div{max-width:360px;width:100%;margin:0 auto}#kb.num button{max-width:none}`;
  const texty = e => !!e?.matches?.('textarea,input:not([type]),input[type=text],input[type=email],input[type=tel],input[type=search]') && !e.readOnly && !e.disabled, vv = window.visualViewport;
  const numeric = e => e.inputMode === 'numeric' || e.getAttribute('inputmode') === 'numeric' || e.type === 'tel';
  let box = null, el = null, cap = false, mode = 'abc', timer = 0, no = false; const api = { h: 0 };
  const tell = () => { api.h = box && !box.hidden ? box.offsetHeight : 0; document.documentElement.style.setProperty('--kb', api.h + 'px'); document.documentElement.classList.toggle('kb', api.h > 0); dispatchEvent(new Event('teclado')); };
  function type(v) {
    if (!el) return; let a, b; try { a = el.selectionStart; b = el.selectionEnd; } catch {} const s = el.value, free = a == null; if (free) a = b = s.length;   // campo de e-mail não diz onde está o cursor
    if (v === null) { if (a === b) a = Math.max(0, a - (/[\uDC00-\uDFFF]/.test(s[a - 1]) ? 2 : 1)); v = ''; } else if (el.maxLength >= 0 && s.length - (b - a) + v.length > el.maxLength) return;
    el.value = s.slice(0, a) + v + s.slice(b); if (!free) try { el.setSelectionRange(a + v.length, a + v.length); } catch {} el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function enter() { if (el.tagName === 'TEXTAREA') return type('\n'); const f = el.form, b = f && [...f.querySelectorAll('button')].find(b => b.type === 'submit' && !b.disabled); if (f && f.querySelectorAll('input').length < 2 && b) b.click(); else if (f) { const q = [...f.querySelectorAll('input')].filter(texty), n = q[q.indexOf(el) + 1]; if (n) { n.focus(); el = n; draw(); } else hide(); } else hide(); }
  function draw() {
    const num = numeric(el), mail = el.type === 'email', up = c => cap ? c.toUpperCase() : c; box.className = num ? 'num' : ''; box.replaceChildren();
    const ABC = ['1234567890', 'qwertyuiop', mail ? 'asdfghjkl' : 'asdfghjklç', '⇧zxcvbnm⌫'], ACC = ['1234567890', 'áàâãéêíóôõ', 'úüç.,;:!?', '-_/()@#&+%⌫'], rows = num ? ['123', '456', '789', '×0⌫'] : (mode === 'abc' ? ABC : ACC).map(r => r);
    const key = (row, label, fn, cls = '', aria) => { const k = document.createElement('button'); k.type = 'button'; k.tabIndex = -1; k.textContent = label; k.className = cls; if (aria) k.setAttribute('aria-label', aria); k.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); down = false; if (!used) keep(true); fn(); }; row.append(k); };
    for (const r of rows) { const d = document.createElement('div'); for (const c of r) c === '⌫' ? key(d, '⌫', () => type(null), 'w', 'Apagar') : c === '⇧' ? key(d, '⇧', () => { cap = !cap; draw(); }, 'w' + (cap ? ' on' : ''), 'Maiúscula') : c === '×' ? key(d, 'Fechar', () => { no = true; hide(); }, 'w') : key(d, up(c), () => { type(up(c)); if (cap) { cap = false; draw(); } }); box.append(d); }
    if (!num) { const d = document.createElement('div'); key(d, 'Fechar', () => { no = true; hide(); }, 'w'); if (mail) { for (const c of ['@', '.', '_', '-']) key(d, c, () => type(c)); const w = innerWidth < 640 ? document.createElement('div') : d; for (const c of ['@gmail.com', '@hotmail.com']) key(w, c, () => type(c), 'w'); if (w !== d) box.append(w); } else { key(d, mode === 'abc' ? 'áê ?!' : 'abc', () => { mode = mode === 'abc' ? 'acc' : 'abc'; draw(); }, 'w'); key(d, 'espaço', () => type(' '), 'sp'); for (const c of [',', '.']) key(d, c, () => type(c)); } key(d, el.tagName === 'TEXTAREA' ? 'Enter' : 'OK', enter, 'w go'); box.append(d); }
    tell();
  }
  function show(e) {
    if (!texty(e)) return; no = false; if (!box) { const s = document.createElement('style'); s.textContent = css; document.head.append(s); box = document.createElement('div'); box.id = 'kb'; for (const n of ['touchstart', 'mousedown', 'pointerdown', 'click']) box.addEventListener(n, x => { if (n !== 'click' && x.cancelable) x.preventDefault(); x.stopPropagation(); }, { passive: false }); }
    el = e; cap = false; mode = 'abc'; const home = e.closest('dialog[open]') || document.body; if (box.parentNode !== home) home.append(box); box.hidden = false; draw(); if (document.activeElement !== e) e.focus({ preventScroll: true }); if (e.tagName !== 'TEXTAREA') e.scrollIntoView({ block: 'center' });
  }
  function hide() { clearTimeout(timer); if (!box || box.hidden) return; box.hidden = true; tell(); }
  const small = () => vv && vv.scale < 1.05 && vv.height < innerHeight * .82;                // o teclado do aparelho está aberto
  /* Depois de usado uma vez, abre na hora. Se o teclado do aparelho ou um teclado físico aparecer, este sai da frente. */
  const K = 'bk-teclado'; let used = false, real = false; try { used = !!localStorage.getItem(K); } catch {}
  const keep = v => { used = v; try { v ? localStorage.setItem(K, '1') : localStorage.removeItem(K); } catch {} };
  function want(t) { clearTimeout(timer); if (!texty(t)) return; if (box && !box.hidden) { if (el !== t) show(t); return; } if (no || real || !(used || navigator.standalone === true)) return; timer = setTimeout(() => { if (document.activeElement === t && t.isConnected && !small()) show(t); }, used ? 60 : 900); }
  document.addEventListener('focusin', e => want(e.target));
  document.addEventListener('click', e => { if (e.target === document.activeElement && texty(e.target)) { no = false; want(e.target); } }, true);
  document.addEventListener('keydown', e => { if (e.isTrusted && e.key.length === 1) { real = true; hide(); } }, true);
  let down = false; for (const n of ['pointerdown', 'pointerup', 'pointercancel']) addEventListener(n, () => { down = n === 'pointerdown'; }, true);
  const left = () => setTimeout(() => { if (down) left(); else if (!texty(document.activeElement)) hide(); }, 250);   // só some depois que o dedo sai: a tela não pode mudar no meio de um toque
  document.addEventListener('focusout', () => { no = false; left(); });
  vv?.addEventListener('resize', () => { if (small()) { if (used) keep(false); hide(); } });
  return Object.assign(api, { show, hide, open: () => !!box && !box.hidden });
})();
