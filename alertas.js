'use strict';
/* Lee el asunto y el inicio de una alerta de banco y devuelve solo: tipo, valor, comercio y si fue con tarjeta de crédito.
   El texto del correo no se guarda en ningún lado. Lo usan app.js y las pruebas (node pruebas/alertas.test.js). */
(function (raiz) {
  const sinTildes = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');

  /* correos que nunca se procesan: códigos de seguridad, claves, accesos, enlaces, publicidad, extractos */
  const SENSIBLE = /(codigo (de )?(verificacion|seguridad|acceso|confirmacion|unico|otp)|tu codigo es|clave (dinamica|temporal|segura|principal)|cambio de clave|tu clave|contrasena|password|\botp\b|\btoken\b|verifica tu|verificacion de identidad|inicio de sesion|iniciaste sesion|ingreso a tu (cuenta|app)|nuevo dispositivo|dispositivo nuevo|bloquea|desbloque|actualiza(r)? (tus )?datos|haz clic|da clic|ingresa aqui|enlace|premio|ganaste|sorteo|oferta|preaprobad|promoci|descuento exclusivo|felicitaciones|encuesta|extracto|certificado|enterate)/;
  /* operaciones que no se hicieron: no se anotan */
  const FALLIDA = /(rechaz|no (se )?(pudo|pudimos|fue posible)|fallid|declinad|faltan fondos|fondos insuficientes|sin fondos|no exitos|cancelad|reversad)/;

  const montoTxt = s => { s = String(s).replace(/[^\d.,]/g, ''); const m = s.match(/^(.*)[.,](\d{1,2})$/); if (m) s = m[1]; return Number(s.replace(/[.,]/g, '')) || 0; };
  const titulo = s => String(s).replace(/^(dlo|dl|pse|pp)\s+/i, '').replace(/\*/g, ' ').trim().toLowerCase().replace(/\s+/g, ' ').replace(/(^|\s)(\S)/g, (a, b, c) => b + c.toUpperCase()).slice(0, 40);

  function catDe(n) {
    const x = sinTildes(n).toLowerCase();
    if (/uber|didi|cabify|indriver|taxi|\bbus\b|megabus|metro|parqueadero|peaje|gasolin|terpel|primax|texaco|esso|mobil|transmilenio|tullave|civica|pereira avanza|megabus/.test(x)) return 'transporte';
    if (/spotify|netflix|disney|youtube|apple|google|icloud|claude|anthropic|openai|chatgpt|hbo|max\b|prime video|crunchyroll/.test(x)) return 'suscripciones';
    if (/claro|movistar|tigo|\bwom\b|\betb\b|\bepm\b|aguas|acueducto|energia|enel|codensa|gas natural|vanti|celsia|emcali/.test(x)) return 'servicios';
    if (/oxxo|\bd1\b|\bara\b|exito|jumbo|olimpica|carulla|rappi|ifood|restaurante|panaderia|\bpan\b|cafe|frisby|kfc|mcdonald|burger|subway|crepes|domino|pizza|helado|juan valdez|tostao|surtimax|merca|fruver|carne|pollo|isimo|justo y bueno/.test(x)) return 'comida';
    if (/cine|cinemark|procinal|\bbar\b|discoteca|licor|boleta|tuboleta|eticket/.test(x)) return 'salidas';
    if (/drogueria|farmacia|cruz verde|farmatodo|la rebaja|colsubsidio|clinica|\beps\b|medic|smart ?fit|bodytech/.test(x)) return 'salud';
    if (/amazon|mercadolibre|mercado libre|falabella|temu|shein|zara|adidas|nike|alkosto|ktronix|homecenter|panamericana|miniso|koaj|arturo calle/.test(x)) return 'compras';
    if (/universidad|\butp\b|fotocop|papeleria|libreria|icetex/.test(x)) return 'u';
    return 'otros';
  }

  function leer(texto, miNombre, miCel) {
    const t = sinTildes(texto).replace(/\s+/g, ' '), low = t.toLowerCase();
    if (SENSIBLE.test(low)) return { sensible: true };
    if (FALLIDA.test(low)) return null;
    const mm = t.match(/\$\s?(\d[\d.,]*)/); if (!mm) return null;
    const monto = montoTxt(mm[1]); if (!monto) return null;
    const yo = sinTildes(miNombre).toLowerCase().trim();
    const esMio = n => yo.split(' ').length >= 2 && sinTildes(n).toLowerCase().includes(yo);
    const tc = /(t\.?\s?cred|tarjeta de credito|tarjeta credito|\btc\b|\bt\.c\.)/i.test(t);
    let m;

    /* transferencias a un número de cuenta o celular (Nequi y Daviplata usan el celular como cuenta) */
    if (m = t.match(/transferiste \$\s?[\d.,]+ desde tu cuenta \S+ a la cuenta \*?(\d{4,})/i)) {
      const num = m[1], cel = String(miCel || '').replace(/\D/g, '');
      if (cel.length >= 7 && (num.endsWith(cel) || cel.endsWith(num))) return { tipo: 'traslado', monto, a: 'cel', nota: 'A tu celular' };
      const esCel = /^3\d{9}$/.test(num);
      return { tipo: 'gasto', monto, cat: 'otros', nota: (esCel ? 'Transferencia a cel. *' : 'Transferencia a *') + num.slice(-4) };
    }
    /* transferencias que salen (Bancolombia: "transferiste $X a la llave L desde tu cuenta *1234 a NOMBRE el ...") */
    if (m = t.match(/transferiste \$\s?[\d.,]+ (?:a la llave \S+ )?desde tu cuenta \S+ a (.+?)(?: el \d|\.|,|$)/i)) {
      return esMio(m[1]) ? { tipo: 'traslado', monto, a: '?', revisar: true, nota: 'A una cuenta tuya' } : { tipo: 'gasto', monto, cat: catDe(m[1]), nota: titulo(m[1]) };
    }
    /* plata que entra */
    if (m = t.match(/pago de nomina de (.+?) por /i)) return { tipo: 'ingreso', monto, nota: 'Nómina ' + titulo(m[1]) };
    if (/(recibiste|te (enviaron|transfirieron|consignaron|llego|llegaron)|abono a tu|abonaron|consignacion|deposito|reembols|devolucion|tu nomina)/.test(low)) {
      const n = (t.match(/ de ([A-Za-z][A-Za-z .]{2,40}?)(?: por | a tu | en tu |\.|,|$)/) || [])[1];
      if (n && esMio(n)) return { tipo: 'traslado', monto, cuenta: '?', revisar: true, nota: 'Desde una cuenta tuya' };
      return { tipo: 'ingreso', monto, nota: n ? titulo(n) : (/nomina/.test(low) ? 'Nómina' : 'Ingreso') };
    }
    if (/(retiraste|retiro en cajero|retiro de)/.test(low)) return { tipo: 'retiro', monto, nota: 'Retiro en cajero' };
    if (/pago (de|a) (tu |la )?tarjeta/.test(low)) return { tipo: 'pagotc', monto };
    if (/(pagaste|pago) .{0,20}(codigo|cod\.?) qr/.test(low)) return { tipo: 'gasto', monto, cat: 'otros', nota: 'Pago con QR', tc };
    if (/(compraste|compra (aprobada|exitosa|por|en)|pagaste|realizaste un pago|pago (exitoso|aprobado|de|por|a)|enviaste|debito|debitamos|cobro|cargo)/.test(low)) {
      const n = (t.match(/ en ([^$]{2,40}?)(?: con | el | desde | por |\.|,|$)/i) || t.match(/ a ([^$]{2,40}?)(?: desde | el | por |\.|,|$)/i) || [])[1];
      const nota = n && !/^la llave/i.test(n) ? n : null;
      return { tipo: 'gasto', monto, cat: nota ? catDe(nota) : 'otros', nota: nota ? titulo(nota) : 'Pago', tc };
    }
    return null;
  }

  const Alertas = { leer, catDe, montoTxt };
  if (typeof module !== 'undefined' && module.exports) module.exports = Alertas; else raiz.Alertas = Alertas;
})(typeof self !== 'undefined' ? self : this);
