'use strict';
const VERSION = '2.7.0';
/* ID de cliente OAuth de Google (tipo "Aplicación web", proyecto "Mi quincena"). Es público: no es una clave secreta.
   Solo funciona desde los orígenes autorizados en Google Cloud (el link de GitHub Pages y localhost:8765). */
const GOOGLE_CLIENT_ID = '495300128454-vp0l6u5gn0tsfm0iu6n8g0m8uj97r966.apps.googleusercontent.com';
/* Tasa de usura para crédito de consumo y ordinario, certificada por la Superfinanciera. Actualizar cada mes. */
const USURA = { mes: 'diciembre de 2026', ea: 29.27 };

{
/* ============================================================ utilidades */
const $ = s => document.getElementById(s);
const fmt = n => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Math.round(n || 0));
const miles = n => n ? new Intl.NumberFormat('es-CO').format(n) : '';
const digits = v => Number(String(v ?? '').replace(/\D/g, '')) || 0;
const signed = v => { v = String(v ?? '').trim(); return digits(v) * (v.startsWith('-') ? -1 : 1); };
const decimal = v => { const x = parseFloat(String(v ?? '').replace(',', '.').replace(/[^\d.]/g, '')); return isFinite(x) ? x : 0; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const hoy = () => iso(new Date());
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const dias = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
const finMes = (y, m) => new Date(y, m + 1, 0).getDate();
const fechaDia = (y, m, d) => new Date(y, m, Math.min(d, finMes(y, m)));
const sumarMeses = (s, n) => { const d = parseD(s); return iso(fechaDia(d.getFullYear(), d.getMonth() + n, d.getDate())); };
const corta = s => { const d = parseD(s); return d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }).replace('.', ''); };
const mem = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const sinTildes = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
const pct = (a, b) => b > 0 ? Math.max(0, Math.min(100, a / b * 100)) : 0;
const EASE = 'cubic-bezier(.16,1,.3,1)', SPRING = 'cubic-bezier(.2,.9,.25,1)';
const POPULARES = ['efectivo', 'nequi', 'ahorros', 'daviplata', 'nu', 'davivienda'];
/* FLIP: lo que cambia de lugar viaja desde donde estaba; lo nuevo aparece creciendo */
function flip(raiz, cambio) {
  const antes = new Map(); raiz.querySelectorAll('[data-flip]').forEach(e => antes.set(e.dataset.flip, e.getBoundingClientRect()));
  cambio(); if (RM) return;
  raiz.querySelectorAll('[data-flip]').forEach(e => {
    const a = antes.get(e.dataset.flip), r = e.getBoundingClientRect();
    if (!a) { e.animate([{ opacity: 0, transform: 'scale(.7)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 420, easing: SPRING }); return; }
    /* se mueve de centro a centro y crece parejo (misma escala a lo ancho y a lo alto),
       así las esquinas redondeadas y el texto nunca se deforman */
    const dx = (a.left + a.width / 2) - (r.left + r.width / 2), dy = (a.top + a.height / 2) - (r.top + r.height / 2);
    const s = Math.max(.35, Math.min(1, a.width / (r.width || 1), a.height / (r.height || 1)));
    if (Math.abs(dx) + Math.abs(dy) < 1 && s > .99) return;
    const cambiaTam = s < .95;
    e.animate([{ transform: `translate(${dx}px,${dy}px) scale(${s})`, opacity: cambiaTam ? .55 : 1 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: SPRING });
  });
}
/* entrada en cascada: cada bloque llega un poco después del anterior (máximo 320 ms de espera) */
function entradaEscalonada(els, dir = 1) {
  els.forEach((e, i) => e.animate([{ opacity: 0, transform: `translate(${dir * 28}px, 10px)`, filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 520, delay: Math.min(i * 55, 320), easing: EASE, fill: 'backwards' }));
}
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/* campos de plata: se formatean solos mientras escribes */
document.addEventListener('input', e => {
  const t = e.target; if (!t.classList || !t.classList.contains('money')) return;
  const neg = t.dataset.signed && String(t.value).trim().startsWith('-'), v = digits(t.value);
  t.value = v ? (neg ? '-' : '') + (t.closest('.amt') ? '$ ' : '') + miles(v) : (neg ? '-' : '');
});

/* ============================================================ catálogos */
const CATS = [
  ['comida', 'Comida', '#ff9500'], ['transporte', 'Transporte', '#0a84ff'], ['salidas', 'Salidas', '#ff2d55'],
  ['u', 'Universidad', '#af52de'], ['compras', 'Compras', '#34c759'], ['servicios', 'Servicios', '#5ac8fa'],
  ['suscripciones', 'Suscripciones', '#ff6482'], ['hogar', 'Hogar', '#a2845e'], ['salud', 'Salud', '#00c7be'],
  ['deudas', 'Deudas', '#636366'], ['otros', 'Otros', '#8e8e93']
];
const catName = k => (CATS.find(c => c[0] === k) || [, 'Otros'])[1];
const catColor = k => (CATS.find(c => c[0] === k) || [, , '#8e8e93'])[2];

/* bancos y billeteras. dom: remitentes de sus correos de alertas (solo de estos se leen correos) */
const BANCOS = [
  { id: 'efectivo', n: 'Efectivo', c: '#34c759', dom: [] },
  { id: 'ahorros', n: 'Bancolombia', c: '#fdda24', dom: ['notificacionesbancolombia.com', 'bancolombia.com.co', 'bancolombia.com'] },
  { id: 'nequi', n: 'Nequi', c: '#da0081', dom: ['nequi.com.co'] },
  { id: 'daviplata', n: 'Daviplata', c: '#ed1c27', dom: ['daviplata.com', 'davivienda.com'] },
  { id: 'davivienda', n: 'Davivienda', c: '#e1251b', dom: ['davivienda.com'] },
  { id: 'nu', n: 'Nu', c: '#820ad1', dom: ['nu.com.co'] },
  { id: 'bogota', n: 'Banco de Bogotá', c: '#0b3d91', dom: ['bancodebogota.com.co'] },
  { id: 'bbva', n: 'BBVA', c: '#1464a5', dom: ['bbva.com.co', 'bbva.com'] },
  { id: 'lulo', n: 'Lulo Bank', c: '#9bc400', dom: ['lulobank.com'] },
  { id: 'dale', n: 'Dale!', c: '#ff6b00', dom: ['dale.com.co'] },
  { id: 'cajasocial', n: 'Caja Social', c: '#0067b1', dom: ['bancocajasocial.com'] },
  { id: 'colpatria', n: 'Scotiabank Colpatria', c: '#ec111a', dom: ['scotiabankcolpatria.com'] },
  { id: 'avvillas', n: 'AV Villas', c: '#0055a5', dom: ['bancoavvillas.com.co'] },
  { id: 'popular', n: 'Banco Popular', c: '#00843d', dom: ['bancopopular.com.co'] },
  { id: 'occidente', n: 'Banco de Occidente', c: '#004a98', dom: ['bancodeoccidente.com.co'] },
  { id: 'falabella', n: 'Banco Falabella', c: '#43b02a', dom: ['bancofalabella.com.co'] }
];
const banco = id => BANCOS.find(b => b.id === id);
const AHORRO = 'ahorro';

const TIPOS_CR = [
  ['tarjeta', 'Tarjeta de crédito'], ['consumo', 'Libre inversión'], ['educativo', 'Crédito educativo'],
  ['vehiculo', 'Vehículo'], ['vivienda', 'Vivienda'], ['cuotas', 'Compras a cuotas'], ['personal', 'Préstamo personal']
];
const tipoCrName = k => (TIPOS_CR.find(t => t[0] === k) || [, 'Crédito'])[1];
const ENTIDADES = [...BANCOS.slice(1).map(b => b.n), 'ICETEX', 'Addi', 'Sistecrédito', 'Fondo de empleados', 'Cooperativa', 'Un familiar', 'Un amigo'];

const PRESETS_FIJOS = [
  ['Arriendo', 'hogar'], ['Administración', 'hogar'], ['Luz', 'servicios'], ['Agua', 'servicios'], ['Gas', 'servicios'],
  ['Internet', 'servicios'], ['Plan de celular', 'servicios'], ['Netflix', 'suscripciones'], ['Spotify', 'suscripciones'],
  ['Disney+', 'suscripciones'], ['Max', 'suscripciones'], ['Prime Video', 'suscripciones'], ['YouTube Premium', 'suscripciones'],
  ['iCloud', 'suscripciones'], ['Gimnasio', 'salud'], ['Transporte', 'transporte'], ['Universidad', 'u']
];

/* ============================================================ datos guardados */
const KEY = 'miquincena-v1';
let D = null, cfg = null, movs = [], store = null;

function migrar(d) {
  d = d && typeof d === 'object' ? d : {};
  if (!Array.isArray(d.movs)) d.movs = [];
  if (!d.cfg) d.cfg = null;
  if (d.cfg && !d.cfg.saldos) d.cfg = { ...d.cfg, saldos: { ahorros: d.cfg.monto || 0 } };
  if (!Array.isArray(d.cuentas)) {
    /* datos de la versión 1: las cuatro cuentas fijas */
    d.cuentas = d.cfg ? [['efectivo', 'Efectivo'], ['ahorros', 'Bancolombia'], ['nequi', 'Nequi'], ['nu', 'Nu']].map(([id, n]) => ({ id, n, banco: id })) : [];
  }
  if (!Array.isArray(d.creditos)) d.creditos = [];
  if (!Array.isArray(d.fijos)) d.fijos = [];
  if (!d.perfil) d.perfil = { nombre: '', listo: !!d.cfg };
  if (!d.correo) d.correo = { activo: false, email: '', vistos: [], at: 0 };
  if (d.cfg && !d.cfg.frec) d.cfg.frec = 'quincenal';
  d.v = 2;
  return d;
}
function abrirStore() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { d = null; }
  D = migrar(d); cfg = D.cfg; movs = D.movs;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { toast('No se pudo guardar en el celular'); } };
  return {
    save,
    add(m) { D.movs.push(m); movs = D.movs; save(); render(); },
    del(id) { D.movs = D.movs.filter(m => m.id !== id); movs = D.movs; save(); render(); },
    upd(m) { D.movs = D.movs.map(x => x.id === m.id ? m : x); movs = D.movs; save(); render(); },
    setCfg(c) { D.cfg = c; cfg = c; save(); render(); },
    replace(x) { D = migrar(x); cfg = D.cfg; movs = D.movs; shown = null; prevPor = {}; save(); render(); }
  };
}

/* ============================================================ nombres de cuentas */
const cuentasCash = () => D.cuentas;
const tarjetas = () => D.creditos.filter(c => c.tipo === 'tarjeta');
function cuName(k) {
  if (k === '?') return 'Cuenta tuya';
  if (k === AHORRO) return 'Mis ahorros';
  if (String(k).startsWith('cr:')) { const c = D.creditos.find(x => 'cr:' + x.id === k); return c ? crNombre(c) : 'Tarjeta'; }
  const c = D.cuentas.find(x => x.id === k); if (c) return c.n;
  const b = banco(k); return b ? b.n : 'Cuenta';
}
const cuColor = k => { const c = D.cuentas.find(x => x.id === k); const b = banco(c ? c.banco : k); return b ? b.c : '#8e8e93'; };
const cuDe = m => m.cuenta || 'ahorros';
const crNombre = c => c.nombre || (c.entidad ? (c.tipo === 'tarjeta' ? 'Tarjeta ' : '') + c.entidad : tipoCrName(c.tipo));
const colorDe = k => String(k).startsWith('cr:') ? '#a2a2ab' : k === AHORRO ? '#4f9dff' : cuColor(k);
const chipsCuentas = (lista, sel, attr) => lista.map(([k, n]) => `<button type="button" class="glow" style="--g:${colorDe(k)}" ${attr}="${esc(k)}" aria-pressed="${k === sel}">${esc(n)}</button>`).join('');
const listaCash = () => D.cuentas.map(c => [c.id, c.n]);
const listaCashAh = () => [...listaCash(), [AHORRO, 'Mis ahorros']];
const listaGasto = () => [...listaCash(), ...tarjetas().map(c => ['cr:' + c.id, crNombre(c)])];

/* ============================================================ cálculos de la quincena */
function ciclo() { return cfg ? movs.filter(m => m.ts >= cfg.desde) : []; }
const esTarjetaId = id => { const c = D.creditos.find(x => x.id === id); return !c || c.tipo === 'tarjeta'; };
function calc() {
  const c = ciclo(), h = hoy(); let g = 0, i = 0, a = 0, gh = 0; const por = {};
  for (const x of D.cuentas) por[x.id] = cfg ? (cfg.saldos[x.id] || 0) : 0;
  por[AHORRO] = cfg ? (cfg.ahorro || 0) : 0;
  for (const m of c) {
    const k = cuDe(m);
    if (m.tipo === 'gasto') { g += m.monto; if (por[k] !== undefined) por[k] -= m.monto; if (m.fecha === h) gh += m.monto; }
    else if (m.tipo === 'pago') { if (por[k] !== undefined) por[k] -= m.monto; if (!esTarjetaId(m.credito)) { g += m.monto; if (m.fecha === h) gh += m.monto; } }
    else if (m.tipo === 'ingreso') { i += m.monto; if (por[k] !== undefined) por[k] += m.monto; }
    else if (m.tipo === 'ajuste') { if (k !== AHORRO) a += m.monto; if (por[k] !== undefined) por[k] += m.monto; }
    else if (m.tipo === 'traslado') { if (por[k] !== undefined) por[k] -= m.monto; if (por[m.a] !== undefined) por[m.a] += m.monto; }
  }
  const ini = cfg ? D.cuentas.reduce((t, x) => t + (cfg.saldos[x.id] || 0), 0) : 0;
  return { g, i, a, gh, por, rest: D.cuentas.reduce((t, x) => t + por[x.id], 0), base: ini + i + Math.max(0, a) };
}
function defPago(frec, desde) {
  if (frec === 'variable') return null;
  const d = desde ? parseD(desde) : new Date();
  if (frec === 'mensual') return iso(fechaDia(d.getFullYear(), d.getMonth() + 1, d.getDate()));
  if (d.getDate() < 15) return iso(new Date(d.getFullYear(), d.getMonth(), 15));
  if (d.getDate() < finMes(d.getFullYear(), d.getMonth())) return iso(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  return iso(new Date(d.getFullYear(), d.getMonth() + 1, 15));
}

/* ============================================================ créditos: matemática */
const emDe = ea => Math.pow(1 + (ea || 0) / 100, 1 / 12) - 1;           /* efectiva anual -> mensual vencida */
const eaDe = mv => (Math.pow(1 + (mv || 0) / 100, 12) - 1) * 100;      /* mensual vencida -> efectiva anual */
function cuotaFija(P, ea, n) { if (!(P > 0) || !(n > 0)) return 0; const i = emDe(ea); return i ? P * i / (1 - Math.pow(1 + i, -n)) : P / n; }
function mesesFaltan(P, ea, c) {
  if (!(P > 0)) return 0; if (!(c > 0)) return Infinity;
  const i = emDe(ea); if (!i) return Math.ceil(P / c);
  if (c <= P * i) return Infinity;
  return Math.ceil(-Math.log(1 - P * i / c) / Math.log(1 + i));
}
function deudaDe(cr) {
  let x = cr.deuda || 0;
  for (const m of movs) {
    if (m.ts < (cr.base || 0)) continue;
    if (m.tipo === 'pago' && m.credito === cr.id) x -= (m.capital ?? m.monto);
    if (m.tipo === 'gasto' && m.cuenta === 'cr:' + cr.id) x += m.monto;
  }
  return Math.max(0, Math.round(x));
}
function cuotaDe(cr) {
  if (cr.cuota > 0) return cr.cuota;
  if (cr.tipo === 'tarjeta') return 0;
  const P = deudaDe(cr), rest = (cr.plazo || 0) - (cr.pagadas || 0) - pagosHechos(cr);
  return rest > 0 ? Math.round(cuotaFija(P, cr.ea, rest) + (cr.seguro || 0)) : 0;
}
const pagosHechos = cr => movs.filter(m => m.tipo === 'pago' && m.credito === cr.id && m.ts >= (cr.base || 0)).length;
function infoCredito(cr) {
  const deuda = deudaDe(cr), ea = cr.ea || 0, i = emDe(ea), cuota = cuotaDe(cr), neta = Math.max(0, cuota - (cr.seguro || 0));
  const n = cr.tipo === 'tarjeta' ? null : mesesFaltan(deuda, ea, neta);
  const intereses = n && isFinite(n) ? Math.max(0, neta * n - deuda) : null;
  return { deuda, ea, i, cuota, neta, n, intereses, interesMes: deuda * i, fin: n && isFinite(n) ? sumarMeses(hoy(), n) : null };
}

/* ============================================================ pagos que se vienen */
function ocurrencias(regla, desde, hasta) {
  /* regla: {frec, dia, dia2, mes}. Devuelve fechas iso entre desde y hasta (incluidas) */
  const out = [], a = parseD(desde), b = parseD(hasta);
  for (let y = a.getFullYear(), m = a.getMonth(); new Date(y, m, 1) <= b; m++) {
    if (m > 11) { m = 0; y++; }
    const dd = regla.frec === 'quincenal' ? [regla.dia, regla.dia2] : [regla.dia];
    if (regla.frec === 'anual' && m !== (regla.mes ?? 0)) continue;
    for (const d of dd) { if (!d) continue; const f = fechaDia(y, m, d); if (f >= a && f <= b) out.push(iso(f)); }
  }
  return out.sort();
}
const pagadoFijo = (id, f) => movs.some(m => m.fijo === id && m.periodo === f);
const pagadoCr = (id, f) => movs.some(m => m.credito === id && m.periodo === f);
function proximos(hasta) {
  if (!cfg) return [];
  const desde = iso(new Date(cfg.desde)), h = hoy(), out = [];
  for (const f of D.fijos) for (const x of ocurrencias(f, desde, hasta)) if (!pagadoFijo(f.id, x)) out.push({ k: 'fijo', ref: f, fecha: x, monto: f.monto, nombre: f.nombre, vencido: x < h, auto: f.auto });
  for (const cr of D.creditos) {
    const cuota = cuotaDe(cr); if (!cuota || !cr.diaPago || deudaDe(cr) <= 0) continue;
    for (const x of ocurrencias({ frec: 'mensual', dia: cr.diaPago }, desde, hasta)) if (!pagadoCr(cr.id, x)) out.push({ k: 'cr', ref: cr, fecha: x, monto: cuota, nombre: crNombre(cr), vencido: x < h, auto: cr.auto });
  }
  return out.sort((a, b) => a.fecha < b.fecha ? -1 : 1);
}
/* ingresos variables: no hay fecha de pago, así que se miran los próximos 15 días y el ritmo de gasto */
const VENTANA = 15;
const esVariable = () => !!cfg && cfg.frec === 'variable';
const sumarDias = (s, n) => { const x = parseD(s); x.setDate(x.getDate() + n); return iso(x); };
const limite = () => esVariable() || !cfg.pago ? sumarDias(hoy(), VENTANA) : cfg.pago;
const antesDe = () => esVariable() || !cfg.pago ? `en los próximos ${VENTANA} días` : `antes del ${corta(cfg.pago)}`;
/* cuánto gastas al día en promedio en los últimos 30 días (necesita al menos 5 días de datos) */
function ritmo() {
  const h = hoy(), desde = sumarDias(h, -29);
  const ms = movs.filter(m => m.fecha >= desde && (m.tipo === 'gasto' || (m.tipo === 'pago' && !esTarjetaId(m.credito))));
  if (!ms.length) return 0;
  const primero = ms.reduce((a, m) => m.fecha < a ? m.fecha : a, h), n = dias(primero, h) + 1;
  return n < 5 ? 0 : ms.reduce((t, m) => t + m.monto, 0) / n;
}
const pendientes = () => cfg ? proximos(limite()) : [];
function autoCobros() {
  /* anota solos los pagos fijos y cuotas marcados como "se cobra solo" cuya fecha ya llegó */
  if (!cfg) return 0; let n = 0; const h = hoy();
  for (const p of pendientes()) {
    if (!p.auto || p.fecha > h) continue;
    const ts = Math.max(cfg.desde, parseD(p.fecha).getTime() + 12 * 36e5);
    if (p.k === 'fijo') D.movs.push({ id: nuevoId(), tipo: 'gasto', monto: p.monto, cuenta: p.ref.cuenta || primeraCuenta(), cat: p.ref.cat || 'servicios', nota: p.nombre, fecha: p.fecha, ts, fijo: p.ref.id, periodo: p.fecha, src: 'auto' });
    else D.movs.push(movPago(p.ref, p.monto, p.ref.cuenta || primeraCuenta(), p.fecha, ts, 'auto'));
    n++;
  }
  if (n) { movs = D.movs; store.save(); }
  return n;
}
/* cuenta por defecto para pagos: la que tiene más plata, sin contar efectivo si hay otra */
const primeraCuenta = () => { const k = cfg ? calc().por : {}; const l = D.cuentas.filter(c => c.id !== 'efectivo'); const cands = l.length ? l : D.cuentas; return (cands.slice().sort((a, b) => (k[b.id] || 0) - (k[a.id] || 0))[0] || { id: 'efectivo' }).id; };
function movPago(cr, monto, cuenta, periodo, ts, src) {
  const deuda = deudaDe(cr); let capital = monto, interes = 0, seguro = 0;
  if (cr.tipo !== 'tarjeta') {
    seguro = Math.min(cr.seguro || 0, monto);
    interes = Math.min(monto - seguro, Math.round(deuda * emDe(cr.ea)));
    capital = Math.min(deuda, monto - seguro - interes);
  } else capital = Math.min(monto, deuda || monto);
  const m = { id: nuevoId(), tipo: 'pago', credito: cr.id, monto, capital, interes, cuenta, cat: 'deudas', nota: 'Pago ' + crNombre(cr), fecha: periodo && periodo <= hoy() ? periodo : hoy(), ts: ts || Date.now() };
  if (periodo) m.periodo = periodo; if (src) m.src = src;
  return m;
}

/* ============================================================ pantalla: quincena */
let shown = null, raf = 0, prevPor = {}, prevDash = {}, nuevo = null, vista = 'Quincena';
function animNum(to) {
  const el = $('heroNum'); if (RM || shown === to) { shown = to; el.textContent = fmt(Math.abs(to)); return; }
  const from = shown === null ? 0 : shown; shown = to; cancelAnimationFrame(raf); const t0 = performance.now(), Dur = 700;
  const step = t => { const p = Math.min(1, (t - t0) / Dur), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(Math.abs(from + (to - from) * e)); if (p < 1) raf = requestAnimationFrame(step); };
  raf = requestAnimationFrame(step);
}
function render() {
  if (!D) return;
  if (vista === 'Quincena') renderQuincena();
  if (vista === 'Fijos') renderFijos();
  if (vista === 'Creditos') renderCreditos();
}
function renderQuincena() {
  if (!cfg) {
    shown = null; prevPor = {}; $('heroLbl').textContent = 'Bienvenido'; $('heroNum').textContent = fmt(0); $('heroNum').className = 'big num';
    $('heroDaily').textContent = 'Cuéntanos con qué plata cuentas para empezar.';
    $('heroMas').hidden = true;
    $('heroWarn').innerHTML = '<button type="button" class="start" id="heroStart">Empezar</button>';
    $('heroStart').onclick = () => abrirBienvenida(0);
  } else {
    const k = calc(), vari = esVariable(), d = vari || !cfg.pago ? 0 : dias(hoy(), cfg.pago), dl = Math.max(1, d + 1), pend = pendientes(), porPagar = pend.reduce((t, p) => t + p.monto, 0), libre = k.rest - porPagar;
    $('heroMas').hidden = false;
    $('heroLbl').textContent = k.rest >= 0 ? 'Disponible' : 'Te pasaste por';
    animNum(k.rest); $('heroNum').className = 'big num' + (k.rest < 0 ? ' neg' : '');
    if (vari) { const r = ritmo(), n = r > 0 ? Math.floor(libre / r) : 0; $('heroDaily').innerHTML = libre <= 0 ? (k.rest > 0 ? 'Lo que tienes se va en los pagos que vienen' : 'Sin saldo por ahora') : r > 0 ? `A tu ritmo te alcanza para <b class="num">${n} ${n === 1 ? 'día' : 'días'}</b> · gastas unos ${esc(fmt(r))} al día` : 'Anota tus gastos unos días y te digo para cuánto te alcanza'; }
    else $('heroDaily').innerHTML = libre > 0 ? `<b class="num">${esc(fmt(libre / dl))}</b> al día para gastar · ${dl === 1 ? 'último día' : esc(dl + ' días')}` : (k.rest > 0 ? 'Lo que tienes se va en los pagos que vienen' : 'Sin saldo hasta el pago');
    const c = $('heroCompro');
    if (porPagar > 0) { c.hidden = false; c.innerHTML = `<span>Por pagar ${esc(antesDe())}: <b class="num">${esc(fmt(porPagar))}</b></span><span>Ver</span>`; }
    else c.hidden = true;
    $('heroBar').style.width = (k.base > 0 ? Math.min(100, k.g / k.base * 100) : 0) + '%';
    $('heroGastado').textContent = `Gastado ${fmt(k.g)}`;
    $('heroHoy').textContent = `Hoy ${fmt(k.gh)}`;
    $('heroCtas').innerHTML = D.cuentas.map(x => `<div class="cta"><span>${esc(x.n)}</span><b class="num${k.por[x.id] < 0 ? ' neg' : ''}${prevPor[x.id] !== undefined && prevPor[x.id] !== k.por[x.id] ? ' flash' : ''}">${esc(fmt(k.por[x.id]))}</b></div>`).join('');
    prevPor = { ...k.por };
    $('heroWarn').innerHTML = !vari && d < 0 ? '<p class="aviso">Ya pasó la fecha de pago. Empieza la quincena nueva en Ajustes.</p>' : '';
  }
  renderProximos(); renderCorreoAviso(); renderCats(); renderLista(); renderRevisar(); renderAhorro();
}
$('heroCompro').onclick = () => { const b = $('proxBox'); if (b) b.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); };

function filaPago(p) {
  const h = hoy(), dd = dias(h, p.fecha);
  const cuando = p.vencido ? `Venció el ${corta(p.fecha)}` : dd === 0 ? 'Hoy' : dd === 1 ? 'Mañana' : `${corta(p.fecha)} · en ${dd} días`;
  const col = p.k === 'fijo' ? catColor(p.ref.cat) : catColor('deudas');
  return `<div class="row"><i class="ic" style="background:${col}"></i><div><div class="n">${esc(p.nombre)}</div><div class="s${p.vencido ? ' neg' : dd <= 2 ? ' warn' : ''}">${esc(cuando)}${p.auto ? ' · se cobra solo' : ''}</div></div><div style="display:flex;align-items:center;gap:10px"><span class="v num">${esc(fmt(p.monto))}</span><button type="button" class="mini" data-pagar="${p.k}:${esc(p.ref.id)}:${p.fecha}">Pagar</button></div></div>`;
}
function renderProximos() {
  const b = $('proxBox'); if (!cfg) { b.innerHTML = ''; return; }
  const lista = proximos(limite());
  if (!lista.length) {
    b.innerHTML = (D.fijos.length || D.creditos.length) ? `<h2 class="st">Próximos pagos</h2><div class="box"><p class="empty">Nada pendiente ${esc(antesDe())}.</p></div>` : '';
    return;
  }
  b.innerHTML = `<h2 class="st">${esVariable() ? 'Próximos ' + VENTANA + ' días' : 'Antes del ' + esc(corta(cfg.pago))}</h2><div class="grp">${lista.map(filaPago).join('')}</div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-pagar]'); if (!b) return;
  const [k, id, f] = b.dataset.pagar.split(':');
  if (k === 'fijo') { const fj = D.fijos.find(x => x.id === id); if (fj) abrirPagar({ fijo: fj, periodo: f }); }
  else { const cr = D.creditos.find(x => x.id === id); if (cr) abrirPagar({ cr, periodo: f }); }
});

function renderAhorro() {
  const v = cfg ? calc().por[AHORRO] : 0, meta = cfg && cfg.meta || 0;
  $('ahSec').hidden = !cfg || (!v && !meta && !D.perfil.ahorra);
  $('ahNum').textContent = fmt(v);
  $('ahMeta').textContent = meta ? `Meta ${fmt(meta)} · ${Math.round(pct(Math.max(0, v), meta))}%` : 'Plata guardada aparte, no cuenta como disponible';
  $('ahBarW').hidden = !meta; $('ahBar').style.width = pct(Math.max(0, v), meta) + '%';
}
function renderRevisar() {
  const p = ciclo().filter(m => m.revisar).sort((a, b) => a.ts - b.ts);
  if (!p.length) { $('revisar').innerHTML = ''; return; }
  const m = p[0], entra = m.cuenta === '?', origen = entra ? m.a : m.cuenta;
  const ops = listaCashAh().filter(c => c[0] !== origen).map(([k, n]) => `<button type="button" data-rv="${esc(k)}">${esc(n)}</button>`).join('') + `<button type="button" data-rv="x">${entra ? 'Fue un ingreso' : 'Fue un gasto'}</button>`;
  $('revisar').innerHTML = `<div class="rev" data-id="${esc(m.id)}"><p>${entra ? `Te llegaron <b class="num">${esc(fmt(m.monto))}</b> a ${esc(cuName(m.a))} desde una cuenta tuya. ¿Desde cuál?` : `Pasaste <b class="num">${esc(fmt(m.monto))}</b> de ${esc(cuName(m.cuenta))} a una cuenta tuya. ¿A cuál?`}${p.length > 1 ? ` <span style="color:var(--mute)">(${p.length - 1} más)</span>` : ''}</p><div class="chips">${ops}</div></div>`;
}
$('revisar').addEventListener('click', e => {
  const b = e.target.closest('[data-rv]'); if (!b) return; const id = b.closest('.rev').dataset.id; const m = movs.find(x => x.id === id); if (!m) return;
  const v = b.dataset.rv, n = { ...m, revisar: false };
  if (v === 'x') { if (m.cuenta === '?') { n.tipo = 'ingreso'; n.cuenta = m.a; n.cat = 'ingreso'; n.nota = 'Ingreso'; } else { n.tipo = 'gasto'; n.cat = 'otros'; n.nota = 'Transferencia'; } delete n.a; }
  else if (m.cuenta === '?') { n.cuenta = v; n.nota = 'Desde ' + cuName(v); } else { n.a = v; n.nota = 'A ' + cuName(v); }
  store.upd(n);
});

function renderCats() {
  const s = {};
  for (const m of ciclo()) {
    if (m.tipo === 'gasto') s[m.cat] = (s[m.cat] || 0) + m.monto;
    else if (m.tipo === 'pago' && !esTarjetaId(m.credito)) s.deudas = (s.deudas || 0) + m.monto;
  }
  const arr = Object.entries(s).sort((a, b) => b[1] - a[1]);
  if (!arr.length) { $('catBars').innerHTML = '<p class="empty">Sin gastos todavía. Cuando anotes, aquí ves en qué se va la plata.</p>'; prevDash = {}; return; }
  const tot = arr.reduce((t, x) => t + x[1], 0), R = 82, C = 2 * Math.PI * R, gap = arr.length > 1 ? 3 : 0; let off = 0; const fin = {};
  const segs = arr.map(([k, v]) => { const L = v / tot * C; fin[k] = { L: Math.max(0.5, L - gap), o: -off }; const p = RM ? fin[k] : (prevDash[k] || { L: 0, o: -off }); const c = `<circle data-k="${k}" cx="100" cy="100" r="${R}" fill="none" stroke="${catColor(k)}" stroke-width="18" style="stroke-dasharray:${p.L.toFixed(2)} ${C.toFixed(2)};stroke-dashoffset:${p.o.toFixed(2)}" transform="rotate(-90 100 100)"><title>${esc(catName(k))}: ${esc(fmt(v))}</title></circle>`; off += L; return c; }).join('');
  const t = fmt(tot), fs = t.length > 11 ? 22 : t.length > 9 ? 25 : 28;
  const pc = v => { const p = v / tot * 100; return (p < 1 ? '<1' : Math.round(p)) + '%'; };
  $('catBars').innerHTML = `<div class="dona"><svg viewBox="0 0 200 200" role="img" aria-label="Gastos por categoría, total ${esc(t)}"><circle cx="100" cy="100" r="${R}" fill="none" stroke="var(--fill)" stroke-width="18"/>${segs}<text class="tot" x="100" y="104" text-anchor="middle" font-size="${fs}">${esc(t)}</text><text class="sub" x="100" y="128" text-anchor="middle">gastado</text></svg><div>${arr.map(([k, v]) => `<div class="leg"><span class="nm"><i class="dot" style="background:${catColor(k)}"></i>${esc(catName(k))}</span><b class="num">${esc(fmt(v))}<small>${pc(v)}</small></b></div>`).join('')}</div></div>`;
  const go = () => document.querySelectorAll('#catBars circle[data-k]').forEach(c => { const f = fin[c.dataset.k]; c.style.strokeDasharray = f.L.toFixed(2) + ' ' + C.toFixed(2); c.style.strokeDashoffset = f.o.toFixed(2); });
  requestAnimationFrame(() => requestAnimationFrame(go)); prevDash = fin;
}

function etiquetaDia(f) { const d = dias(f, hoy()); if (d === 0) return 'Hoy'; if (d === 1) return 'Ayer'; const s = parseD(f).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }); return s.charAt(0).toUpperCase() + s.slice(1); }
function renderLista() {
  const c = ciclo().slice().sort((a, b) => b.ts - a.ts);
  if (!c.length) { $('lista').innerHTML = cfg ? '<h2 class="st">Movimientos</h2><div class="box"><p class="empty"><b>Aún no anotas nada</b>Toca + cada vez que gastes o te entre plata. Así el saldo de arriba siempre cuadra.</p></div>' : ''; return; }
  let out = '<h2 class="st">Movimientos</h2>', dia = '', abierto = false;
  for (const m of c) {
    if (m.fecha !== dia) { if (abierto) out += '</div>'; dia = m.fecha; out += `<div class="day">${esc(etiquetaDia(dia))}</div><div class="grp">`; abierto = true; }
    const h = new Date(m.ts).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
    let n, sub, cls = '', val, col;
    if (m.tipo === 'gasto') { n = m.nota || catName(m.cat); sub = (m.nota ? catName(m.cat) + ' · ' : '') + cuName(cuDe(m)) + (m.cuotas > 1 ? ` · ${m.cuotas} cuotas` : ''); val = '−' + fmt(m.monto); col = catColor(m.cat); }
    else if (m.tipo === 'pago') { n = m.nota || 'Pago de crédito'; sub = cuName(cuDe(m)) + (m.interes ? ` · ${fmt(m.interes)} de intereses` : ''); val = '−' + fmt(m.monto); col = catColor('deudas'); }
    else if (m.tipo === 'ingreso') { n = m.nota || 'Ingreso'; sub = cuName(cuDe(m)); cls = ' pos'; val = '+' + fmt(m.monto); col = 'var(--pos)'; }
    else if (m.tipo === 'traslado') { n = cuName(cuDe(m)) + ' → ' + cuName(m.a); sub = m.nota || 'Traslado'; cls = ' tr'; val = fmt(m.monto); col = (m.a === AHORRO || m.cuenta === AHORRO) ? 'var(--acc)' : 'var(--line)'; }
    else { n = 'Ajuste'; sub = cuName(cuDe(m)); cls = m.monto < 0 ? '' : ' pos'; val = (m.monto < 0 ? '−' : '+') + fmt(Math.abs(m.monto)); col = 'var(--line)'; }
    const mail = m.src === 'mail' ? '<svg class="mail" aria-label="Del correo"><use href="#i-mail"/></svg>' : '';
    out += `<div class="mov${m.id === nuevo ? ' new' : ''}" data-id="${esc(m.id)}"><button type="button" class="del" tabindex="-1">Borrar</button><div class="fg"><i class="ic" style="background:${col}"></i><div><div class="n">${esc(n)}</div><div class="s">${mail}${esc(sub + ' · ' + h)}</div></div><div class="v num${cls}">${esc(val)}</div></div></div>`;
  }
  out += '</div><p class="tip">Toca un movimiento para editarlo o deslízalo a la izquierda para borrarlo</p>';
  $('lista').innerHTML = out;
}

/* deslizar para borrar, como en iPhone */
{
  let row = null, x0 = 0, y0 = 0, base = 0, dx = 0, mode = null, open = null, hadOpen = false;
  const W = 90, setX = (r, x) => { r.querySelector('.fg').style.transform = x ? `translateX(${x}px)` : ''; if (x) r.classList.add('abierta'); else setTimeout(() => { if (!r.querySelector('.fg').style.transform) r.classList.remove('abierta'); }, 300); };
  const cerrarFila = () => { if (open) { setX(open, 0); open = null; } };
  const L = $('lista');
  L.addEventListener('pointerdown', e => { const r = e.target.closest('.mov'); if (!r || e.target.closest('.del')) return; hadOpen = !!open; if (open && open !== r) cerrarFila(); row = r; x0 = e.clientX; y0 = e.clientY; base = open === r ? -W : 0; dx = 0; mode = null; });
  L.addEventListener('pointermove', e => { if (!row) return; const mx = e.clientX - x0, my = e.clientY - y0; if (!mode) { if (Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(my)) { mode = 'x'; row.classList.add('drag'); try { row.setPointerCapture(e.pointerId); } catch (_) { } } else if (Math.abs(my) > 8) { row = null; return; } else return; } dx = Math.min(0, Math.max(-W * 1.6, base + mx)); setX(row, dx); });
  const fin = () => { if (!row) return; row.classList.remove('drag'); if (mode === 'x') { if (dx < -W / 2) { setX(row, -W); open = row; } else { setX(row, 0); if (open === row) open = null; } } else if (open === row) { cerrarFila(); } else if (!hadOpen) { abrirEdit(row.dataset.id); } row = null; };
  L.addEventListener('pointerup', fin); L.addEventListener('pointercancel', fin);
  L.addEventListener('click', e => { const d = e.target.closest('.del'); if (!d) return; const r = d.closest('.mov'); const id = r.dataset.id; open = null; r.style.maxHeight = r.offsetHeight + 'px'; requestAnimationFrame(() => { r.classList.add('out'); r.style.maxHeight = '0px'; }); setTimeout(() => store.del(id), RM ? 0 : 280); });
  document.addEventListener('pointerdown', e => { if (open && !e.target.closest('.mov')) cerrarFila(); });
}

/* ============================================================ hojas */
const abrirSheet = id => $(id).classList.add('on');
const cerrarSheets = () => document.querySelectorAll('.sheet.on').forEach(s => s.classList.remove('on'));
const cerrarSheet = id => $(id).classList.remove('on');
document.querySelectorAll('.sheet').forEach(s => s.addEventListener('click', e => { if (e.target === s || e.target.closest('[data-close]')) s.classList.remove('on'); }));
document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarSheets(); });
let lastId = null, toastT = null;
function toast(t, id) { lastId = id || null; $('toastTxt').textContent = t; $('toastUndo').style.display = id ? '' : 'none'; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 4000); }
$('toastUndo').onclick = () => { if (lastId) store.del(lastId); lastId = null; $('toast').classList.remove('on'); };
function segmento(el, valor, lista) { el.style.setProperty('--n', lista.length); el.style.setProperty('--i', Math.max(0, lista.indexOf(valor))); el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.t || b.dataset.f || b.dataset.ah) === valor)); }

/* ============================================================ anotar */
const TIPOS = ['gasto', 'ingreso', 'traslado'];
let tipo = 'gasto', cat = 'comida', cuenta = mem('mq-cuenta') || 'efectivo', destino = 'efectivo', cuotas = 1;
function pintar() {
  if (!listaGasto().some(c => c[0] === cuenta)) cuenta = (D.cuentas[0] || { id: 'efectivo' }).id;
  segmento($('seg'), tipo, TIPOS); $('seg').querySelector('.thumb').style.transform = '';
  const lista = tipo === 'gasto' ? listaGasto() : tipo === 'traslado' ? listaCashAh() : listaCash();
  if (!lista.some(c => c[0] === cuenta)) cuenta = lista[0] ? lista[0][0] : 'efectivo';
  $('cuentaChips').innerHTML = chipsCuentas(lista, cuenta, 'data-cu');
  if (tipo === 'traslado' && destino === cuenta) destino = (listaCashAh().find(c => c[0] !== cuenta) || [''])[0];
  $('destinoChips').innerHTML = chipsCuentas(listaCashAh().filter(c => c[0] !== cuenta), destino, 'data-de');
  $('cats').innerHTML = CATS.filter(c => c[0] !== 'deudas').map(([k, n]) => `<button type="button" data-c="${k}" aria-pressed="${k === cat}">${n}</button>`).join('');
  $('qCuenta').textContent = tipo === 'ingreso' ? 'Entra a' : tipo === 'gasto' ? 'Pagas con' : 'Sale de';
  $('destinoBox').hidden = tipo !== 'traslado';
  $('catBox').hidden = tipo !== 'gasto';
  const tc = tipo === 'gasto' && String(cuenta).startsWith('cr:');
  $('cuotasBox').hidden = !tc;
  if (tc) { $('cuotasChips').innerHTML = [1, 2, 3, 6, 12, 24, 36].map(n => `<button type="button" data-q="${n}" aria-pressed="${n === cuotas}">${n}</button>`).join(''); infoCuotas(); }
  $('btnAnotar').textContent = tipo === 'gasto' ? 'Anotar gasto' : tipo === 'ingreso' ? 'Anotar ingreso' : 'Pasar plata';
}
function infoCuotas() {
  const cr = D.creditos.find(c => 'cr:' + c.id === cuenta), v = digits($('monto').value), el = $('cuotaInfo');
  if (!cr || !v) { el.textContent = ''; return; }
  if (!cr.ea) { el.innerHTML = cuotas > 1 ? `Unos <b>${esc(fmt(v / cuotas))}</b> al mes, más intereses. Pon la tasa de la tarjeta en Créditos para calcularlos.` : 'A una cuota: si pagas el total antes de la fecha límite, normalmente no pagas intereses.'; return; }
  if (cuotas === 1) { el.innerHTML = 'A una cuota: si pagas el total antes de la fecha límite, normalmente no pagas intereses.'; return; }
  const c = cuotaFija(v, cr.ea, cuotas), extra = c * cuotas - v;
  el.innerHTML = `≈ <b>${esc(fmt(c))}</b> al mes. En intereses pagarías unos <b>${esc(fmt(extra))}</b> (${Math.round(extra / v * 100)}% más).`;
}
function setTipo(t) { tipo = t; pintar(); }
let justDragged = false;
$('seg').addEventListener('click', e => { if (justDragged) { justDragged = false; return; } const b = e.target.closest('[data-t]'); if (b) setTipo(b.dataset.t); });
{
  const seg = $('seg'), th = seg.querySelector('.thumb'); let x0 = null, i0 = 0, w = 1, moved = false;
  seg.addEventListener('pointerdown', e => { x0 = e.clientX; i0 = TIPOS.indexOf(tipo); w = (seg.clientWidth - 4) / 3; moved = false; });
  seg.addEventListener('pointermove', e => { if (x0 === null) return; const dx = e.clientX - x0; if (!moved && Math.abs(dx) < 8) return; if (!moved) { try { seg.setPointerCapture(e.pointerId); } catch (_) { } } moved = true; seg.classList.add('drag'); th.style.transform = `translateX(${Math.max(0, Math.min(2 * w, i0 * w + dx))}px)`; });
  seg.addEventListener('pointerup', e => { if (x0 === null) return; seg.classList.remove('drag'); if (moved) { const i = Math.max(0, Math.min(2, Math.round(i0 + (e.clientX - x0) / w))); th.style.transform = ''; setTipo(TIPOS[i]); justDragged = true; setTimeout(() => { justDragged = false; }, 80); } x0 = null; });
  seg.addEventListener('pointercancel', () => { seg.classList.remove('drag'); th.style.transform = ''; x0 = null; });
}
$('cuentaChips').addEventListener('click', e => { const b = e.target.closest('[data-cu]'); if (!b) return; cuenta = b.dataset.cu; if (!cuenta.startsWith('cr:')) mem('mq-cuenta', cuenta); cuotas = 1; pintar(); });
$('destinoChips').addEventListener('click', e => { const b = e.target.closest('[data-de]'); if (!b) return; destino = b.dataset.de; pintar(); });
$('cuotasChips').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (!b) return; cuotas = Number(b.dataset.q); pintar(); });
$('cats').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; cat = b.dataset.c; pintar(); });
$('monto').addEventListener('input', infoCuotas);
$('monto').addEventListener('keydown', e => { if (e.key === 'Enter') anotar(); });
$('nota').addEventListener('keydown', e => { if (e.key === 'Enter') anotar(); });
$('fab').onclick = () => { if (!cfg) { abrirBienvenida(0); return; } $('pegarBox').hidden = true; tipo = 'gasto'; cuotas = 1; if (!RM) $('fab').animate([{ transform: 'none' }, { transform: 'rotate(90deg) scale(.86)' }, { transform: 'none' }], { duration: 420, easing: SPRING }); pintar(); abrirSheet('shAdd'); $('monto').focus(); };

function anotar() {
  if (!cfg) return;
  const v = digits($('monto').value); if (!v) { $('monto').focus(); return; }
  if (tipo === 'traslado' && (!destino || destino === cuenta)) { toast('Escoge dos cuentas distintas'); return; }
  const m = { id: nuevoId(), tipo, monto: v, cuenta, cat: tipo === 'gasto' ? cat : tipo, nota: $('nota').value.trim().slice(0, 60), fecha: hoy(), ts: Date.now() };
  if (tipo === 'traslado') m.a = destino;
  if (tipo === 'gasto' && cuenta.startsWith('cr:') && cuotas > 1) m.cuotas = cuotas;
  const bt = $('btnAnotar'); bt.classList.add('ok'); bt.textContent = 'Listo';
  setTimeout(() => {
    cerrarSheets(); bt.classList.remove('ok');
    nuevo = m.id; store.add(m); setTimeout(() => { nuevo = null; }, 700);
    $('monto').value = ''; $('nota').value = ''; cuotas = 1;
    const k = calc();
    toast(tipo === 'traslado' ? `${fmt(v)} de ${cuName(m.cuenta)} a ${cuName(m.a)}` : m.cuenta.startsWith('cr:') ? `Anotado en ${cuName(m.cuenta)}` : `Te quedan ${fmt(k.rest)}`, m.id);
  }, RM ? 0 : 380);
}
$('btnAnotar').onclick = anotar;

/* ============================================================ pegar alerta del banco (sin Google) */
const BANCO_TXT = [['ahorros', /bancolombia/], ['nequi', /nequi/], ['daviplata', /daviplata/], ['davivienda', /davivienda/], ['nu', /\bnu\b|cuenta nu|tarjeta nu/], ['bogota', /banco de bogota/], ['bbva', /bbva/], ['lulo', /lulo/], ['dale', /\bdale\b/], ['cajasocial', /caja social/], ['colpatria', /colpatria|scotiabank/], ['avvillas', /av villas/], ['popular', /banco popular/], ['occidente', /de occidente/], ['falabella', /falabella/]];
function bancoEnTexto(t) {
  const x = sinTildes(t).toLowerCase();
  for (const [id, re] of BANCO_TXT) if (re.test(x)) { const c = D.cuentas.find(c => (c.banco || c.id) === id); if (c) return c.id; }
  return null;
}
async function pegarAlerta(texto) {
  if (texto == null) { try { texto = await navigator.clipboard.readText(); } catch (e) { texto = null; } }
  if (!texto || !texto.trim()) { $('pegarBox').hidden = false; if (!RM) $('pegarBox').animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE }); $('pegarTxt').focus(); return; }
  $('pegarBox').hidden = true; $('pegarTxt').value = '';
  const p = Alertas.leer(String(texto).slice(0, 600), D.perfil.nombre, D.perfil.cel);
  if (!p) { toast('No entendí ese mensaje. Anótalo a mano.'); return; }
  if (p.sensible) { toast('Ese mensaje trae códigos o datos sensibles: no lo leo.'); return; }
  const hallado = bancoEnTexto(texto), cu = hallado || (D.cuentas.find(c => c.id !== 'efectivo') || D.cuentas[0] || { id: cuenta }).id;
  if (p.tipo === 'pagotc') { const tc = tarjetas()[0]; if (tc) { cerrarSheets(); setTimeout(() => { abrirPagar({ cr: tc }); $('pgMonto').value = '$ ' + miles(p.monto); pintarPagar(); }, 250); return; } p.tipo = 'gasto'; p.cat = 'deudas'; p.nota = 'Pago de tarjeta'; }
  if (p.tipo === 'retiro') { tipo = 'traslado'; cuenta = cu; if (D.cuentas.some(c => c.id === 'efectivo')) destino = 'efectivo'; }
  else if (p.tipo === 'traslado') {
    tipo = 'traslado';
    if (p.cuenta === '?') { destino = cu; cuenta = (listaCashAh().find(c => c[0] !== cu) || [cu])[0]; }
    else { cuenta = cu; const dc = p.a === 'cel' ? cuentaCel() : null; if (dc && dc.id !== cu) destino = dc.id; }
  }
  else if (p.tipo === 'ingreso') { tipo = 'ingreso'; cuenta = cu; }
  else {
    tipo = 'gasto'; cat = p.cat || 'otros'; cuenta = cu;
    if (p.tc) { const nb = sinTildes(cuName(cu)).toLowerCase().split(' ')[0]; const tc = tarjetas().find(c => sinTildes(c.entidad || '').toLowerCase().includes(nb)) || tarjetas()[0]; if (tc) cuenta = 'cr:' + tc.id; }
  }
  cuotas = 1; pintar();
  $('monto').value = '$ ' + miles(p.monto); $('nota').value = p.nota || ''; infoCuotas();
  if (!RM) $('monto').animate([{ transform: 'scale(.82)', opacity: 0, filter: 'blur(8px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }], { duration: 520, easing: SPRING });
  toast(hallado ? 'Listo. Revisa y toca Anotar' : 'No vi el banco: revisa la cuenta y toca Anotar');
}
$('btnPegar').onclick = () => pegarAlerta();
$('pegarLeer').onclick = () => { const t = $('pegarTxt').value; if (t.trim()) pegarAlerta(t); else $('pegarTxt').focus(); };

/* ============================================================ ajustes */
function abrirCfg() {
  if (!cfg) { abrirBienvenida(0); return; }
  const k = calc();
  $('saldosBox').innerHTML = [...D.cuentas.map(c => [c.id, c.id === 'ahorros' ? 'Cuenta Bancolombia' : c.n]), [AHORRO, 'Mis ahorros']].map(([c, full]) => { const v = k.por[c]; return `<div class="pair"><label for="s-${esc(c)}">${esc(full)}</label><input id="s-${esc(c)}" class="money" data-signed="1" inputmode="numeric" autocomplete="off" placeholder="$ 0" value="${v ? esc((v < 0 ? '-' : '') + miles(Math.abs(v))) : ''}"></div>`; }).join('');
  $('cfgMeta').value = cfg.meta ? miles(cfg.meta) : '';
  $('cfgFrec').value = cfg.frec || 'quincenal';
  $('cfgPago').value = cfg.pago && dias(hoy(), cfg.pago) >= 0 ? cfg.pago : (defPago(cfg.frec) || '');
  pintarFrecCfg();
  pintarCfgCuentas(); pintarCorreoCfg();
  $('ver').textContent = 'Versión ' + VERSION;
  abrirSheet('shCfg');
}
function pintarCfgCuentas() {
  $('cfgCuentas').innerHTML = D.cuentas.map(c => `<button type="button" class="glow" aria-pressed="true" style="--g:${cuColor(c.id)}" data-flip="cc-${esc(c.id)}" data-cc="${esc(c.id)}" aria-label="Quitar ${esc(c.n)}">${esc(c.n)}<svg class="x" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></button>`).join('')
    + '<button type="button" class="masMetodo" data-cc="+"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Agregar</button>';
}
$('cfgCuentas').addEventListener('click', e => {
  const b = e.target.closest('[data-cc]'); if (!b) return; const id = b.dataset.cc;
  if (id === '+') {
    abrirMetodos(new Set(D.cuentas.map(c => c.banco || c.id)), x => {
      const nueva = x.id ? { id: x.id, n: x.n, banco: x.id } : { id: 'o' + nuevoId(), n: x.n, banco: 'otro' };
      flip($('cfgCuentas'), () => { D.cuentas.push(nueva); cfg.saldos[nueva.id] = cfg.saldos[nueva.id] || 0; store.save(); render(); pintarCfgCuentas(); });
      toast(`${nueva.n} agregado`);
    });
    return;
  }
  const i = D.cuentas.findIndex(c => c.id === id); if (i < 0) return;
  const c = D.cuentas[i], k = calc();
  if (k.por[c.id]) { toast(`${c.n} todavía tiene ${fmt(k.por[c.id])}. Pásalo a otra cuenta primero.`); return; }
  if (D.cuentas.length === 1) { toast('Necesitas al menos un método de pago'); return; }
  if (!confirm(`¿Quitar ${c.n} de tus métodos de pago?`)) return;
  flip($('cfgCuentas'), () => { D.cuentas.splice(i, 1); store.save(); render(); pintarCfgCuentas(); });
});
const leerSaldos = () => Object.fromEntries([...D.cuentas.map(c => c.id), AHORRO].map(c => [c, signed(($('s-' + c) || {}).value)]));
$('btnAjustes').onclick = () => abrirCfg();
function pintarFrecCfg() { const v = $('cfgFrec').value === 'variable'; $('cfgPagoRow').hidden = v; $('btnNueva').textContent = v ? 'Empezar periodo nuevo' : 'Empezar quincena nueva'; }
$('cfgFrec').onchange = () => { $('cfgPago').value = defPago($('cfgFrec').value) || ''; pintarFrecCfg(); };
$('btnNueva').onclick = () => {
  const vf = $('cfgFrec').value === 'variable', p = vf ? null : $('cfgPago').value; if (!vf && !p) { $('cfgPago').focus(); return; }
  const { [AHORRO]: ahorro, ...s } = leerSaldos();
  store.setCfg({ ...cfg, saldos: s, ahorro, meta: digits($('cfgMeta').value), pago: p, frec: $('cfgFrec').value, desde: Date.now() });
  cerrarSheets(); toast(`Quincena nueva: ${fmt(Object.values(s).reduce((a, b) => a + b, 0))}`);
};
$('btnFecha').onclick = () => { const vf = $('cfgFrec').value === 'variable', p = vf ? null : $('cfgPago').value; if (!vf && !p) return; store.setCfg({ ...cfg, pago: p, frec: $('cfgFrec').value, meta: digits($('cfgMeta').value) }); cerrarSheets(); toast('Cambios guardados'); };
$('btnCuadrar').onclick = () => {
  const k = calc(), s = leerSaldos(); let n = 0;
  for (const c of [...D.cuentas.map(c => c.id), AHORRO]) { const dif = s[c] - k.por[c]; if (dif !== 0) { n++; D.movs.push({ id: nuevoId(), tipo: 'ajuste', monto: dif, cuenta: c, cat: 'ajuste', nota: 'Cuadre con el banco', fecha: hoy(), ts: Date.now() + n }); } }
  movs = D.movs; store.save(); render();
  cerrarSheets(); toast(n ? `${n === 1 ? 'Una cuenta cuadrada' : n + ' cuentas cuadradas'}` : 'Todo estaba cuadrado');
};
$('btnBienvenida').onclick = () => { cerrarSheets(); abrirBienvenida(0, true); };

/* respaldo */
$('btnExport').onclick = async () => {
  const name = `mi-quincena-${hoy()}.json`;
  const blob = new Blob([JSON.stringify({ app: 'mi-quincena', guardado: new Date().toISOString(), ...D, correo: { ...D.correo, vistos: [] } })], { type: 'application/json' });
  try { const file = new File([blob], name, { type: 'application/json' }); if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Respaldo Mi quincena' }); return; } }
  catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast('Respaldo guardado');
};
$('btnImport').onclick = () => $('fileImport').click();
$('fileImport').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const x = JSON.parse(await f.text());
    if (!x || x.app !== 'mi-quincena' || !Array.isArray(x.movs)) throw 0;
    if (cfg && !confirm('Esto reemplaza todo lo que tienes en este celular por el respaldo. ¿Seguir?')) return;
    store.replace(x); cerrarSheets(); cerrarBienvenida(); toast(`Respaldo restaurado: ${x.movs.length} movimientos`);
  } catch (_) { toast('Ese archivo no es un respaldo de Mi quincena'); }
});

/* ============================================================ agregar método de pago (bienvenida y ajustes) */
const BILLETERAS = ['efectivo', 'nequi', 'daviplata', 'dale', 'nu', 'lulo'];
let metodoCb = null, metodoYa = new Set();
function abrirMetodos(ya, cb) { metodoCb = cb; metodoYa = ya; $('mtBuscar').value = ''; pintarMetodos(); abrirSheet('shMetodo'); }
function pintarMetodos() {
  const q = sinTildes($('mtBuscar').value).toLowerCase().trim(), libre = $('mtBuscar').value.trim().slice(0, 30);
  const ok = b => !metodoYa.has(b.id) && sinTildes(b.n).toLowerCase().includes(q);
  const grupo = (t, ids) => { const l = BANCOS.filter(b => ids.includes(b.id) && ok(b)); return l.length ? `<div class="q">${t}</div><div class="chips">${l.map(b => `<button type="button" class="glow" style="--g:${b.c}" data-mt="${b.id}">${esc(b.n)}</button>`).join('')}</div>` : ''; };
  let h = grupo('Billeteras y bancos digitales', BILLETERAS) + grupo('Bancos', BANCOS.map(b => b.id).filter(id => !BILLETERAS.includes(id)));
  if (!h) h = `<p class="empty" style="padding:14px 4px">${q ? 'No está en la lista. Agrégalo con su nombre.' : 'Ya tienes todos. Escribe el nombre de otro arriba.'}</p>`;
  $('mtLista').innerHTML = h;
  $('mtOtro').hidden = !libre; $('mtOtroTxt').textContent = libre ? `Agregar "${libre}"` : '';
}
$('mtBuscar').addEventListener('input', pintarMetodos);
$('mtBuscar').addEventListener('keydown', e => { if (e.key === 'Enter' && $('mtBuscar').value.trim()) $('mtOtro').click(); });
$('mtLista').addEventListener('click', e => { const b = e.target.closest('[data-mt]'); if (!b) return; const x = banco(b.dataset.mt); cerrarSheet('shMetodo'); if (metodoCb) setTimeout(() => metodoCb({ id: x.id, n: x.n }), RM ? 0 : 180); });
$('mtOtro').onclick = () => { const n = $('mtBuscar').value.trim().slice(0, 30); if (!n) return; cerrarSheet('shMetodo'); if (metodoCb) setTimeout(() => metodoCb({ n }), RM ? 0 : 180); };

/* ============================================================ ahorros */
let ahModo = 'in', ahCuenta = 'efectivo';
function pintarAh() {
  segmento($('ahSeg'), ahModo, ['in', 'out']);
  if (!D.cuentas.some(c => c.id === ahCuenta)) ahCuenta = (D.cuentas[0] || {}).id;
  $('ahQ').textContent = ahModo === 'in' ? 'Sale de' : 'Va para';
  $('ahCu').innerHTML = chipsCuentas(listaCash(), ahCuenta, 'data-ahc');
  $('ahOk').textContent = ahModo === 'in' ? 'Guardar en ahorros' : 'Sacar de ahorros';
}
const abrirAh = m => { if (!cfg) { abrirBienvenida(0); return; } ahModo = m; pintarAh(); abrirSheet('shAh'); $('ahMonto').focus(); };
$('ahGuardar').onclick = () => abrirAh('in'); $('ahSacar').onclick = () => abrirAh('out');
$('ahSeg').addEventListener('click', e => { const b = e.target.closest('[data-ah]'); if (b) { ahModo = b.dataset.ah; pintarAh(); } });
$('ahCu').addEventListener('click', e => { const b = e.target.closest('[data-ahc]'); if (b) { ahCuenta = b.dataset.ahc; pintarAh(); } });
$('ahOk').onclick = () => {
  const v = digits($('ahMonto').value); if (!v) { $('ahMonto').focus(); return; }
  const inn = ahModo === 'in', m = { id: nuevoId(), tipo: 'traslado', monto: v, cuenta: inn ? ahCuenta : AHORRO, a: inn ? AHORRO : ahCuenta, cat: 'traslado', nota: $('ahNota').value.trim().slice(0, 60) || (inn ? 'A mis ahorros' : 'De mis ahorros'), fecha: hoy(), ts: Date.now() };
  cerrarSheets(); nuevo = m.id; store.add(m); setTimeout(() => { nuevo = null; }, 700);
  $('ahMonto').value = ''; $('ahNota').value = '';
  toast(`${inn ? 'Guardaste' : 'Sacaste'} ${fmt(v)}. Ahorros: ${fmt(calc().por[AHORRO])}`, m.id);
};

/* ============================================================ editar movimiento */
let ed = null;
function abrirEdit(id) { const m = movs.find(x => x.id === id); if (!m) return; ed = { ...m }; pintarEd(); abrirSheet('shEdit'); }
function pintarEd() {
  const t = ed.tipo;
  $('edTitle').textContent = { gasto: 'Gasto', ingreso: 'Ingreso', traslado: 'Traslado', pago: 'Pago de crédito', ajuste: 'Ajuste' }[t] || 'Editar';
  $('edMonto').value = '$ ' + miles(Math.abs(ed.monto)); $('edNota').value = ed.nota || '';
  $('edDeBox').hidden = t === 'ajuste'; $('edABox').hidden = t !== 'traslado'; $('edCatBox').hidden = t !== 'gasto';
  $('edDeQ').textContent = t === 'ingreso' ? 'Entra a' : t === 'gasto' ? 'Pagas con' : 'Sale de';
  const lista = t === 'traslado' ? listaCashAh() : t === 'gasto' ? listaGasto() : listaCash();
  $('edDe').innerHTML = chipsCuentas(lista, ed.cuenta, 'data-ed-de');
  $('edA').innerHTML = chipsCuentas(listaCashAh(), ed.a, 'data-ed-a');
  $('edCats').innerHTML = CATS.map(([k, n]) => `<button type="button" data-ed-c="${k}" aria-pressed="${k === ed.cat}">${n}</button>`).join('');
  $('edOrigen').textContent = ed.src === 'mail' || ed.src === 'gm' ? 'Lo trajo la app de un correo de tu banco.' : ed.src === 'auto' ? 'Se anotó solo porque está marcado como "se cobra solo".' : '';
}
$('shEdit').addEventListener('click', e => {
  const b = e.target.closest('[data-ed-de],[data-ed-a],[data-ed-c]'); if (!b) return;
  if (b.dataset.edDe) ed.cuenta = b.dataset.edDe; if (b.dataset.edA) ed.a = b.dataset.edA; if (b.dataset.edC) ed.cat = b.dataset.edC;
  ed.nota = $('edNota').value; const v = digits($('edMonto').value); if (v) ed.monto = ed.tipo === 'ajuste' && ed.monto < 0 ? -v : v; pintarEd();
});
$('edGuardar').onclick = () => {
  const v = digits($('edMonto').value); if (!v) { $('edMonto').focus(); return; }
  if (ed.tipo === 'traslado' && ed.a === ed.cuenta) { toast('Escoge dos cuentas distintas'); return; }
  const n = { ...ed, monto: ed.tipo === 'ajuste' && ed.monto < 0 ? -v : v, nota: $('edNota').value.trim().slice(0, 60) };
  if (n.tipo === 'pago') n.capital = Math.max(0, v - (n.interes || 0));
  if (n.tipo === 'traslado' && n.cuenta !== '?' && n.a !== '?') n.revisar = false;
  store.upd(n); cerrarSheets(); toast('Cambios guardados');
};
$('edBorrar').onclick = () => { const id = ed.id; cerrarSheets(); setTimeout(() => store.del(id), RM ? 0 : 250); };

/* ============================================================ pestaña: pagos fijos */
const FRECS = ['mensual', 'quincenal', 'anual'];
const textoFrec = f => f.frec === 'quincenal' ? `Días ${f.dia} y ${f.dia2}` : f.frec === 'anual' ? `Cada año, ${f.dia} de ${MESES[f.mes ?? 0]}` : `Cada mes, el ${f.dia}`;
const mensualDe = f => f.frec === 'quincenal' ? f.monto * 2 : f.frec === 'anual' ? f.monto / 12 : f.monto;
function proximaFecha(regla) { const h = hoy(); return ocurrencias(regla, h, sumarMeses(h, 13))[0]; }
function renderFijos() {
  const L = $('fjLista');
  if (!D.fijos.length) { L.innerHTML = '<div class="box"><p class="empty"><b>No tienes pagos fijos</b>Agrega lo que pagas siempre, como el arriendo, el celular o Netflix. La app te avisa antes de que toque y lo descuenta de lo que puedes gastar.</p><button type="button" class="btn1" data-fj-nuevo>Agregar el primero</button></div>'; return; }
  const arr = D.fijos.slice().sort((a, b) => (proximaFecha(a) || '9') < (proximaFecha(b) || '9') ? -1 : 1);
  const total = D.fijos.reduce((t, f) => t + mensualDe(f), 0);
  L.innerHTML = `<div class="grp">${arr.map(f => { const p = proximaFecha(f); return `<button type="button" class="row" data-fj="${esc(f.id)}"><i class="ic" style="background:${catColor(f.cat)}"></i><div><div class="n">${esc(f.nombre)}</div><div class="s">${esc(textoFrec(f))}${p ? ' · próximo ' + esc(corta(p)) : ''}${f.auto ? ' · se cobra solo' : ''}</div></div><div class="v num">${esc(fmt(f.monto))}</div></button>`; }).join('')}<div class="total"><span>Al mes, más o menos</span><b class="num">${esc(fmt(total))}</b></div></div>`;
}
$('vFijos').addEventListener('click', e => { if (e.target.closest('[data-fj-nuevo]')) abrirFijo(null); const b = e.target.closest('[data-fj]'); if (b) abrirFijo(b.dataset.fj); });
$('fjAdd').onclick = () => abrirFijo(null);
let fj = null;
function abrirFijo(id) {
  const f = id ? D.fijos.find(x => x.id === id) : null;
  fj = f ? { ...f } : { id: nuevoId(), nombre: '', monto: 0, frec: 'mensual', dia: new Date().getDate(), dia2: 0, mes: new Date().getMonth(), cuenta: primeraCuenta(), cat: 'servicios', auto: false, nuevo: true };
  $('fjTitle').textContent = f ? 'Pago fijo' : 'Nuevo pago fijo';
  $('fjNombre').value = fj.nombre; $('fjMonto').value = fj.monto ? miles(fj.monto) : '';
  $('fjDia').value = fj.dia || ''; $('fjDia2').value = fj.dia2 || '';
  $('fjMes').innerHTML = MESES.map((m, i) => `<option value="${i}">${m}</option>`).join(''); $('fjMes').value = fj.mes ?? 0;
  $('fjPresetBox').hidden = !!f; $('fjBorrar').hidden = !f;
  const usados = new Set(D.fijos.map(x => x.nombre.toLowerCase()));
  $('fjPresets').innerHTML = PRESETS_FIJOS.filter(p => !usados.has(p[0].toLowerCase())).map(([n]) => `<button type="button" data-pre="${esc(n)}">${esc(n)}</button>`).join('');
  pintarFijo(); abrirSheet('shFijo'); if (!f) setTimeout(() => $('fjNombre').focus(), 350);
}
function pintarFijo() {
  segmento($('fjFrec'), fj.frec, FRECS);
  $('fjDia2Row').hidden = fj.frec !== 'quincenal'; $('fjMesRow').hidden = fj.frec !== 'anual';
  $('fjDiaLbl').textContent = fj.frec === 'quincenal' ? 'Primer pago, día' : 'Día de pago';
  if (!D.cuentas.some(c => c.id === fj.cuenta) && !String(fj.cuenta).startsWith('cr:')) fj.cuenta = primeraCuenta();
  $('fjCuenta').innerHTML = chipsCuentas(listaGasto(), fj.cuenta, 'data-fjc');
  $('fjCats').innerHTML = CATS.map(([k, n]) => `<button type="button" data-fjk="${k}" aria-pressed="${k === fj.cat}">${n}</button>`).join('');
  $('fjAuto').setAttribute('aria-checked', !!fj.auto);
  document.querySelectorAll('#fjPresets [data-pre]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pre === $('fjNombre').value));
}
$('shFijo').addEventListener('click', e => {
  const t = e.target.closest('[data-f],[data-fjc],[data-fjk],[data-pre],#fjAuto'); if (!t) return;
  if (t.dataset.f) { fj.frec = t.dataset.f; if (fj.frec === 'quincenal' && !digits($('fjDia2').value)) { $('fjDia').value = $('fjDia').value || 15; $('fjDia2').value = 30; } }
  if (t.dataset.fjc) fj.cuenta = t.dataset.fjc;
  if (t.dataset.fjk) fj.cat = t.dataset.fjk;
  if (t.dataset.pre) { $('fjNombre').value = t.dataset.pre; const p = PRESETS_FIJOS.find(x => x[0] === t.dataset.pre); if (p) fj.cat = p[1]; $('fjMonto').focus(); }
  if (t.id === 'fjAuto') fj.auto = !fj.auto;
  pintarFijo();
});
$('fjGuardar').onclick = () => {
  const nombre = $('fjNombre').value.trim().slice(0, 40), monto = digits($('fjMonto').value), dia = Math.min(31, digits($('fjDia').value)), dia2 = Math.min(31, digits($('fjDia2').value));
  if (!nombre) { $('fjNombre').focus(); return; }
  if (!monto) { $('fjMonto').focus(); return; }
  if (!dia) { $('fjDia').focus(); toast('Pon el día del mes en que se paga'); return; }
  if (fj.frec === 'quincenal' && !dia2) { $('fjDia2').focus(); return; }
  const { nuevo: esNuevo, ...f } = { ...fj, nombre, monto, dia, dia2: fj.frec === 'quincenal' ? dia2 : 0, mes: Number($('fjMes').value) };
  const i = D.fijos.findIndex(x => x.id === f.id); if (i >= 0) D.fijos[i] = f; else D.fijos.push(f);
  store.save(); cerrarSheets(); render(); toast(esNuevo ? `${nombre} agregado` : 'Cambios guardados');
};
$('fjBorrar').onclick = () => { if (!confirm(`¿Borrar ${fj.nombre}? Los pagos que ya anotaste se quedan.`)) return; D.fijos = D.fijos.filter(x => x.id !== fj.id); store.save(); cerrarSheets(); render(); toast('Pago fijo borrado'); };

/* ============================================================ pestaña: créditos */
function renderCreditos() {
  const L = $('crLista'), R = $('crResumen');
  $('crConsejos').innerHTML = CONSEJOS.map(([t, d]) => `<li><b>${esc(t)}</b>${esc(d)}</li>`).join('');
  $('usuraNota').textContent = `Tasa de usura de ${USURA.mes}: ${String(USURA.ea).replace('.', ',')}% efectivo anual para consumo (Superfinanciera). Ningún banco puede cobrarte más que eso.`;
  if (!D.creditos.length) {
    R.innerHTML = '';
    L.innerHTML = '<div class="box"><p class="empty"><b>Sin créditos</b>Si tienes tarjeta de crédito, un préstamo, ICETEX o compras a cuotas, agrégalos. La app te dice cuánto debes, cuándo pagas, cuánto se te va en intereses y cómo terminar antes.</p><button type="button" class="btn1" data-cr-nuevo>Agregar un crédito</button></div>';
    return;
  }
  const infos = D.creditos.map(c => [c, infoCredito(c)]), total = infos.reduce((t, [, i]) => t + i.deuda, 0), cuotas = infos.reduce((t, [, i]) => t + i.cuota, 0);
  R.innerHTML = `<div class="resumen" style="margin-top:14px"><div><span>Debes en total</span><b class="num">${esc(fmt(total))}</b></div><div><span>Pagas al mes</span><b class="num">${esc(fmt(cuotas))}</b></div></div>`;
  L.innerHTML = infos.map(([c, i]) => {
    const prox = c.diaPago ? proximaFecha({ frec: 'mensual', dia: c.diaPago }) : null;
    if (c.tipo === 'tarjeta') {
      const uso = pct(i.deuda, c.cupo);
      return `<button type="button" class="cr" data-cr="${esc(c.id)}"><div class="crTop"><span class="n">${esc(crNombre(c))}</span><span class="s">${prox ? 'Pagas el ' + esc(corta(prox)) : 'Tarjeta'}</span></div><div class="crBig num">${esc(fmt(i.deuda))}</div><div class="s">usado${c.cupo ? ' de ' + esc(fmt(c.cupo)) : ''}</div>${c.cupo ? `<div class="crBar"><i class="${uso > 30 ? 'alto' : ''}" style="width:${uso}%"></i></div><div class="crMeta"><span>Disponible ${esc(fmt(Math.max(0, c.cupo - i.deuda)))}</span><span>${Math.round(uso)}% del cupo</span></div>` : ''}</button>`;
    }
    const pag = c.monto > 0 ? pct(c.monto - i.deuda, c.monto) : 0;
    return `<button type="button" class="cr" data-cr="${esc(c.id)}"><div class="crTop"><span class="n">${esc(crNombre(c))}</span><span class="s">${esc(tipoCrName(c.tipo))}</span></div><div class="crBig num">${esc(fmt(i.deuda))}</div><div class="s">${i.cuota ? 'Cuota ' + esc(fmt(i.cuota)) + (prox ? ' · el ' + esc(corta(prox)) : '') : 'Pon la cuota para calcular el resto'}</div>${c.monto > 0 ? `<div class="crBar"><i style="width:${pag}%"></i></div><div class="crMeta"><span>Pagado ${Math.round(pag)}%</span><span>${i.n && isFinite(i.n) ? (i.n === 1 ? 'Última cuota' : 'Faltan ' + i.n + ' cuotas') : ''}</span></div>` : ''}</button>`;
  }).join('');
}
const CONSEJOS = [
  ['Paga el total de la tarjeta', 'Si compras a una cuota y pagas todo antes de la fecha límite, normalmente no te cobran intereses. El pago mínimo sí los genera.'],
  ['Difiere a pocas cuotas', 'Cada cuota de más es un mes más de intereses. Antes de pagar con tarjeta, la app te muestra cuánto te cuesta diferir.'],
  ['Abona a capital', 'En Colombia puedes pagar antes o abonar sin multa en la mayoría de créditos de consumo (Ley 1555 de 2012). Pide que el abono reduzca el plazo: así pagas menos intereses.'],
  ['Usa menos del 30% del cupo', 'Tener la tarjeta casi llena baja tu puntaje en DataCrédito y TransUnion, aunque pagues a tiempo.'],
  ['No te atrases', 'Un atraso se reporta en las centrales de riesgo. Por la Ley 2157 de 2021 el reporte dura el doble del tiempo que estuviste en mora, máximo cuatro años.']
];
$('vCreditos').addEventListener('click', e => { if (e.target.closest('[data-cr-nuevo]')) abrirCr(null); const b = e.target.closest('[data-cr]'); if (b) verCr(b.dataset.cr); });
$('crAdd').onclick = () => abrirCr(null);

/* detalle */
let crAct = null;
function verCr(id) {
  const c = D.creditos.find(x => x.id === id); if (!c) return; crAct = c;
  const i = infoCredito(c), prox = c.diaPago ? proximaFecha({ frec: 'mensual', dia: c.diaPago }) : null;
  let h = '';
  if (c.ea > USURA.ea) h += `<p class="nota-aviso mal">La tasa que pusiste (${c.ea.toFixed(2).replace('.', ',')}% E.A.) está por encima de la usura de ${USURA.mes} (${String(USURA.ea).replace('.', ',')}%). Revisa el dato o reclama a la entidad.</p>`;
  if (c.tipo === 'tarjeta') {
    const uso = pct(i.deuda, c.cupo);
    h += `<div class="stats"><div><span>Usado</span><b class="num">${esc(fmt(i.deuda))}</b></div><div><span>Disponible</span><b class="num">${c.cupo ? esc(fmt(Math.max(0, c.cupo - i.deuda))) : '—'}</b></div>
      <div><span>Fecha de corte</span><b>${c.diaCorte ? 'Día ' + c.diaCorte : '—'}</b></div><div><span>Pago límite</span><b>${prox ? esc(corta(prox)) : '—'}</b></div>
      <div><span>Tasa</span><b>${c.ea ? esc(c.ea.toFixed(2).replace('.', ',')) + '% E.A.' : '—'}</b></div><div><span>Cuota de manejo</span><b class="num">${c.manejo ? esc(fmt(c.manejo)) : '—'}</b></div></div>`;
    if (uso > 30) h += `<p class="nota-aviso">Estás usando el ${Math.round(uso)}% del cupo. Bajarlo de 30% ayuda a tu puntaje en las centrales de riesgo.</p>`;
    if (c.ea && i.deuda) h += `<p class="hint" style="margin:0 4px 12px">Si no pagas el total, los intereses de un mes sobre esta deuda serían de unos <b>${esc(fmt(i.interesMes))}</b>.</p>`;
  } else {
    h += `<div class="stats"><div><span>Debes</span><b class="num">${esc(fmt(i.deuda))}</b></div><div><span>Cuota</span><b class="num">${i.cuota ? esc(fmt(i.cuota)) : '—'}</b></div>
      <div><span>Próximo pago</span><b>${prox ? esc(corta(prox)) : '—'}</b></div><div><span>Tasa</span><b>${c.ea ? esc(c.ea.toFixed(2).replace('.', ',')) + '% E.A.' : c.tipo === 'personal' ? 'Sin intereses' : 'Falta ponerla'}</b></div>
      <div><span>Te faltan</span><b>${i.n === Infinity ? 'No baja' : i.n ? i.n + (i.n === 1 ? ' cuota' : ' cuotas') : '—'}</b></div><div><span>Terminas</span><b>${i.fin ? esc(parseD(i.fin).toLocaleDateString('es-CO', { month: 'short', year: 'numeric' }).replace('.', '')) : '—'}</b></div></div>`;
    if (i.n === Infinity && i.deuda) h += '<p class="nota-aviso mal">Con esa cuota no alcanzas ni a cubrir los intereses del mes: la deuda no baja. Revisa la cuota o la tasa.</p>';
    if (i.intereses) h += `<p class="hint" style="margin:0 4px 0">Si sigues así, pagarás unos <b>${esc(fmt(i.intereses))}</b> más en intereses hasta terminar.</p>`;
    if (i.deuda && i.neta && isFinite(i.n) && c.ea) h += `<div class="sim"><div class="pair" style="border:0;padding:0"><label for="simExtra">Si abonas extra al mes</label><input class="in money" id="simExtra" inputmode="numeric" placeholder="$ 0" autocomplete="off"></div><p id="simRes">Escribe un valor y te digo cuánto antes terminas.</p></div>`;
  }
  const pagos = movs.filter(m => m.tipo === 'pago' && m.credito === c.id).sort((a, b) => b.ts - a.ts).slice(0, 6);
  if (pagos.length) h += `<div class="q">Últimos pagos</div><div class="grp">${pagos.map(m => `<div class="row"><i class="ic" style="background:${catColor('deudas')}"></i><div><div class="n">${esc(corta(m.fecha))}</div><div class="s">${m.interes ? esc(fmt(m.capital)) + ' a capital · ' + esc(fmt(m.interes)) + ' intereses' : 'Desde ' + esc(cuName(m.cuenta))}</div></div><div class="v num">${esc(fmt(m.monto))}</div></div>`).join('')}</div>`;
  $('cvTitle').textContent = crNombre(c); $('cvCuerpo').innerHTML = h;
  const s = $('simExtra');
  if (s) s.addEventListener('input', () => {
    const x = digits(s.value), r = $('simRes'); if (!x) { r.textContent = 'Escribe un valor y te digo cuánto antes terminas.'; return; }
    const n2 = mesesFaltan(i.deuda, c.ea, i.neta + x), int2 = Math.max(0, (i.neta + x) * n2 - i.deuda), menos = i.n - n2, ahorro = Math.max(0, i.intereses - int2);
    r.innerHTML = menos > 0 ? `Terminas <b>${menos} ${menos === 1 ? 'mes' : 'meses'} antes</b> y te ahorras unos <b>${esc(fmt(ahorro))}</b> en intereses.` : 'Con ese abono no alcanzas a quitar una cuota completa.';
  });
  abrirSheet('shCrVer');
}
$('cvEditar').onclick = () => { const id = crAct.id; cerrarSheets(); setTimeout(() => abrirCr(id), 60); };
$('cvPagar').onclick = () => { const c = crAct; cerrarSheets(); setTimeout(() => abrirPagar({ cr: c }), 60); };

/* agregar o editar */
let crEd = null;
const CAMPOS = {
  tarjeta: [['cupo', 'Cupo total', 'money'], ['deuda', 'Lo que debes hoy', 'money'], ['cuota', 'Lo que pagas al mes', 'money', 'Opcional'], ['tasa', 'Tasa de interés', 'tasa'], ['manejo', 'Cuota de manejo', 'money', 'Opcional'], ['diaCorte', 'Día de corte', 'dia'], ['diaPago', 'Día límite de pago', 'dia']],
  prestamo: [['monto', 'Te prestaron', 'money', 'Opcional'], ['deuda', 'Debes hoy', 'money'], ['tasa', 'Tasa de interés', 'tasa'], ['plazo', 'Plazo total (meses)', 'int', 'Opcional'], ['pagadas', 'Cuotas ya pagadas', 'int', 'Opcional'], ['cuota', 'Cuota mensual', 'money', 'La calculo si no la sabes'], ['seguro', 'Seguro incluido en la cuota', 'money', 'Opcional'], ['diaPago', 'Día de pago', 'dia']]
};
function abrirCr(id) {
  const c = id ? D.creditos.find(x => x.id === id) : null;
  crEd = c ? { ...c, deuda: deudaDe(c) } : { id: nuevoId(), tipo: 'tarjeta', entidad: '', nombre: '', tasaTipo: 'EA', nuevo: true, cuenta: primeraCuenta(), auto: false };
  $('crTitle').textContent = c ? 'Editar crédito' : 'Nuevo crédito'; $('crBorrar').hidden = !c;
  $('crEntidad').value = crEd.entidad || ''; $('crNombre').value = crEd.nombre || '';
  $('entidades').innerHTML = ENTIDADES.map(e => `<option value="${esc(e)}">`).join('');
  pintarCr(); abrirSheet('shCr');
}
function leerCamposCr() {
  /* guarda lo escrito antes de volver a pintar */
  document.querySelectorAll('#crCampos [data-campo]').forEach(i => { const k = i.dataset.campo; crEd['_' + k] = i.value; });
}
function pintarCr() {
  $('crTipos').innerHTML = TIPOS_CR.map(([k, n]) => `<button type="button" data-crt="${k}" aria-pressed="${k === crEd.tipo}">${n}</button>`).join('');
  const lista = crEd.tipo === 'tarjeta' ? CAMPOS.tarjeta : CAMPOS.prestamo;
  const valor = k => { if (crEd['_' + k] !== undefined) return crEd['_' + k]; if (k === 'tasa') return crEd.ea ? (crEd.tasaTipo === 'MV' ? (emDe(crEd.ea) * 100).toFixed(2) : crEd.ea.toFixed(2)).replace('.', ',') : ''; const v = crEd[k]; return v ? (['diaCorte', 'diaPago', 'plazo', 'pagadas'].includes(k) ? v : miles(v)) : ''; };
  const fila = ([k, lbl, t, ph]) => {
    if (t === 'tasa') return `<div class="pair"><label for="cf-tasa">${lbl}</label><div style="display:flex;gap:6px;align-items:center"><input class="in" id="cf-tasa" data-campo="tasa" inputmode="decimal" placeholder="${crEd.tipo === 'personal' ? '0' : 'Ej. 24,5'}" value="${esc(valor('tasa'))}" autocomplete="off"><select id="cf-tasaTipo" aria-label="Tipo de tasa" style="width:auto;flex:none"><option value="EA"${crEd.tasaTipo !== 'MV' ? ' selected' : ''}>% E.A.</option><option value="MV"${crEd.tasaTipo === 'MV' ? ' selected' : ''}>% M.V.</option></select></div></div>`;
    return `<div class="pair"><label for="cf-${k}">${lbl}</label><input class="in${t === 'money' ? ' money' : ''}" id="cf-${k}" data-campo="${k}" inputmode="numeric" ${t === 'dia' ? 'maxlength="2" placeholder="1 a 31"' : `placeholder="${esc(ph || (t === 'money' ? '$ 0' : ''))}"`} value="${esc(valor(k))}" autocomplete="off"></div>`;
  };
  let h = `<div class="q">${crEd.tipo === 'tarjeta' ? 'La tarjeta' : 'El crédito'}</div><div class="grpin">${lista.map(fila).join('')}</div>`;
  h += `<p class="hint">La tasa sale en el extracto o en la app del banco. Si dice "M.V." es mensual; "E.A." es anual. ${crEd.tipo === 'educativo' ? 'En ICETEX muchas líneas cobran IPC más unos puntos: pon la tasa total que te muestran.' : ''}</p>`;
  if (crEd.tipo !== 'tarjeta') {
    h += `<div class="q">La cuota sale de</div><div class="chips" id="crCuenta">${chipsCuentas(listaCash(), crEd.cuenta, 'data-crc')}</div>`;
    h += `<div class="grpin" style="margin-top:12px"><div class="pair"><label id="crAutoLbl">Débito automático</label><button type="button" class="sw" id="crAuto" role="switch" aria-checked="${!!crEd.auto}" aria-labelledby="crAutoLbl"></button></div></div><p class="hint">Si te la descuentan sola, la app la anota el día de pago.</p>`;
  } else {
    h += `<div class="q">La pagas desde</div><div class="chips" id="crCuenta">${chipsCuentas(listaCash(), crEd.cuenta, 'data-crc')}</div>`;
  }
  $('crCampos').innerHTML = h;
}
$('shCr').addEventListener('click', e => {
  const t = e.target.closest('[data-crt],[data-crc],#crAuto'); if (!t) return; leerCamposCr();
  if (t.dataset.crt) crEd.tipo = t.dataset.crt;
  if (t.dataset.crc) crEd.cuenta = t.dataset.crc;
  if (t.id === 'crAuto') crEd.auto = !crEd.auto;
  pintarCr();
});
$('shCr').addEventListener('change', e => { if (e.target.id === 'cf-tasaTipo') { crEd.tasaTipo = e.target.value; } });
$('crGuardar').onclick = () => {
  leerCamposCr();
  const g = k => crEd['_' + k], c = { id: crEd.id, tipo: crEd.tipo, entidad: $('crEntidad').value.trim().slice(0, 40), nombre: $('crNombre').value.trim().slice(0, 40), cuenta: crEd.cuenta, auto: !!crEd.auto };
  const tasaTipo = ($('cf-tasaTipo') || {}).value || 'EA', tasa = decimal(g('tasa'));
  c.tasaTipo = tasaTipo; c.ea = tasa ? (tasaTipo === 'MV' ? eaDe(tasa) : tasa) : 0;
  c.deuda = digits(g('deuda')); c.cuota = digits(g('cuota')); c.diaPago = Math.min(31, digits(g('diaPago')));
  if (c.tipo === 'tarjeta') { c.cupo = digits(g('cupo')); c.manejo = digits(g('manejo')); c.diaCorte = Math.min(31, digits(g('diaCorte'))); }
  else { c.monto = digits(g('monto')); c.plazo = digits(g('plazo')); c.pagadas = digits(g('pagadas')); c.seguro = digits(g('seguro')); }
  if (!c.entidad && !c.nombre) { $('crEntidad').focus(); toast('Escribe de qué entidad es'); return; }
  if (c.tipo === 'tarjeta' && !c.cupo && !c.deuda) { $('cf-cupo').focus(); return; }
  if (c.tipo !== 'tarjeta' && !c.deuda) { $('cf-deuda').focus(); toast('Pon cuánto debes hoy'); return; }
  if (c.tipo === 'tarjeta' && c.cupo && c.deuda > c.cupo) { toast('Lo que debes no puede pasar el cupo'); return; }
  const prev = D.creditos.find(x => x.id === c.id);
  /* si la deuda escrita es distinta a la calculada, esa pasa a ser la nueva base (ya incluye los pagos anteriores) */
  if (prev && deudaDe(prev) === c.deuda) { c.deuda = prev.deuda; c.base = prev.base; } else c.base = Date.now();
  const i = D.creditos.findIndex(x => x.id === c.id); if (i >= 0) D.creditos[i] = c; else D.creditos.push(c);
  store.save(); cerrarSheets(); render();
  toast(crEd.nuevo ? `${crNombre(c)} agregado` : 'Cambios guardados');
  if (c.ea > USURA.ea) setTimeout(() => verCr(c.id), 400);
};
$('crBorrar').onclick = () => { if (!confirm(`¿Borrar ${crNombre(crEd)}? Los pagos que ya anotaste se quedan.`)) return; D.creditos = D.creditos.filter(x => x.id !== crEd.id); store.save(); cerrarSheets(); render(); toast('Crédito borrado'); };

/* ============================================================ pagar (cuota de crédito o pago fijo) */
let pg = null;
function abrirPagar(o) {
  pg = { ...o, cuenta: (o.fijo ? o.fijo.cuenta : o.cr.cuenta) || primeraCuenta() };
  if (String(pg.cuenta).startsWith('cr:') && o.cr) pg.cuenta = primeraCuenta();
  const monto = o.fijo ? o.fijo.monto : (cuotaDe(o.cr) || (o.cr.tipo === 'tarjeta' ? deudaDe(o.cr) : 0));
  $('pgTitle').textContent = 'Pagar ' + (o.fijo ? o.fijo.nombre : crNombre(o.cr));
  $('pgMonto').value = monto ? '$ ' + miles(monto) : '';
  pintarPagar(); abrirSheet('shPagar');
}
function pintarPagar() {
  const lista = pg.fijo ? listaGasto() : listaCash();
  $('pgCuenta').innerHTML = chipsCuentas(lista, pg.cuenta, 'data-pgc');
  const v = digits($('pgMonto').value), el = $('pgInfo');
  if (pg.cr && pg.cr.tipo !== 'tarjeta' && v) {
    const deuda = deudaDe(pg.cr), seg = Math.min(pg.cr.seguro || 0, v), int = Math.min(v - seg, Math.round(deuda * emDe(pg.cr.ea))), cap = Math.max(0, v - seg - int);
    el.innerHTML = `De este pago, unos <b>${esc(fmt(cap))}</b> bajan la deuda${int ? ` y <b>${esc(fmt(int))}</b> son intereses` : ''}${seg ? ` y ${esc(fmt(seg))} seguro` : ''}.`;
  } else if (pg.cr && pg.cr.tipo === 'tarjeta' && v) {
    const deuda = deudaDe(pg.cr); el.innerHTML = v >= deuda && deuda ? 'Pagas el total: no te cobran intereses por las compras a una cuota.' : `Te quedarían debiendo <b>${esc(fmt(Math.max(0, deuda - v)))}</b>.`;
  } else el.textContent = '';
}
$('pgCuenta').addEventListener('click', e => { const b = e.target.closest('[data-pgc]'); if (b) { pg.cuenta = b.dataset.pgc; pintarPagar(); } });
$('pgMonto').addEventListener('input', pintarPagar);
$('pgOk').onclick = () => {
  const v = digits($('pgMonto').value); if (!v) { $('pgMonto').focus(); return; }
  let m;
  if (pg.fijo) m = { id: nuevoId(), tipo: 'gasto', monto: v, cuenta: pg.cuenta, cat: pg.fijo.cat || 'servicios', nota: pg.fijo.nombre, fecha: hoy(), ts: Date.now(), fijo: pg.fijo.id, periodo: pg.periodo || hoy() };
  else m = movPago(pg.cr, v, pg.cuenta, pg.periodo || (pg.cr.diaPago ? proximaFecha({ frec: 'mensual', dia: pg.cr.diaPago }) : null));
  if (m.fecha > hoy()) m.fecha = hoy();
  cerrarSheets(); nuevo = m.id; store.add(m); setTimeout(() => { nuevo = null; }, 700);
  toast(`Pagaste ${fmt(v)}`, m.id);
};

/* ============================================================ correo del banco (opcional) */
/* La conexión va a la página de Google y Google devuelve la app con el permiso en la dirección.
   Así funciona también en el iPhone con la app instalada, donde las ventanitas emergentes no pueden avisarle a la app. */
const OAUTH = 'https://accounts.google.com/o/oauth2/v2/auth', SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';
const regreso = () => location.origin + location.pathname.replace(/index\.html$/, '');
const Correo = {
  tok: null, exp: 0,
  listo: () => !!GOOGLE_CLIENT_ID,
  /* el permiso dura una hora y solo vive mientras la app esté abierta (sessionStorage) */
  cargar() { try { const x = JSON.parse(sessionStorage.getItem('mq-tok')); if (x && x.exp > Date.now() + 60000) { this.tok = x.t; this.exp = x.exp; } } catch (e) { } },
  guardar(t, seg) { this.tok = t; this.exp = Date.now() + (seg || 3600) * 1000; try { sessionStorage.setItem('mq-tok', JSON.stringify({ t, exp: this.exp })); } catch (e) { } },
  async token(primera) {
    if (this.tok && Date.now() < this.exp - 60000) return this.tok;
    if (!navigator.onLine) throw new Error('red');
    const state = nuevoId() + nuevoId();
    mem('mq-oauth', JSON.stringify({ state, primera: !!primera, t: Date.now() }));
    const p = new URLSearchParams({ client_id: GOOGLE_CLIENT_ID, redirect_uri: regreso(), response_type: 'token', scope: SCOPE, include_granted_scopes: 'true', state });
    if (primera) p.set('prompt', 'consent');
    if (D.correo.email) p.set('login_hint', D.correo.email);
    location.assign(OAUTH + '?' + p.toString());
    return new Promise(() => { }); /* la app se va a Google; vuelve con volver() */
  },
  /* al abrir: ¿venimos de Google con el permiso? */
  volver() {
    const h = location.hash; if (!/access_token=|error=/.test(h)) return null;
    const q = new URLSearchParams(h.slice(1));
    history.replaceState(null, '', location.pathname + location.search);
    let pend = null; try { pend = JSON.parse(mem('mq-oauth')); } catch (e) { pend = null; }
    try { localStorage.removeItem('mq-oauth'); } catch (e) { }
    if (!pend || q.get('state') !== pend.state || Date.now() - pend.t > 15 * 60000) return { error: 'estado' };
    if (q.get('error')) return { error: q.get('error') };
    if (!String(q.get('scope') || '').includes('gmail.readonly')) return { error: 'permiso' };
    this.guardar(q.get('access_token'), Number(q.get('expires_in')));
    return { ok: true, primera: pend.primera };
  },
  async api(ruta) {
    const r = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/' + ruta, { headers: { Authorization: 'Bearer ' + this.tok } });
    if (r.status === 401) { this.tok = null; try { sessionStorage.removeItem('mq-tok'); } catch (e) { } throw new Error('sesion'); }
    if (!r.ok) throw new Error('http ' + r.status);
    return r.json();
  },
  salir() {
    const t = this.tok; this.tok = null; try { sessionStorage.removeItem('mq-tok'); } catch (e) { }
    if (t) fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(t), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }).catch(() => { });
  }
};
/* la lectura de cada alerta vive en alertas.js (con pruebas en pruebas/alertas.test.js) */
const leerAlerta = texto => Alertas.leer(texto, D.perfil.nombre, D.perfil.cel);
const cuentaCel = () => D.cuentas.find(c => ['nequi', 'daviplata', 'dale'].includes(c.banco || c.id));
function cuentaPorRemitente(from) {
  const dom = (String(from).toLowerCase().match(/@([a-z0-9.-]+)/) || [])[1] || '';
  for (const c of D.cuentas) { const b = banco(c.banco || c.id); if (b && b.dom.some(d => dom === d || dom.endsWith('.' + d))) return c; }
  return null;
}
const dominiosMios = () => [...new Set(D.cuentas.flatMap(c => (banco(c.banco || c.id) || { dom: [] }).dom))];
let leyendo = false;
async function revisarCorreo(primera) {
  if (leyendo || !Correo.listo() || !cfg) return;
  const doms = dominiosMios(); if (!doms.length) { toast('Ninguno de tus métodos de pago manda alertas por correo'); return; }
  leyendo = true; pintarCorreoCfg('Revisando…'); renderCorreoAviso('Revisando tus correos del banco…');
  try {
    await Correo.token(primera);
    if (!D.correo.email) { try { const p = await Correo.api('profile'); D.correo.email = p.emailAddress || ''; } catch (e) { } }
    const desde = Math.max(D.correo.desde || cfg.desde, cfg.desde), d = new Date(desde - 864e5);
    const q = `from:(${doms.join(' OR ')}) after:${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
    const vistos = new Set(D.correo.vistos || []); let ids = [], tok = '', vueltas = 0;
    do { const r = await Correo.api('messages?maxResults=100&q=' + encodeURIComponent(q) + (tok ? '&pageToken=' + tok : '')); ids.push(...(r.messages || []).map(x => x.id)); tok = r.nextPageToken || ''; vueltas++; } while (tok && vueltas < 3);
    let n = 0, ign = 0;
    for (const id of ids) {
      if (vistos.has(id)) continue; vistos.add(id);
      const g = await Correo.api(`messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject`);
      const ts = Number(g.internalDate) || 0; if (!ts || ts < desde) continue;
      const hd = h => ((g.payload && g.payload.headers || []).find(x => x.name.toLowerCase() === h) || {}).value || '';
      const cu = cuentaPorRemitente(hd('from')); if (!cu) continue;
      const p = leerAlerta(hd('subject') + '. ' + (g.snippet || ''));
      if (!p) continue; if (p.sensible) { ign++; continue; }
      const mid = 'ml' + id; if (movs.some(x => x.id === mid)) continue;
      const base = { id: mid, monto: p.monto, fecha: iso(new Date(ts)), ts, src: 'mail', cuenta: cu.id };
      let m = null;
      if (p.tipo === 'gasto') {
        const tc = p.tc ? tarjetas().find(c => sinTildes(c.entidad || '').toLowerCase().includes(sinTildes(cu.n).toLowerCase().split(' ')[0])) : null;
        if (p.tc && !tc) continue; /* compra con una tarjeta de crédito que no tienes registrada */
        m = { ...base, tipo: 'gasto', cat: p.cat, nota: p.nota, cuenta: tc ? 'cr:' + tc.id : cu.id };
      } else if (p.tipo === 'ingreso') m = { ...base, tipo: 'ingreso', cat: 'ingreso', nota: p.nota };
      else if (p.tipo === 'retiro') m = D.cuentas.some(c => c.id === 'efectivo') ? { ...base, tipo: 'traslado', a: 'efectivo', cat: 'traslado', nota: p.nota } : { ...base, tipo: 'gasto', cat: 'otros', nota: p.nota };
      else if (p.tipo === 'traslado' && p.a === 'cel') { const dc = cuentaCel(); m = dc && dc.id !== cu.id ? { ...base, tipo: 'traslado', a: dc.id, cat: 'traslado', nota: 'A ' + dc.n } : { ...base, tipo: 'gasto', cat: 'otros', nota: 'Transferencia a tu celular' }; }
      else if (p.tipo === 'traslado') m = { ...base, tipo: 'traslado', cat: 'traslado', nota: p.nota, cuenta: p.cuenta === '?' ? '?' : cu.id, a: p.cuenta === '?' ? cu.id : '?', revisar: true };
      else if (p.tipo === 'pagotc') { const tc = tarjetas()[0]; if (!tc) continue; m = { ...movPago(tc, p.monto, cu.id), id: mid, fecha: base.fecha, ts, src: 'mail' }; }
      if (m) { D.movs.push(m); n++; }
    }
    D.correo.vistos = [...vistos].slice(-800); D.correo.at = Date.now(); D.correo.activo = true; if (!D.correo.desde) D.correo.desde = cfg.desde;
    movs = D.movs; store.save(); render();
    toast(n ? `Llegaron ${n} ${n === 1 ? 'movimiento' : 'movimientos'} de tus bancos` : 'Tus bancos están al día');
    if (ign) setTimeout(() => toast(`Ignoré ${ign} ${ign === 1 ? 'correo' : 'correos'} con códigos o datos sensibles`), 4200);
  } catch (e) {
    const msg = String(e && e.message || e);
    toast(msg === 'red' ? 'Sin internet: no pude revisar el correo' : /cancel|popup|access_denied/.test(msg) ? 'No se conectó el correo' : 'No pude leer el correo. Intenta otra vez.');
  } finally { leyendo = false; pintarCorreoCfg(); renderCorreoAviso(); }
}
const celFila = () => `<div class="pair"><label for="cfgCel">Tu celular de Nequi o Daviplata</label><input class="in" id="cfgCel" inputmode="tel" maxlength="12" placeholder="Opcional" autocomplete="tel" value="${esc(D.perfil.cel || '')}"></div>`;
function renderCorreoAviso(txt) {
  const el = $('correoAviso'); if (!el) return;
  if (!cfg || !D.correo.activo || !Correo.listo()) { el.innerHTML = ''; return; }
  const viejo = Date.now() - (D.correo.at || 0) > 3 * 36e5;
  if (!txt && !viejo) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="inst"><p>${esc(txt || 'Trae lo que gastaste con tus bancos desde la última vez.')}</p>${txt ? '' : '<button type="button" class="ok" id="correoYa">Revisar</button>'}</div>`;
  const b = $('correoYa'); if (b) b.onclick = () => revisarCorreo(false);
}
function pintarCorreoCfg(estado) {
  const el = $('correoCfg'), info = $('correoInfo');
  if (!Correo.listo()) { el.innerHTML = '<div class="pair"><span>Conexión con el correo</span><span class="s" style="text-align:right">Muy pronto</span></div>'; info.textContent = 'Por ahora anota tus movimientos con el botón +.'; return; }
  if (!D.correo.activo) {
    el.innerHTML = '<div class="pair"><span>Correo del banco</span><button type="button" class="mini" id="cCon">Conectar</button></div>';
    info.textContent = 'Solo lee correos de tus bancos y nunca los que traen códigos, claves o enlaces. No guarda el texto de ningún correo.';
    el.innerHTML += celFila();
  } else {
    el.innerHTML = `<div class="pair"><span>${esc(D.correo.email || 'Conectado')}</span><button type="button" class="mini" id="cYa"${estado ? ' disabled' : ''}>${esc(estado || 'Revisar ahora')}</button></div><div class="pair"><span>Dejar de leer el correo</span><button type="button" class="mini peligro" id="cOff">Desconectar</button></div>`;
    el.innerHTML += celFila();
    info.textContent = D.correo.at ? 'Última revisión: ' + new Date(D.correo.at).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
  }
  const cel = $('cfgCel'); if (cel) cel.onchange = () => { D.perfil.cel = cel.value.replace(/\D/g, '').slice(0, 12); store.save(); };
  const c = $('cCon'), y = $('cYa'), o = $('cOff');
  if (c) c.onclick = () => revisarCorreo(true);
  if (y) y.onclick = () => revisarCorreo(false);
  if (o) o.onclick = () => { Correo.salir(); D.correo = { activo: false, email: '', vistos: [], at: 0 }; store.save(); pintarCorreoCfg(); renderCorreoAviso(); toast('Correo desconectado'); };
}

/* ============================================================ bienvenida */
let OB = null, obPaso = 0, obRepaso = false;
const PASOS = ['hola', 'nombre', 'pagos', 'ahorros', 'creditos', 'fijos', 'pago', 'correo', 'listo'];
function abrirBienvenida(paso, repaso) {
  obRepaso = !!repaso;
  OB = OB || {
    nombre: D.perfil.nombre || '', cel: D.perfil.cel || '',
    pagos: D.cuentas.length ? Object.fromEntries(D.cuentas.map(c => [c.id, { n: c.n, banco: c.banco || c.id, saldo: cfg ? (cfg.saldos[c.id] || 0) : 0 }])) : { efectivo: { n: 'Efectivo', banco: 'efectivo', saldo: 0 } },
    ahorra: cfg ? (cfg.ahorro > 0 ? 'si' : D.perfil.ahorra ? 'si' : 'no') : null, ahorro: cfg ? cfg.ahorro || 0 : 0, meta: cfg ? cfg.meta || 0 : 0,
    tieneCr: D.creditos.length ? 'si' : null, creditos: [], fijos: [], frec: cfg ? cfg.frec : 'quincenal', pago: cfg ? cfg.pago : defPago('quincenal'),
    auto: D.correo.activo ? 'si' : null
  };
  obPaso = paso || 0; $('ob').hidden = false; document.body.style.overflow = 'hidden'; pasoOB(0);
}
function cerrarBienvenida() { $('ob').hidden = true; document.body.style.overflow = ''; OB = null; }
const obDots = () => { $('obDots').innerHTML = PASOS.slice(1, -1).map((_, i) => `<i class="${i === obPaso - 1 ? 'on' : ''}"></i>`).join(''); };
function pasoOB(dir) {
  const b = $('obBody'), f = $('obFoot'), p = PASOS[obPaso];
  b.className = 'obBody';
  $('obAtras').style.visibility = obPaso > 0 && p !== 'listo' ? '' : 'hidden';
  $('obSaltar').style.visibility = ['nombre', 'ahorros', 'creditos', 'fijos', 'correo'].includes(p) ? '' : (p === 'hola' && obRepaso ? '' : 'hidden');
  $('obSaltar').textContent = p === 'hola' ? 'Cerrar' : 'Omitir';
  obDots(); $('obDots').style.visibility = p === 'hola' || p === 'listo' ? 'hidden' : '';
  OBP[p](b, f);
  if (!RM && dir && p !== 'hola') entradaEscalonada([...b.children, ...f.children], dir);
  const t = b.querySelector('h2'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
  $('ob').scrollTop = 0;
}
const sigOB = () => { if (obPaso < PASOS.length - 1) { obPaso++; pasoOB(1); } };
$('obAtras').onclick = () => { if (obPaso > 0) { obPaso--; pasoOB(-1); } };
$('obSaltar').onclick = () => { if (PASOS[obPaso] === 'hola') { cerrarBienvenida(); return; } sigOB(); };
const pie = (txt, ok = true, extra = '') => `<button type="button" class="go" id="obSig"${ok ? '' : ' disabled'}>${txt}</button>${extra}`;
const opcion = (v, sel, t, d) => `<button type="button" data-op="${v}" aria-pressed="${sel === v}"><b>${t}</b><span>${d}</span></button>`;

/* la escena: luces que convergen, anillo con brillo, monedas que suben la cifra y un reposo tranquilo. Para cambiar la animación, cambia escenaHTML, escenaAnimar y los estilos .escena */
const ARCOS = [['a1', 0], ['a2', -228], ['a3', -386]];
const escenaHTML = (cifra, sub, monedas) => {
  const arcos = ARCOS.map(([c, o]) => `<circle class="arco ${c}" cx="100" cy="100" r="82" style="stroke-dashoffset:${o}"/>`).join('');
  return `<div class="escena" aria-hidden="true">${monedas ? '<span class="moneda c1"></span><span class="moneda c2"></span><span class="moneda c3"></span>' : ''}<span class="bola b1"></span><span class="bola b2"></span><span class="bola b3"></span><div class="anillo"><div class="gira"><svg class="respira" viewBox="0 0 200 200"><defs><filter id="obLuz" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter></defs><g transform="rotate(-90 100 100)"><g class="luz" filter="url(#obLuz)">${arcos}</g>${arcos}</g></svg></div></div><div class="chispas"><i class="chispa"></i><i class="chispa"></i><i class="chispa"></i></div><div class="cifra"><div><b class="num" id="obCifra">${cifra}</b><span>${sub}</span></div></div></div>`;
};
/* cuenta de "desde" a "hasta"; si empieza otra cuenta en el mismo elemento, la anterior se corta */
function contar(el, hasta, ms, desde = 0) {
  if (!el) return; if (RM) { el.textContent = fmt(hasta); return; }
  const id = el._ct = (el._ct || 0) + 1, t0 = performance.now();
  const st = t => { if (el._ct !== id) return; const p = ms > 0 ? Math.max(0, Math.min(1, (t - t0) / ms)) : 1, e = 1 - Math.pow(1 - p, 4); el.textContent = fmt(desde + (hasta - desde) * e); if (p < 1 && el.isConnected) requestAnimationFrame(st); }; requestAnimationFrame(st);
}
/* una onda suave que se abre desde el centro, del color que le pasen */
function onda(esc, color) {
  if (!esc.isConnected) return;
  const o = document.createElement('span'); o.className = 'onda'; o.style.borderColor = color; esc.insertBefore(o, esc.querySelector('.cifra'));
  o.animate([{ transform: 'scale(.6)', opacity: .6 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 600, easing: 'ease-out', fill: 'forwards' }).onfinish = () => o.remove();
}
/* chorro de partículas hacia afuera desde el anillo (versión celebración) */
function estallido(esc) {
  if (!esc.isConnected) return;
  const R = esc.offsetWidth * .41, cols = ['#ff9500', '#0a84ff', '#ff2d55', '#ffd60a'];
  for (let i = 0; i < 18; i++) {
    const a = Math.random() * Math.PI * 2, d = R + 60 + Math.random() * 70, s = 4 + Math.random() * 3, p = document.createElement('span');
    p.className = 'part'; p.style.background = cols[i % 4]; p.style.width = p.style.height = s + 'px'; esc.insertBefore(p, esc.querySelector('.cifra'));
    p.animate([{ transform: `translate(${Math.cos(a) * R}px,${Math.sin(a) * R}px) scale(1)`, opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(.3)`, opacity: 0 }], { duration: 700 + Math.random() * 200, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'forwards' }).onfinish = () => p.remove();
  }
}
/* la secuencia de la escena: modo 'hola' trae monedas que suben la cifra, 'listo' estalla en partículas */
function escenaAnimar(esc, modo) {
  if (RM || !esc) return;
  const S = esc.offsetWidth, R = S * .41, tr = (x, y, s) => `translate(${x}px,${y}px) scale(${s})`;
  /* 0-600 ms: tres luces de color curvan hacia el anillo y se apagan en él */
  const ini = [[-.75, -.55], [.8, -.1], [.05, .85]], ang = [66, 201, 301];
  esc.querySelectorAll('.bola').forEach((o, i) => {
    const sx = ini[i][0] * S, sy = ini[i][1] * S, a = ang[i] * Math.PI / 180, ex = R * Math.sin(a), ey = -R * Math.cos(a);
    o.animate([{ transform: tr(sx, sy, .5), opacity: 0 }, { transform: tr(sx * .45 - sy * .3, sy * .45 + sx * .3, 1), opacity: 1, offset: .35 }, { transform: tr(ex, ey, 1), opacity: 1, offset: .75 }, { transform: tr(ex, ey, 2), opacity: 0 }], { duration: 800, delay: i * 70, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' });
  });
  if (modo === 'listo') { setTimeout(() => estallido(esc), 1100); return; }
  /* 1100-2300 ms: tres monedas llegan en curva al centro; cada una suelta una onda y sube la cifra un escalón */
  const cifra = esc.querySelector('.num'), metas = [16000, 32500, 48500], cols = ['#ff9500', '#0a84ff', '#ff2d55'], ini2 = [[-.62, -.8], [.7, -.65], [.1, -.95]];
  esc.querySelectorAll('.moneda').forEach((m, i) => {
    const sx = ini2[i][0] * S, sy = ini2[i][1] * S;
    m.animate([{ transform: tr(sx, sy, .7), opacity: 0 }, { transform: tr(sx * .9, sy * .4, 1), opacity: 1, offset: .3 }, { transform: tr(sx * .3, sy * .1, 1), opacity: 1, offset: .65 }, { transform: tr(0, 0, 0), opacity: 1 }], { duration: 800, delay: 1100 + i * 200, easing: 'cubic-bezier(.35,0,.6,1)', fill: 'both' }).onfinish = () => {
      if (!esc.isConnected) return;
      onda(esc, cols[i]); contar(cifra, metas[i], 420, i ? metas[i - 1] : 0);
      cifra.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 260, easing: EASE });
    };
  });
}
/* título por palabras con máscara, y párrafo y botones que suben después; el estado oculto solo vive en la animación */
function entradaTexto(b, f) {
  b.querySelectorAll('.pal>span').forEach((w, i) => w.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: 700, delay: 900 + i * 70, easing: EASE, fill: 'backwards' }));
  [b.querySelector('p'), ...f.children].filter(Boolean).forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: (e.parentNode === f ? 1000 : 1300) + i * 60, easing: EASE, fill: 'backwards' }));
}

