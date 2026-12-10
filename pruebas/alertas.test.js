// Pruebas de la lectura de alertas. Correr con: node pruebas/alertas.test.js
// Los ejemplos copian el formato de los bancos con nombres, llaves y cuentas inventados.
const A = require('../alertas.js');
const yo = 'Ana Maria Perez Gomez';
const casos = [
  ['Alertas y Notificaciones. ¡Listo! Todo salió bien con tus movimientos Bancolombia: Compraste $8.950,00 en OXXO CENTRO con tu T.Deb *1111, el 09/12/2026 a las 09:00. Si tienes dudas, encuentranos aqui: 6045109095',
    { tipo: 'gasto', monto: 8950, cat: 'comida', nota: 'Oxxo Centro', tc: false }],
  ['Alertas y Notificaciones. ¡Listo! Todo salió bien con tus movimientos Bancolombia: Compraste $10.100,00 en SPOTIFY con tu T.Deb *1111, el 06/12/2026 a las 11:25.',
    { tipo: 'gasto', monto: 10100, cat: 'suscripciones', nota: 'Spotify' }],
  ['Alertas y Notificaciones. ¡Listo! Todo salió bien con tus movimientos Bancolombia: ANA, transferiste $15000.00 a la llave amigo@correo.com desde tu cuenta *2222 a PEDRO PABLO RUIZ el 06/12/26 a las 20:25. Con Bre-b es',
    { tipo: 'gasto', monto: 15000, nota: 'Pedro Pablo Ruiz' }],
  ['Alertas y Notificaciones. ¡Listo! Todo salió bien con tus movimientos Bancolombia: ANA, transferiste $3600.00 a la llave @tienda123 desde tu cuenta *2222 a UNION TEMPORAL PEREIRA AVANZA el 10/12/26 a las 08:35. Con Bre-b es',
    { tipo: 'gasto', monto: 3600, cat: 'transporte' }],
  ['Alertas y Notificaciones. ¡Listo! Todo salió bien con tus movimientos Bancolombia: ANA, transferiste $50000.00 a la llave 3001234567 desde tu cuenta *2222 a Ana Maria Perez Gomez el 25/11/26 a las 19:35.',
    { tipo: 'traslado', monto: 50000, a: '?', revisar: true }],
  ['Alertas y Notificaciones. ¡Listo! Todo salió bien con tus movimientos Bancolombia: ANA MARIA PEREZ GOMEZ pagaste $23000.00 por codigo QR desde tu cuenta *2222 a la llave 0011223344 el 07/11/2026 a las 12:32. Con codigo QR',
    { tipo: 'gasto', monto: 23000, nota: 'Pago con QR' }],
  ['Alertas y Notificaciones. ¡Listo! Todo salió bien con tus movimientos Bancolombia: Recibiste un pago de Nomina de EMPRESA EJEMPLO SAS por $838037.00 en tu cuenta de Ahorros el 31/10/2026 a las 13:20.',
    { tipo: 'ingreso', monto: 838037, nota: 'Nómina Empresa Ejemplo Sas' }],
  ['Alertas y Notificaciones. Bancolombia: Recibiste una transferencia por $120.000,00 de CARLOS LOPEZ en tu cuenta *2222 el 01/12/2026',
    { tipo: 'ingreso', monto: 120000, nota: 'Carlos Lopez' }],
  ['Alertas y Notificaciones. Bancolombia: Retiraste $200.000,00 en cajero de tu cuenta *2222 el 02/12/2026',
    { tipo: 'retiro', monto: 200000 }],
  ['Alertas y Notificaciones. Bancolombia: Compraste $45.000,00 en EXITO CALLE 50 con tu T.Cred *3333, el 03/12/2026',
    { tipo: 'gasto', monto: 45000, tc: true, cat: 'comida' }],
  ['Alertas y Notificaciones. Bancolombia: Transferiste $22000.00 desde tu cuenta *2222 a la cuenta 3001112233 el 04/12/2026 a las 10:00.',
    { tipo: 'gasto', monto: 22000, nota: 'Transferencia a cel. *2233' }],
  ['Alertas y Notificaciones. Bancolombia: Transferiste $40000.00 desde tu cuenta *2222 a la cuenta 3009998877 el 04/12/2026 a las 10:00.',
    { tipo: 'traslado', monto: 40000, a: 'cel' }],
  ['Nequi: Enviaste $20.000 a CARLOS LOPEZ.', { tipo: 'gasto', monto: 20000, nota: 'Carlos Lopez' }],
  ['Nequi: Recibiste $50.000 de MARIA GOMEZ.', { tipo: 'ingreso', monto: 50000, nota: 'Maria Gomez' }],
  ['Pagaste $12.500 en TIENDA D1 BELMONTE con tu Nequi', { tipo: 'gasto', monto: 12500, cat: 'comida' }],
  ['Faltan fondos para pagar en ANTHROPIC* CLAUDE SUB. Tu compra por $66.539,20 se rechazó por falta de fondos en tu Cuenta.', null],
  ['Tu código de verificación es 482910. No lo compartas con nadie. Compra por $10.000', { sensible: true }],
  ['El extracto de tu Cuenta Nu ya está aquí. Revisa tus movimientos de noviembre por $1.000', { sensible: true }],
  ['ANA, entérate de lo nuevo en Nu', { sensible: true }],
  ['Actualiza tus datos haciendo clic aquí para seguir recibiendo $50.000 de beneficio', { sensible: true }],
];
let mal = 0;
for (const [texto, esperado] of casos) {
  const r = A.leer(texto, yo, '3009998877');
  let ok;
  if (esperado === null) ok = r === null;
  else ok = r && Object.entries(esperado).every(([k, v]) => r[k] === v);
  if (!ok) { mal++; console.log('FALLA:', texto.slice(0, 90), '\n  esperado', esperado, '\n  obtuvo  ', r); }
}
console.log(`${casos.length - mal} de ${casos.length} casos bien`);
process.exit(mal ? 1 : 0);
