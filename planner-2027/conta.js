'use strict';
/* Conta: entra com um código recebido por e-mail (sem senha) e liga o Store à nuvem (Supabase, São Paulo).
   A chave abaixo é a pública: quem protege os dados são as regras do banco, que só deixam cada pessoa ver o que é dela. */
const Conta = (() => {
  const ABERTA = true, KP = 'bk-chave';
  const URL0 = 'https://mfcftauwwrksczahhwpr.supabase.co', KEY = 'sb_publishable_Z5l6ImhQX1eBP6-ZufcWiA_ZJm9xHlw', K = 'bk-conta';
  const read = () => { try { return JSON.parse(localStorage.getItem(K)); } catch { return null; } }, write = s => { try { s ? localStorage.setItem(K, JSON.stringify(s)) : localStorage.removeItem(K); } catch {} };
  const fail = (code, status) => Object.assign(new Error(code), { code, status });
  async function http(path, { method = 'POST', body, token, type, timeout = 25000 } = {}) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), timeout), h = { apikey: KEY }; if (token) h.Authorization = 'Bearer ' + token; if (body !== undefined) h['Content-Type'] = type || 'application/json'; if (type) h['x-upsert'] = 'true';
    try { const r = await fetch(URL0 + path, { method, headers: h, signal: c.signal, body: body === undefined ? undefined : type ? body : JSON.stringify(body) });
      if (!r.ok) { const e = await r.json().catch(() => ({})); throw fail(e.error_code || e.code || 'http', r.status); } return r; }
    catch (e) { throw e.status ? e : fail('offline', 0); } finally { clearTimeout(t); }
  }
  const keep = (j, old) => { const s = { a: j.access_token, r: j.refresh_token, x: Date.now() + j.expires_in * 1000, id: j.user?.id || old?.id, email: j.user?.email || old?.email }; write(s); return s; };
  let going = null;
  const renew = () => going ||= (async () => { const f = async () => { const s = read(); if (!s?.r) throw fail('login', 401); if (s.x > Date.now() + 60000) return s.a;
      try { return keep(await (await http('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: s.r } })).json(), s).a; }
      catch (e) { if (e.status >= 400 && e.status < 500 && e.status !== 429) { write({ id: s.id, email: s.email }); throw fail('login', 401); } throw e; } };
    return navigator.locks ? navigator.locks.request('bk-conta', f) : f(); })().finally(() => { going = null; });
  async function api(path, o = {}) {              // com a sessão da pessoa; renova sozinha quando vence
    let s = read(); if (!s?.r) throw fail('login', 401); const token = s.x > Date.now() + 60000 ? s.a : await renew();
    try { return await http(path, { ...o, token }); } catch (e) { if (e.status !== 401) throw e; s = read(); if (s?.a === token) write({ ...s, x: 0 }); return http(path, { ...o, token: await renew() }); }
  }
  const box = id => `/storage/v1/object/fotos/${read().id}/${id}`;
  const cloud = {                                  // o que o Store usa
    since: async n => (await api(`/rest/v1/pages?select=id,rev,seq,d&seq=gt.${n}&order=seq&limit=40`, { method: 'GET' })).json(),
    save: async (id, rev, base, d) => (await api('/rest/v1/rpc/save_page', { body: { p_id: id, p_rev: rev, p_base: base, p_d: d } })).json(),
    drop: async id => { if (id[0] === 'i') await api(box(id), { method: 'DELETE' }).catch(e => { if (!e.status || e.status >= 500) throw e; }); await api('/rest/v1/rpc/drop_page', { body: { p_id: id } }); },
    putPic: (id, u) => api(box(id), { body: u, type: 'application/octet-stream', timeout: 90000 }),
    getPic: async id => new Uint8Array(await (await api(box(id), { method: 'GET', timeout: 90000 })).arrayBuffer())
  };
  let door = null; const shut = () => { door = null; try { localStorage.removeItem(KP); } catch {} };
  return {
    cloud, on: () => !window.claude && (ABERTA || !!read()?.r), me: read, ready: () => !!read()?.r,
    code: email => http('/auth/v1/otp', { body: { email, create_user: true, data: { privacidade: '2026-12-31' } } }),
    enter: async (email, token) => keep(await (await http('/auth/v1/verify', { body: { type: 'email', email, token } })).json()),
    access: async () => (await (await api('/rest/v1/access?select=trial_until,paid_until', { method: 'GET' })).json())[0],
    /* chave que abre os arquivos das páginas: vem uma vez, com a conta, e fica no aparelho para usar sem internet */
    pageKey: () => door ||= (async () => { let k = null; try { k = localStorage.getItem(KP); } catch {} if (!k) { k = await (await api('/rest/v1/rpc/pagina_chave', { body: {} })).json(); if (!k) throw fail('login', 401); try { localStorage.setItem(KP, k); } catch {} } return crypto.subtle.importKey('raw', Uint8Array.from(atob(k), c => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt']); })().catch(e => { door = null; throw e; }),
    sale: async b => (await api('/functions/v1/comprar', { body: b, timeout: 45000 })).json(),
    leave: async () => { await api('/auth/v1/logout?scope=local').catch(() => {}); shut(); write(null); },
    erase: async () => { await api('/functions/v1/apagar-conta', { body: {}, timeout: 90000 }); shut(); write(null); }
  };
})();