const OBP = {
  hola(b, f) {
    b.innerHTML = escenaHTML(fmt(0), 'para gastar hoy', true) + `<h2 aria-label="Tu quincena, clara."><span aria-hidden="true">${'Tu quincena, clara.'.split(' ').map(w => `<span class="pal"><span>${w}</span></span>`).join(' ')}</span></h2><p>Ve cuánto te queda, cuánto puedes gastar al día, qué pagos se vienen y cuánto debes. Configurarla toma unos dos minutos.</p>`;
    f.innerHTML = pie('Empezar') + (!cfg && ios && standalone ? '<button type="button" class="btn1" id="obPegarDatos">Pegar mis datos de Safari</button>' : '') + (!cfg && ios && !standalone ? '<button type="button" class="btn1" id="obInstalar">Instalar primero (recomendado)</button>' : '') + (cfg ? '' : '<button type="button" class="btn2" id="obRest">Tengo un respaldo</button>');
    const pd = $('obPegarDatos'), oi = $('obInstalar'); if (pd) pd.onclick = () => pegarDatos(); if (oi) oi.onclick = () => abrirInstalar();
    if (RM) contar($('obCifra'), 48500, 0); else { escenaAnimar(b.querySelector('.escena'), 'hola'); entradaTexto(b, f); }
    $('obSig').onclick = sigOB; const r = $('obRest'); if (r) r.onclick = () => $('fileImport').click();
  },
  nombre(b, f) {
    b.innerHTML = `<h2>¿Cómo te llamas?</h2><p>Tu nombre completo sirve para reconocer cuando te pasas plata entre tus propias cuentas. Se queda en este celular.</p><div class="grpin"><div class="pair" style="grid-template-columns:1fr"><input class="in" id="obNom" style="text-align:left" maxlength="50" placeholder="Nombre y apellido" autocomplete="name" value="${esc(OB.nombre)}"></div><div class="pair" style="grid-template-columns:1fr"><input class="in" id="obCel" style="text-align:left" inputmode="tel" maxlength="12" placeholder="Celular de Nequi o Daviplata (opcional)" autocomplete="tel" value="${esc(OB.cel || '')}"></div></div>`;
    f.innerHTML = pie('Seguir'); $('obNom').oninput = e => { OB.nombre = e.target.value.trim(); }; $('obCel').oninput = e => { OB.cel = e.target.value.replace(/\D/g, '').slice(0, 12); };
    $('obNom').onkeydown = e => { if (e.key === 'Enter') sigOB(); };
    $('obSig').onclick = sigOB;
  },
  pagos(b, f) {
    const sel = OB.pagos;
    const mis = Object.entries(sel).map(([id, v]) => `<div class="mi" data-flip="pb-${esc(id)}" style="--g:${(banco(v.banco) || { c: '#a2a2ab' }).c}"><span class="miN">${esc(v.n)}</span><input class="in money" data-ps="${esc(id)}" inputmode="numeric" placeholder="$ 0" aria-label="Cuánto tienes en ${esc(v.n)}" value="${v.saldo ? miles(v.saldo) : ''}" autocomplete="off"><button type="button" class="miX" data-qp="${esc(id)}" aria-label="Quitar ${esc(v.n)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></button></div>`).join('');
    const pop = POPULARES.filter(id => !sel[id]).map(id => { const x = banco(id); return `<button type="button" class="glow" style="--g:${x.c}" data-flip="pb-${id}" data-pb="${id}">${esc(x.n)}</button>`; }).join('');
    b.innerHTML = `<h2>¿Con qué pagas?</h2><p>Toca los que usas. Suben a tu lista y ahí pones cuánto tienes hoy.</p>
      <div class="mis" id="obMis">${mis || '<p class="misVacio">Aún no escoges ninguno</p>'}</div>
      ${pop ? `<div class="q">Los más usados</div><div class="chips" id="obPb">${pop}</div>` : ''}
      <button type="button" class="masMetodo" id="obMas"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Otro banco o billetera</button>`;
    f.innerHTML = pie('Seguir', Object.keys(sel).length > 0);
    const rehacer = cambio => { flip(b, () => { cambio(); OBP.pagos(b, f); }); };
    b.onclick = e => {
      const t = e.target.closest('[data-pb]'), q = e.target.closest('[data-qp]');
      if (t) { const x = banco(t.dataset.pb); rehacer(() => { sel[x.id] = { n: x.n, banco: x.id, saldo: 0 }; }); const i = b.querySelector(`[data-ps="${x.id}"]`); if (i) setTimeout(() => i.focus({ preventScroll: true }), RM ? 0 : 420); }
      if (q) rehacer(() => { delete sel[q.dataset.qp]; });
    };
    $('obMas').onclick = () => abrirMetodos(new Set(Object.values(sel).map(v => v.banco)), x => {
      rehacer(() => { if (x.id) sel[x.id] = { n: x.n, banco: x.id, saldo: 0 }; else sel['o' + nuevoId()] = { n: x.n, banco: 'otro', saldo: 0 }; });
    });
    b.querySelectorAll('[data-ps]').forEach(i => i.addEventListener('input', () => { sel[i.dataset.ps].saldo = digits(i.value); }));
    $('obSig').onclick = sigOB;
  },
  ahorros(b, f) {
    b.innerHTML = `<h2>¿Tienes plata ahorrada aparte?</h2><p>La guardamos en su propio lugar para que no la cuentes como plata para gastar.</p><div class="opc" id="obOp">${opcion('si', OB.ahorra, 'Sí, tengo ahorros', 'En una cuenta, un bolsillo o en efectivo')}${opcion('no', OB.ahorra, 'Todavía no', 'Puedes empezar a ahorrar desde la app')}</div>
      <div id="obAh"${OB.ahorra === 'si' ? '' : ' hidden'}><div class="grpin" style="margin-top:16px"><div class="pair"><label for="obAhV">Tengo ahorrado</label><input class="in money" id="obAhV" inputmode="numeric" placeholder="$ 0" value="${OB.ahorro ? miles(OB.ahorro) : ''}" autocomplete="off"></div><div class="pair"><label for="obMeta">Mi meta es</label><input class="in money" id="obMeta" inputmode="numeric" placeholder="Opcional" value="${OB.meta ? miles(OB.meta) : ''}" autocomplete="off"></div></div></div>`;
    f.innerHTML = pie('Seguir', !!OB.ahorra);
    $('obOp').onclick = e => { const t = e.target.closest('[data-op]'); if (!t) return; OB.ahorra = t.dataset.op; OBP.ahorros(b, f); if (OB.ahorra === 'si') $('obAhV').focus(); };
    const a = $('obAhV'), m = $('obMeta'); a.oninput = () => { OB.ahorro = digits(a.value); }; m.oninput = () => { OB.meta = digits(m.value); };
    $('obSig').onclick = sigOB;
  },
  creditos(b, f) {
    const cards = OB.creditos.map((c, i) => `<div class="obCard"><div class="head"><b>${esc(tipoCrName(c.tipo))}</b><button type="button" data-qc="${i}">Quitar</button></div><div class="pair"><label>Entidad</label><input class="in" data-cc="${i}" data-k="entidad" list="entidades" placeholder="Bancolombia" value="${esc(c.entidad || '')}" autocomplete="off"></div>${c.tipo === 'tarjeta' ? `<div class="pair"><label>Cupo</label><input class="in money" data-cc="${i}" data-k="cupo" inputmode="numeric" placeholder="$ 0" value="${c.cupo ? miles(c.cupo) : ''}"></div>` : ''}<div class="pair"><label>Debes hoy</label><input class="in money" data-cc="${i}" data-k="deuda" inputmode="numeric" placeholder="$ 0" value="${c.deuda ? miles(c.deuda) : ''}"></div><div class="pair"><label>${c.tipo === 'tarjeta' ? 'Pagas al mes' : 'Cuota mensual'}</label><input class="in money" data-cc="${i}" data-k="cuota" inputmode="numeric" placeholder="$ 0" value="${c.cuota ? miles(c.cuota) : ''}"></div><div class="pair"><label>Día de pago</label><input class="in" data-cc="${i}" data-k="diaPago" inputmode="numeric" maxlength="2" placeholder="1 a 31" value="${c.diaPago || ''}"></div></div>`).join('');
    b.innerHTML = `<h2>¿Tienes algún crédito?</h2><p>Tarjetas de crédito, préstamos, ICETEX o compras a cuotas. La app te avisa antes de cada pago y te muestra cuánto se va en intereses.</p><div class="opc" id="obOp">${opcion('si', OB.tieneCr, 'Sí, tengo', 'Los agregas ahora y completas los detalles después')}${opcion('no', OB.tieneCr, 'No tengo deudas', 'Si sacas uno después, lo agregas en Créditos')}</div>
      <div id="obCrs"${OB.tieneCr === 'si' ? '' : ' hidden'}><div class="q" style="margin-top:20px">Toca para agregar</div><div class="chips" id="obCrT">${TIPOS_CR.map(([k, n]) => `<button type="button" data-ct="${k}">${n}</button>`).join('')}</div>${cards}</div>`;
    f.innerHTML = pie('Seguir', !!OB.tieneCr);
    $('obOp').onclick = e => { const t = e.target.closest('[data-op]'); if (!t) return; OB.tieneCr = t.dataset.op; OBP.creditos(b, f); };
    $('obCrT').onclick = e => { const t = e.target.closest('[data-ct]'); if (!t) return; OB.creditos.push({ tipo: t.dataset.ct }); OBP.creditos(b, f); const ins = b.querySelectorAll(`[data-cc="${OB.creditos.length - 1}"]`); if (ins[0]) ins[0].focus(); };
    b.querySelectorAll('[data-qc]').forEach(x => x.onclick = () => { OB.creditos.splice(Number(x.dataset.qc), 1); OBP.creditos(b, f); });
    b.querySelectorAll('[data-cc]').forEach(i => i.addEventListener('input', () => { const c = OB.creditos[i.dataset.cc], k = i.dataset.k; c[k] = k === 'entidad' ? i.value.trim() : k === 'diaPago' ? Math.min(31, digits(i.value)) : digits(i.value); }));
    $('obSig').onclick = sigOB;
  },
  fijos(b, f) {
    const sel = OB.fijos;
    const filas = sel.map((x, i) => `<div class="obCard"><div class="head"><b>${esc(x.nombre)}</b><button type="button" data-qf="${i}">Quitar</button></div><div class="pair"><label>Cuánto</label><input class="in money" data-fi="${i}" data-k="monto" inputmode="numeric" placeholder="$ 0" value="${x.monto ? miles(x.monto) : ''}"></div><div class="pair"><label>Día del mes</label><input class="in" data-fi="${i}" data-k="dia" inputmode="numeric" maxlength="2" placeholder="1 a 31" value="${x.dia || ''}"></div></div>`).join('');
    const usados = new Set(sel.map(x => x.nombre));
    b.innerHTML = `<h2>¿Qué pagas cada mes?</h2><p>Arriendo, servicios, plan del celular, suscripciones. Lo apartamos para que sepas cuánto te queda de verdad.</p><div class="chips" id="obFj">${PRESETS_FIJOS.filter(p => !usados.has(p[0])).map(([n]) => `<button type="button" data-pf="${esc(n)}">${esc(n)}</button>`).join('')}<button type="button" data-pf="+">Otro…</button></div>${filas}`;
    f.innerHTML = pie(sel.length ? 'Seguir' : 'No tengo pagos fijos');
    $('obFj').onclick = e => {
      const t = e.target.closest('[data-pf]'); if (!t) return; let n = t.dataset.pf, c = 'otros';
      if (n === '+') { n = (prompt('¿Qué pagas?') || '').trim().slice(0, 40); if (!n) return; } else c = (PRESETS_FIJOS.find(p => p[0] === n) || [, 'otros'])[1];
      sel.push({ nombre: n, cat: c, monto: 0, dia: 0 }); OBP.fijos(b, f); const ins = b.querySelectorAll(`[data-fi="${sel.length - 1}"]`); if (ins[0]) ins[0].focus();
    };
    b.querySelectorAll('[data-qf]').forEach(x => x.onclick = () => { sel.splice(Number(x.dataset.qf), 1); OBP.fijos(b, f); });
    b.querySelectorAll('[data-fi]').forEach(i => i.addEventListener('input', () => { sel[i.dataset.fi][i.dataset.k] = i.dataset.k === 'dia' ? Math.min(31, digits(i.value)) : digits(i.value); }));
    $('obSig').onclick = () => { if (sel.some(x => !x.monto || !x.dia)) { toast('Pon cuánto y qué día para cada pago, o quítalo'); return; } sigOB(); };
  },
  pago(b, f) {
    const vari = OB.frec === 'variable';
    b.innerHTML = `<h2>¿Cada cuánto te llega plata?</h2><p>${vari ? 'Sin problema: la app mira cuánto gastas al día y te dice para cuántos días te alcanza.' : 'Con esto calculamos cuánto puedes gastar al día hasta el próximo pago.'}</p><div class="opc" id="obOp">${opcion('quincenal', OB.frec, 'Cada quincena', 'El 15 y el último día del mes, más o menos')}${opcion('mensual', OB.frec, 'Cada mes', 'Una vez al mes')}${opcion('variable', OB.frec, 'Cuando me llega', 'No tengo un pago fijo: recibo plata cada que puedo')}</div>${vari ? '' : `<div class="grpin" style="margin-top:16px"><div class="pair"><label for="obFecha">Próximo pago</label><input class="in" id="obFecha" type="date" value="${esc(OB.pago || '')}"></div></div>`}`;
    f.innerHTML = pie('Seguir');
    $('obOp').onclick = e => { const t = e.target.closest('[data-op]'); if (!t) return; OB.frec = t.dataset.op; OB.pago = defPago(OB.frec); OBP.pago(b, f); };
    const fe = $('obFecha'); if (fe) fe.onchange = e => { OB.pago = e.target.value; };
    $('obSig').onclick = () => { if (OB.frec !== 'variable' && (!OB.pago || dias(hoy(), OB.pago) < 0)) { toast('Escoge una fecha de hoy en adelante'); return; } sigOB(); };
  },
  correo(b, f) {
    const listo = Correo.listo();
    b.innerHTML = `<h2>¿Que se anote solo?</h2><p>Tu banco te manda un correo cada vez que compras o te llega plata. Si quieres, la app los lee y anota los movimientos por ti.</p>
      <div class="opc" id="obOp">${opcion('si', OB.auto, 'Sí, con mi correo', listo ? 'Inicias sesión con Google una vez' : 'Muy pronto: por ahora queda para después')}${opcion('no', OB.auto, 'No, yo los anoto', 'Con el botón + o pegando el mensaje que te manda el banco')}</div>
      <ul class="priv" style="margin-top:22px">
        <li><svg><use href="#i-check"/></svg><span><b>Solo correos de tus bancos.</b> Busca únicamente los que mandan las entidades que escogiste.</span></li>
        <li><svg><use href="#i-check"/></svg><span><b>Nada sensible.</b> Ignora los correos con códigos, claves, enlaces o promociones.</span></li>
        <li><svg><use href="#i-check"/></svg><span><b>No guarda tus correos.</b> Saca el valor, el comercio y la fecha, y descarta el resto. Todo se queda en tu celular.</span></li>
      </ul>`;
    f.innerHTML = pie('Seguir', !!OB.auto);
    $('obOp').onclick = e => { const t = e.target.closest('[data-op]'); if (!t) return; OB.auto = t.dataset.op; OBP.correo(b, f); };
    $('obSig').onclick = sigOB;
  },
  listo(b, f) {
    guardarBienvenida();
    const k = calc(), pend = pendientes().reduce((t, p) => t + p.monto, 0);
    b.innerHTML = escenaHTML(fmt(0), 'disponible') + `<h2>${OB.nombre ? esc(OB.nombre.split(' ')[0]) + ', ya' : 'Ya'} está.</h2><div class="resu"><div><span>Disponible</span><b class="num">${esc(fmt(k.rest))}</b></div>${pend ? `<div><span>Por pagar ${esc(antesDe())}</span><b class="num">${esc(fmt(pend))}</b></div>` : ''}${D.creditos.length ? `<div><span>Créditos</span><b>${D.creditos.length}</b></div>` : ''}${k.por[AHORRO] ? `<div><span>Ahorros</span><b class="num">${esc(fmt(k.por[AHORRO]))}</b></div>` : ''}</div>`;
    const cf = $('obCifra'); setTimeout(() => contar(cf, k.rest, 1400), RM ? 0 : 1100); escenaAnimar(b.querySelector('.escena'), 'listo');
    const conectar = OB.auto === 'si' && Correo.listo() && !D.correo.activo;
    f.innerHTML = conectar ? pie('Conectar mi correo') + '<button type="button" class="btn2" id="obFin">Después</button>' : pie('Ir a mi quincena');
    $('obSig').onclick = () => { cerrarBienvenida(); render(); if (conectar) revisarCorreo(true); };
    const x = $('obFin'); if (x) x.onclick = () => { cerrarBienvenida(); render(); };
  }
};
function guardarBienvenida() {
  D.perfil.nombre = OB.nombre; D.perfil.cel = OB.cel || ''; D.perfil.listo = true; D.perfil.ahorra = OB.ahorra === 'si';
  const antes = new Set(D.cuentas.map(c => c.id));
  D.cuentas = Object.entries(OB.pagos).map(([id, v]) => ({ id, n: v.n, banco: v.banco }));
  const saldos = Object.fromEntries(Object.entries(OB.pagos).map(([id, v]) => [id, v.saldo || 0]));
  const nuevo = !cfg;
  if (nuevo) {
    const t = new Date();
    D.cfg = cfg = { saldos, ahorro: OB.ahorra === 'si' ? OB.ahorro : 0, meta: OB.ahorra === 'si' ? OB.meta : 0, pago: OB.pago, frec: OB.frec, desde: new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime() };
  } else {
    /* repaso: no tocamos los saldos que ya llevan movimientos, solo los de cuentas nuevas y la configuración */
    for (const id of Object.keys(saldos)) if (!antes.has(id)) cfg.saldos[id] = saldos[id];
    Object.assign(cfg, { pago: OB.pago, frec: OB.frec, meta: OB.ahorra === 'si' ? OB.meta : cfg.meta });
  }
  for (const c of OB.creditos) {
    if (!c.deuda && !c.cupo) continue;
    D.creditos.push({ id: nuevoId(), tipo: c.tipo, entidad: c.entidad || '', nombre: '', cupo: c.cupo || 0, deuda: c.deuda || 0, cuota: c.cuota || 0, diaPago: c.diaPago || 0, ea: 0, tasaTipo: 'EA', cuenta: primeraCuenta(), base: Date.now(), auto: false });
  }
  for (const x of OB.fijos) D.fijos.push({ id: nuevoId(), nombre: x.nombre, monto: x.monto, frec: 'mensual', dia: x.dia, dia2: 0, mes: 0, cat: x.cat, cuenta: primeraCuenta(), auto: false });
  OB.creditos = []; OB.fijos = [];
  movs = D.movs; store.save();
}

