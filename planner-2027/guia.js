'use strict';
/* Convite para salvar o planner na tela do aparelho. Só aparece no navegador do celular ou tablet; ?guia mostra de qualquer jeito. */
{
const $ = id => document.getElementById(id), box = $('guia'), ua = navigator.userAgent, KEY = 'bk-guia';
const ios = /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, phone = /iPhone|iPod/.test(ua), android = /Android/.test(ua);
const inside = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok|Pinterest|Line\/|LinkedInApp|Twitter|; wv\)/.test(ua), ver = +(ua.match(/Version\/(\d+)/) || [])[1] || 0;
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const I = { share: svg('M12 15V3M8 6.500 12 2.500l4 4M8 10H6v11h12V10h-2'), add: svg('M4 4h16v16H4zM12 8v8M8 12h8'), dots: svg('M5 12h.01M12 12h.01M19 12h.01').replace('<path','<path stroke-width="3.6"'), menu: svg('M12 5h.01M12 12h.01M12 19h.01').replace('<path','<path stroke-width="3.6"'), bars: svg('M4 7h16M4 12h16M4 17h16'), web: svg('M14 4h6v6M20 4l-9 9M18 14v6H4V6h6') };
const app = '<img src="icon-180.png" alt="">', open = [app, 'Toque em <b>Adicionar</b>. Depois é só abrir pelo ícone do BK Planner.'];
/* onde fica o botão em cada navegador: [seta, passos] */
function plan() {
  if (inside) return ['cima', [[I.dots, 'Toque nos <b>três pontinhos</b>, no alto da tela.'], [I.web, 'Escolha <b>Abrir no navegador</b>.'], [app, 'Lá eu te mostro como salvar o planner na sua tela.']]];
  if (ios) { const add = [I.add, 'Desça a lista e toque em <b>Adicionar à Tela de Início</b>.'], side = innerWidth > innerHeight;
    if (/FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo/.test(ua)) return ['', [[I.share, 'Abra o menu do navegador e toque em <b>Compartilhar</b>.'], add, open]];
    if (/CriOS/.test(ua)) return ['cima', [[I.share, 'Toque em <b>Compartilhar</b>, na barra do endereço.'], add, open]];
    if (phone && !side && ver >= 26) return ['baixo-dir', [[I.dots, 'Toque nos <b>três pontinhos</b>, embaixo, e em <b>Compartilhar</b>.'], add, open]];
    if (phone && !side) return ['baixo', [[I.share, 'Toque em <b>Compartilhar</b>, embaixo da tela.'], add, open]];
    return ['cima-ipad', [[I.share, 'Toque em <b>Compartilhar</b>, no alto da tela.'], add, open]]; }
  if (/SamsungBrowser/.test(ua)) return ['baixo-dir', [[I.bars, 'Toque no <b>menu</b>, embaixo da tela.'], [I.add, 'Toque em <b>Adicionar página a</b> e em <b>Tela inicial</b>.'], open]];
  return ['cima', [[I.menu, 'Toque nos <b>três pontinhos</b>, no alto da tela.'], [I.add, 'Toque em <b>Adicionar à tela inicial</b> ou em <b>Instalar app</b>.'], [app, 'Confirme. Depois é só abrir pelo ícone do BK Planner.']]];
}
function draw() { const [to, steps] = plan(); box.dataset.seta = to; $('gdSteps').innerHTML = steps.map(([i, t], n) => `<li><i>${i}</i><span><small>${n + 1}</small> ${t}</span></li>`).join(''); $('gdNote').hidden = !ios || inside; }
let ask = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; $('gdGo').hidden = false; });
const close = () => { try { if ($('gdNo').checked) localStorage.setItem(KEY, 'nao'); } catch {} box.hidden = true; };
$('gdX').onclick = close; $('gdGo').onclick = async () => { const e = ask; ask = null; $('gdGo').hidden = true; if (!e) return; e.prompt(); const r = await e.userChoice.catch(() => 0); if (r?.outcome === 'accepted') close(); };
addEventListener('appinstalled', () => { box.hidden = true; }); addEventListener('resize', () => { if (!box.hidden) draw(); });
let no = false; try { no = localStorage.getItem(KEY) === 'nao'; } catch {}
const saved = navigator.standalone || matchMedia('(display-mode:standalone)').matches || matchMedia('(display-mode:fullscreen)').matches;
if (/[?&]guia\b/.test(location.search) || !window.claude && !saved && !no && !window.bkBack && (ios || android)) { draw(); box.hidden = false; }
}