/* ============================================================ pestañas */
const ORDEN = ['Quincena', 'Fijos', 'Creditos'];
function irA(v) {
  if (v === vista) { window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); return; }
  const dir = ORDEN.indexOf(v) > ORDEN.indexOf(vista) ? 1 : -1;
  vista = v;
  $('tabsNav').style.setProperty('--i', ORDEN.indexOf(v));
  document.querySelectorAll('.tabs [data-vista]').forEach(b => { if (b.dataset.vista === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  for (const x of ['Quincena', 'Fijos', 'Creditos']) $('v' + x).hidden = x !== v;
  $('tituloVista').textContent = v === 'Quincena' ? 'Mi quincena' : v === 'Fijos' ? 'Pagos fijos' : 'Créditos';
  $('fab').hidden = v !== 'Quincena';
  window.scrollTo(0, 0); render();
  if (!RM) {
    $('v' + v).animate([{ opacity: 0, transform: `translateX(${dir * 44}px)`, filter: 'blur(8px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 460, easing: EASE });
    $('tituloVista').animate([{ opacity: 0, transform: `translateY(${8}px)` }, { opacity: 1, transform: 'none' }], { duration: 360, easing: EASE });
  }
}
document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-vista]'); if (b) irA(b.dataset.vista); });

/* ============================================================ instalar en pantalla de inicio */
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const UA = navigator.userAgent;
const ios = /iphone|ipad|ipod/i.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const android = /android/i.test(UA);
/* navegador metido dentro de otra app (WhatsApp, Instagram…) o un navegador que no es Safari en iPhone */
const enApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|TikTok|Snapchat|; wv\)/i.test(UA);
const iosOtro = ios && (/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//i.test(UA) || enApp);
let promptInst = null;
const icoCompartir = '<svg class="icoIn" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7.5 7.5 12 3l4.5 4.5"/><path d="M6 10.5H5a1.5 1.5 0 0 0-1.5 1.5v7.5A1.5 1.5 0 0 0 5 21h14a1.5 1.5 0 0 0 1.5-1.5V12A1.5 1.5 0 0 0 19 10.5h-1"/></svg>';
const icoMenu = '<svg class="icoIn" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg>';
/* lo que pasa con los datos al instalar: en Android se comparten; en iPhone la app del inicio empieza vacía */
function notaDatos() {
  if (android || (!ios && !android)) return '<b>No tienes que registrarte de nuevo.</b> Todo lo que ya anotaste aparece en la app instalada.';
  return cfg ? '<b>En iPhone, la app del inicio empieza vacía.</b> Para no registrarte de nuevo: toca <b>Copiar mis datos</b> aquí, abre la app desde su ícono y toca <b>Pegar mis datos</b>.'
    : '<b>Instálala primero y configúrala desde el ícono.</b> Así te registras una sola vez.';
}
function pasosInstalar() {
  if (android && promptInst) return { tipo: 'android', pasos: ['Toca <b>Instalar ahora</b> aquí abajo', 'Confirma en la ventana del celular', 'Ábrela desde su ícono en tu inicio'] };
  if (android) return { tipo: 'android', pasos: [`${enApp ? 'Primero toca <b>Abrir en Chrome</b>. Luego t' : 'T'}oca el menú ${icoMenu} arriba a la derecha`, 'Toca <b>Instalar app</b> o <b>Agregar a pantalla principal</b>', 'Confirma con <b>Instalar</b> y ábrela desde su ícono'] };
  if (iosOtro) return { tipo: 'ios', pasos: [`Toca el menú y escoge <b>Abrir en Safari</b>, o copia el link y pégalo en Safari`, `En Safari toca ${icoCompartir} <b>Compartir</b> (puede estar dentro de los <b>···</b>)`, 'Toca <b>Agregar a inicio</b> y luego <b>Agregar</b>'] };
  if (ios) return { tipo: 'ios', pasos: [`Toca ${icoCompartir} <b>Compartir</b> abajo (puede estar dentro de los <b>···</b>)`, 'Baja y toca <b>Agregar a inicio</b>', 'Toca <b>Agregar</b> y ábrela desde su ícono'] };
  return { tipo: 'android', pasos: ['En Chrome o Edge, toca el ícono de instalar en la barra de direcciones', 'Confirma con <b>Instalar</b>', 'Ábrela desde tus aplicaciones'] };
}
const demoHTML = tipo => `<div class="tel ${tipo}"><div class="pant">
  <div class="barra"><span class="url">mi-quincena</span>${tipo === 'android' ? '<span class="tres"></span>' : ''}</div>
  <div class="cont"><i></i><i></i><i class="corta"></i><i></i><i class="corta"></i></div>
  <div class="hoja"><div class="op"><i></i>Copiar</div><div class="op"><i></i>Agregar a favoritos</div><div class="op meta"><i></i>${tipo === 'android' ? 'Instalar app' : 'Agregar a inicio'}</div></div>
  <div class="inicio"><i></i><i></i><i></i><i></i><i></i><i></i><img src="./icons/icon-192.png" alt=""></div>
  ${tipo === 'ios' ? '<div class="tool"><i></i><i></i><b class="comp"></b><i></i></div>' : ''}
  <span class="dedo"></span>
</div></div>`;
let instT = null;
function abrirInstalar() {
  const { tipo, pasos } = pasosInstalar();
  $('inDemo').innerHTML = demoHTML(tipo);
  $('inPasos').innerHTML = pasos.map((p, i) => `<li data-i="${i}"><span class="nro">${i + 1}</span><span>${p}</span></li>`).join('');
  $('inDatos').innerHTML = notaDatos();
  let acc = '';
  if (android && promptInst) acc += '<button type="button" class="go" id="inYa">Instalar ahora</button>';
  if (ios && cfg && !standalone) acc += '<button type="button" class="btn1" id="inCopiar">Copiar mis datos</button>';
  if (iosOtro || enApp) acc += '<button type="button" class="btn2" id="inLink">Copiar el link</button>';
  $('inAcciones').innerHTML = acc;
  const ya = $('inYa'), cp = $('inCopiar'), lk = $('inLink');
  if (ya) ya.onclick = async () => { promptInst.prompt(); const r = await promptInst.userChoice; promptInst = null; if (r && r.outcome === 'accepted') { cerrarSheet('shInst'); $('instalar').innerHTML = ''; toast('Listo: búscala en tu inicio'); } else abrirInstalar(); };
  if (cp) cp.onclick = copiarDatos;
  if (lk) lk.onclick = async () => { try { await navigator.clipboard.writeText(location.href.split('#')[0]); toast('Link copiado. Pégalo en Safari o Chrome'); } catch (e) { toast(location.href.split('#')[0]); } };
  abrirSheet('shInst');
  /* los tres pasos se repiten en el celular de ejemplo, uno cada 2,4 s, mientras la guía esté abierta */
  clearInterval(instT); let paso = 0;
  const marcar = () => { $('inDemo').dataset.e = paso; $('inPasos').querySelectorAll('li').forEach(li => li.classList.toggle('on', Number(li.dataset.i) === paso)); };
  marcar();
  if (!RM) instT = setInterval(() => { if (!$('shInst').classList.contains('on')) { clearInterval(instT); return; } if (document.visibilityState !== 'visible') return; paso = (paso + 1) % 3; marcar(); }, 2400);
}
/* pasar los datos de Safari a la app del inicio (en iPhone no comparten datos) */
async function copiarDatos() {
  const txt = JSON.stringify({ app: 'mi-quincena', guardado: new Date().toISOString(), ...D, correo: { ...D.correo, vistos: [] } });
  try { await navigator.clipboard.writeText(txt); toast('Datos copiados. Abre la app desde el inicio y toca Pegar mis datos'); }
  catch (e) { toast('No pude copiar. Usa Ajustes > Guardar respaldo'); }
}
async function pegarDatos() {
  let x = null;
  try { x = JSON.parse(await navigator.clipboard.readText()); } catch (e) { x = null; }
  if (!x || x.app !== 'mi-quincena' || !Array.isArray(x.movs)) { toast('No encontré tus datos copiados. En Safari toca Copiar mis datos y vuelve'); return; }
  store.replace(x); cerrarBienvenida(); render(); toast(`Listo: se pasaron tus datos (${x.movs.length} movimientos)`);
}
function avisoInstalar() {
  if (standalone || mem('mq-noinst') || !(ios || android || promptInst)) return;
  const sub = android || promptInst ? 'Queda en tu inicio, abre sin internet y no te registras de nuevo.' : cfg ? 'Queda en tu inicio y abre sin internet. Tus datos se pasan en un toque.' : 'Hazlo antes de configurarla: así te registras una sola vez.';
  $('instalar').innerHTML = `<div class="inst instGlow"><img class="instIco" src="./icons/icon-192.png" alt=""><p><b>Instala Mi quincena</b><span>${sub}</span></p><button type="button" class="ok" id="instVer">Instalar</button><button type="button" class="x" id="instX" aria-label="Cerrar aviso"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>`;
  $('instX').onclick = () => { mem('mq-noinst', '1'); $('instalar').innerHTML = ''; };
  $('instVer').onclick = abrirInstalar;
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptInst = e; avisoInstalar(); });
window.addEventListener('appinstalled', () => { $('instalar').innerHTML = ''; promptInst = null; });
$('btnInstalar').hidden = standalone;
$('btnInstalar').onclick = () => { cerrarSheets(); setTimeout(abrirInstalar, RM ? 0 : 260); };
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => { }));
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });

/* las luces del fondo se detienen cuando la app no está a la vista */
document.addEventListener('visibilitychange', () => document.documentElement.classList.toggle('oculta', document.visibilityState !== 'visible'));

/* ============================================================ arranque */
store = abrirStore();
window.addEventListener('storage', e => { if (e.key === KEY) { store = abrirStore(); render(); } });
const n = autoCobros();
render();
avisoInstalar();
/* regreso de Google al conectar el correo */
Correo.cargar();
const vuelta = Correo.volver();
if (vuelta) { if (vuelta.ok) setTimeout(() => revisarCorreo(false), 350); else setTimeout(() => toast(vuelta.error === 'access_denied' ? 'No se conectó el correo' : vuelta.error === 'permiso' ? 'Falta marcar el permiso de ver tus correos. Intenta otra vez' : 'No se pudo conectar el correo. Intenta otra vez'), 350); }
if (n) setTimeout(() => toast(`Se ${n === 1 ? 'anotó 1 pago automático' : 'anotaron ' + n + ' pagos automáticos'}`), 600);
if (!cfg) abrirBienvenida(0);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { const k = autoCobros(); render(); if (k) toast(`Se ${k === 1 ? 'anotó 1 pago automático' : 'anotaron ' + k + ' pagos automáticos'}`); } });
}
