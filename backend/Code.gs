/* ARCHIVO GENERADO: copie TODO este contenido en Code.gs de Google Apps Script */
/* ============================================================
   SERVIDOR DEL PORTAL – Google Apps Script
   Guarda los candidatos en una hoja de Google Sheets y los
   documentos en carpetas de Google Drive (privadas, en su cuenta).
   ------------------------------------------------------------
   CLAVE DEL PANEL: la primera clave con la que entre al panel
   (mínimo 8 caracteres) queda guardada como clave de RRHH.
   Para cambiarla: Configuración del proyecto → Propiedades del
   script → borre ADMIN_KEY y entre de nuevo con la clave nueva.
   ============================================================ */
var CORREO_AVISOS = 'aixa@alconia.com'; // a dónde llega el aviso cuando un candidato termina
var URL_PANEL = 'https://aixa-cal.github.io/portal-reclutamiento/';

function doGet() { return salida_({ ok: true, app: 'Portal de Reclutamiento ATE', hora: ahoraISO() }); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var req = JSON.parse(e.postData.contents);
    var a = String(req.action || '');
    if (a.indexOf('admin.') === 0 && req.sesion) {
      req._u = authSesion(kv_(), String(req.sesion), Date.now());
      if (!req._u) throw new Error('Sesión vencida. Entre de nuevo con su correo.');
    } else if (a.indexOf('admin.') === 0) {
      req._u = { correo: '', nombre: 'Clave maestra', rol: 'admin' };
      var guardada = props_().getProperty('ADMIN_KEY'), dada = String(req.key || '').trim();
      if (!guardada) {
        if (dada.length < 8) throw new Error('Primera vez: elija una clave de al menos 8 caracteres. Esa será su clave del panel.');
        props_().setProperty('ADMIN_KEY', dada); guardada = dada;
      }
      // No distingue mayúsculas/minúsculas ni espacios al inicio o al final
      if (dada.toLowerCase() !== String(guardada).trim().toLowerCase()) throw new Error('Clave incorrecta');
    }
    var fn = ACCIONES_[a];
    if (!fn) throw new Error('Acción no válida');
    lock.waitLock(25000);
    return salida_({ ok: true, data: fn(req) });
  } catch (err) {
    return salida_({ ok: false, error: String(err && err.message || err) });
  } finally { try { lock.releaseLock(); } catch (x) {} }
}

var ACCIONES_ = {
  'cand.ver': function (r) { return vistaCandidato(porToken_(r.token)); },
  'cand.subir': function (r) {
    var rec = porToken_(r.token); exigirAbierto(rec);
    var def = docPorId(r.doc); if (!def) throw new Error('Paso no válido');
    var base = (rec.docs[r.doc].estado === 'rechazado' || r.reemplazar) ? 0 : (rec.docs[r.doc].archivos || []).length;
    var metas = asignarLados(rec, r.doc, r.archivos || []).map(function (f, i) { var m = guardarArchivo_(rec, (r.datos && r.datos.compromiso) ? 'Compromiso de integridad - firmado.pdf' : nombreArchivo(rec, r.doc, base + i, ext_(f.nombre, f.mime), f.lado), f); if (f.lado) m.lado = f.lado; return m; });
    aplicarSubida(rec, r.doc, metas, r.datos || {}, !!r.reemplazar);
    guardar_(rec); return vistaCandidato(rec);
  },
  'cand.referimiento': function (r) {
    var rec = porToken_(r.token), a = rec.lab.referimientoArchivo; if (!a) throw new Error('Su referimiento todavía no está listo.');
    var b = DriveApp.getFileById(a.fileId).getBlob();
    return { nombre: 'Referimiento - ' + rec.nombre + '.' + ext_(a.nombre, b.getContentType()), mime: b.getContentType(), b64: Utilities.base64Encode(b.getBytes()) };
  },
  'cand.cartaBanco': function (r) {
    var rec = porToken_(r.token), a = rec.cartaBancoArchivo; if (!a) throw new Error('Su carta todavía no está lista.');
    var b = DriveApp.getFileById(a.fileId).getBlob();
    return { nombre: 'Carta ' + bancoDeTienda(rec.cliente, rec.tienda) + ' - ' + rec.nombre + '.' + ext_(a.nombre, b.getContentType()), mime: b.getContentType(), b64: Utilities.base64Encode(b.getBytes()) };
  },
  'cand.evaluacion': function (r) { var rec = porToken_(r.token); aplicarEvaluacion(rec, r.accion); guardar_(rec); return vistaCandidato(rec); },
  'cand.datos': function (r) { var rec = porToken_(r.token); aplicarDatos(rec, r.doc, r.datos || {}); guardar_(rec); return vistaCandidato(rec); },
  'val.ver': function (r) { return vistaValidacion(porToken_(r.token), r.codigo); },
  'val.guardar': function (r) {
    var rec = porToken_(r.token); aplicarValidacion(rec, r.codigo, r.formulario, r.resultado); guardar_(rec);
    try {
      MailApp.sendEmail(CORREO_AVISOS || Session.getEffectiveUser().getEmail(),
        'Referencia validada – ' + rec.nombre + ' (' + CLIENTES[rec.cliente].nombre + ')',
        rec.referencia.verificadoPor + ' validó la referencia de ' + rec.nombre + '.\nResultado: ' + rec.referencia.resultado + '\n\nRevísela en el panel: ' + URL_PANEL);
    } catch (x) {}
    return vistaValidacion(rec, r.codigo);
  },
  /* Acceso individual por correo */
  'sesion.codigo': function (r) {
    var res = authPedirCodigo(kv_(), r.correo, Date.now(), Math.random);
    if (res) MailApp.sendEmail(res.usuario.correo, 'Su código para entrar: ' + res.codigo,
      'Hola, ' + res.usuario.nombre + '.\n\nSu código para entrar al panel de reclutamiento es:\n\n    ' + res.codigo + '\n\nVence en 10 minutos. Si usted no lo pidió, ignore este correo.');
    return { enviado: true };
  },
  'sesion.entrar': function (r) { return authEntrar(kv_(), r.correo, r.codigo, Date.now(), Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '')); },
  'sesion.salir': function (r) { authSalir(kv_(), r.sesion); return { ok: true }; },
  'admin.yo': function (r) { return r._u; },
  'admin.usuarios': function (r) { return authUsuarios(kv_()); },
  'admin.usuarioGuardar': function (r) { return authGuardarUsuario(kv_(), r._u, r.usuario || {}); },
  'admin.usuarioQuitar': function (r) { return authQuitarUsuario(kv_(), r._u, r.correo); },
  'cand.enviar': function (r) {
    var rec = porToken_(r.token); enviarExpediente(rec); guardar_(rec);
    try {
      MailApp.sendEmail(CORREO_AVISOS || Session.getEffectiveUser().getEmail(),
        'Documentos enviados completos – ' + rec.nombre + ' (' + CLIENTES[rec.cliente].nombre + ')',
        rec.nombre + ' completó su expediente para ' + rec.vacante.posicion + ' – ' + CLIENTES[rec.cliente].nombre + '.\n\nRevíselo en el panel: ' + URL_PANEL);
    } catch (x) {}
    return vistaCandidato(rec);
  },
  'admin.lista': function () { return todos_().map(resumen); },
  'admin.ver': function (r) { return porId_(r.id); },
  'admin.crear': function (r) { var rec = nuevoCandidato(r.datos || {}); guardar_(rec); return rec; },
  'admin.cambiar': function (r) { var rec = porId_(r.id); (r.cambios || []).forEach(function (c) { adminCambiar(rec, c[0], c[1]); }); guardar_(rec); return rec; },
  'admin.docEstado': function (r) { var rec = porId_(r.id); adminDocEstado(rec, r.doc, r.estado, r.nota); guardar_(rec); return rec; },
  'admin.subirRRHH': function (r) {
    var rec = porId_(r.id); if (!TIPOS_RRHH[r.tipo]) throw new Error('Tipo no válido');
    var base = ((rec.rrhh || {})[r.tipo] || []).length;
    var metas = (r.archivos || []).map(function (f, i) { return guardarArchivo_(rec, nombreRRHH(rec, r.tipo, base + i, ext_(f.nombre, f.mime)), f); });
    aplicarRRHH(rec, r.tipo, metas); guardar_(rec); return rec;
  },
  'admin.quitarRRHH': function (r) { var rec = porId_(r.id); quitarRRHH(rec, r.tipo, r.fileId); guardar_(rec); return rec; },
  'admin.subirLab': function (r) {
    var rec = porId_(r.id);
    if (r.campo === 'cartaBanco') {
      rec.cartaBancoArchivo = guardarArchivo_(rec, 'Carta ' + bancoDeTienda(rec.cliente, rec.tienda) + ' - ' + rec.nombre + '.' + ext_(r.archivo.nombre, r.archivo.mime), r.archivo);
      registrar(rec, 'Admin subió la carta para abrir cuenta en ' + bancoDeTienda(rec.cliente, rec.tienda)); guardar_(rec); return rec;
    }
    var campo = r.campo === 'resultado' ? 'resultadoArchivo' : 'referimientoArchivo';
    var nombre = (campo === 'resultadoArchivo' ? 'Resultado evaluación pre empleo' : 'Referimiento laboratorio') + '.' + ext_(r.archivo.nombre, r.archivo.mime);
    rec.lab[campo] = guardarArchivo_(rec, nombre, r.archivo);
    if (campo === 'referimientoArchivo' && !rec.lab.referimiento) { rec.lab.referimiento = true; rec.lab.referimientoEn = ahoraISO(); }
    registrar(rec, 'Admin subió ' + (campo === 'resultadoArchivo' ? 'resultado de laboratorio' : 'referimiento de laboratorio'));
    guardar_(rec); return rec;
  },
  'admin.subirDoc': function (r) {
    var rec = porId_(r.id), def = docPorId(r.doc); if (!def) throw new Error('Documento no válido');
    var base = (rec.docs[r.doc].archivos || []).length;
    var metas = asignarLados(rec, r.doc, r.archivos || []).map(function (f, i) { var m = guardarArchivo_(rec, nombreArchivo(rec, r.doc, base + i, ext_(f.nombre, f.mime), f.lado), f); if (f.lado) m.lado = f.lado; return m; });
    aplicarSubida(rec, r.doc, metas, {}, false, true); guardar_(rec); return rec;
  },
  'admin.archivo': function (r) {
    var f = DriveApp.getFileById(r.fileId), b = f.getBlob();
    return { nombre: f.getName(), mime: b.getContentType(), b64: Utilities.base64Encode(b.getBytes()) };
  },
  'admin.guardarExpediente': function (r) {
    var rec = porId_(r.id), carpeta = carpetaCandidato_(rec);
    var blob = Utilities.newBlob(Utilities.base64Decode(r.b64), 'application/pdf', r.nombre);
    var viejos = carpeta.getFilesByName(r.nombre); while (viejos.hasNext()) viejos.next().setTrashed(true);
    var f = carpeta.createFile(blob); registrar(rec, 'Expediente PDF guardado en Drive'); guardar_(rec);
    return { url: f.getUrl(), carpeta: carpeta.getUrl() };
  },
  'admin.carpeta': function (r) { return { url: carpetaCandidato_(porId_(r.id)).getUrl() }; }
};

/* ---------------- almacenamiento ---------------- */
/* Almacén de accesos (correos, códigos y sesiones) en las propiedades del script */
function kv_() {
  var p = props_();
  return { get: function (k) { return p.getProperty(k); }, set: function (k, v) { p.setProperty(k, v); }, del: function (k) { p.deleteProperty(k); }, keys: function () { return p.getKeys(); } };
}
function props_() { return PropertiesService.getScriptProperties(); }

function hoja_() {
  var id = props_().getProperty('SHEET_ID'), ss;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('Portal Reclutamiento ATE – Base de datos');
    var sh = ss.getSheets()[0]; sh.setName('Candidatos');
    sh.appendRow(['ID', 'Token', 'Nombre', 'Cédula', 'Cliente', 'Etapa', 'Actualizado', 'Datos (no editar)']);
    sh.setFrozenRows(1);
    DriveApp.getFileById(ss.getId()).moveTo(raiz_());
    props_().setProperty('SHEET_ID', ss.getId());
  }
  return ss.getSheetByName('Candidatos');
}

function raiz_() {
  var id = props_().getProperty('ROOT_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder('Portal Reclutamiento ATE');
  props_().setProperty('ROOT_ID', f.getId());
  return f;
}

function sub_(padre, nombre) { var it = padre.getFoldersByName(nombre); return it.hasNext() ? it.next() : padre.createFolder(nombre); }

function carpetaCandidato_(rec) {
  if (rec.carpetaId) { try { return DriveApp.getFolderById(rec.carpetaId); } catch (e) {} }
  var c = sub_(sub_(raiz_(), CLIENTES[rec.cliente].nombre), rec.nombre + (rec.cedula ? ' – ' + rec.cedula : '') + ' – ' + rec.id);
  rec.carpetaId = c.getId();
  return c;
}

function guardarArchivo_(rec, nombre, f) {
  if (!f || !f.b64) throw new Error('Archivo vacío');
  var blob = Utilities.newBlob(Utilities.base64Decode(f.b64), f.mime || 'application/octet-stream', nombre);
  var file = carpetaCandidato_(rec).createFile(blob);
  return { fileId: file.getId(), nombre: nombre, mime: f.mime, subido: ahoraISO() };
}

function ext_(nombre, mime) {
  var m = /\.([a-z0-9]{2,5})$/i.exec(nombre || '');
  if (m) return m[1].toLowerCase();
  if (/pdf/.test(mime)) return 'pdf'; if (/png/.test(mime)) return 'png'; return 'jpg';
}

function filas_() { var sh = hoja_(), n = sh.getLastRow(); return n < 2 ? [] : sh.getRange(2, 1, n - 1, 8).getValues(); }
function todos_() { return filas_().map(function (f) { return JSON.parse(f[7]); }).sort(function (a, b) { return a.actualizado < b.actualizado ? 1 : -1; }); }

function buscarFila_(col, valor) {
  if (!valor) return -1;
  var f = filas_();
  for (var i = 0; i < f.length; i++) if (f[i][col] === valor) return i + 2;
  return -1;
}
function porId_(id) { var r = buscarFila_(0, id); if (r < 0) throw new Error('Candidato no encontrado'); return JSON.parse(hoja_().getRange(r, 8).getValue()); }
function porToken_(t) { var r = buscarFila_(1, t); if (r < 0) throw new Error('Enlace no válido o vencido. Escríbanos por WhatsApp.'); return JSON.parse(hoja_().getRange(r, 8).getValue()); }

function guardar_(rec) {
  carpetaCandidato_(rec);
  var fila = [rec.id, rec.token, rec.nombre, rec.cedula, CLIENTES[rec.cliente].nombre, etapa(rec).texto, rec.actualizado, JSON.stringify(rec)];
  var sh = hoja_(), r = buscarFila_(0, rec.id);
  if (r < 0) sh.appendRow(fila); else sh.getRange(r, 1, 1, 8).setValues([fila]);
}

function salida_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* Ejecute esta función una vez desde el editor para dar permisos y crear la carpeta y la hoja. */
function instalar() {
  hoja_(); raiz_();
  Logger.log('Listo. Carpeta: ' + raiz_().getUrl());
}

/* ======= NÚCLEO COMPARTIDO (js/core.js) ======= */
/* ============================================================
   NÚCLEO DEL PORTAL (compartido entre la web y Google Apps Script)
   Aquí se definen: clientes, documentos, etapas y reglas.
   Para agregar una empresa nueva, copie un bloque de CLIENTES.
   ============================================================ */

var EMPRESA = {
  nombre: 'Asesores Técnicos Empresariales',
  razon: 'Asesores Técnicos Empresariales, SRL',
  firmaRRHH: 'RRHH – Asesores Técnicos Empresariales, SRL',
  rnc: '1-01-88169-2',
  plazoDias: 2,
  colores: { pri: '#1350D6', osc: '#0B3AA8', suave: '#EAF1FF' }
};

var CLIENTES = {
  altice: {
    id: 'altice',
    nombre: 'Altice Dominicana',
    razon: 'Altice Dominicana, S.A.',
    colores: { pri: '#028BFF', osc: '#0070D1', suave: '#E6F3FF' },
    firma: 'digital', // antes: 'manuscrita' (impresos y firmados a mano)
    plantillas: {
      solicitud: 'formularios/altice-solicitud-empleo.pdf',
      declaracion: 'formularios/altice-declaracion-relaciones.pdf'
    },
    vacante: { posicion: 'Host de Servicio al Cliente', salario: '13,744.80', contratoMeses: 6 },
    docs: ['foto', 'solicitud', 'declaracion', 'cedula', 'estudios', 'conducta', 'banco', 'ars', 'laboratorio', 'referencia', 'covid', 'induccion'],
    orden: ['cedula', 'referencia', 'laboratorio', 'evaluacion', 'foto', 'solicitud', 'declaracion', 'estudios', 'conducta', 'banco', 'ars', 'covid', 'induccion'],
    ajustes: { induccion: { titulo: 'Conozca su puesto (inducción)', corto: 'Inducción' } }
  },
  crecer: {
    id: 'crecer',
    nombre: 'Seguros Crecer',
    razon: 'Seguros Crecer',
    colores: { pri: '#01AC66', osc: '#018A52', suave: '#E6F7EF' },
    firma: 'digital', // formulario en línea con firma y aceptación digital
    plantillas: {},
    vacante: { posicion: '', salario: '', contratoMeses: 6 }
  },
  labarra: {
    id: 'labarra',
    nombre: 'Grupo La Barra',
    razon: 'Grupo La Barra', // la razón social (Inversiones BA AR / Zare / Nakamoto) solo va en la carta de nómina
    directo: true, // contratación directa (no subcontratación)
    diaLibreTrasDias: 15, // a los 15 días de entrenamiento el líder asigna el día libre
    turnos: ['Mañana · 7:00 a. m. a 3:00 p. m.', 'Tarde · 3:00 p. m. a 11:00 p. m.', 'Noche · 11:00 p. m. a 7:00 a. m.', 'Rotativo'],
    labCuenta: 'Inversiones BA AR, S.R.L.', // cuenta de La Barra en Laboratorios Referencia (solo la ve RRHH)
    pagina: 'lb.html', // página propia: el enlace por WhatsApp muestra Grupo La Barra
    marca: { nombre: 'Grupo La Barra', razon: 'Grupo La Barra', logo: 'LB', firmaRRHH: 'RRHH – Grupo La Barra' },
    colores: { pri: '#C91017', osc: '#981017', suave: '#FFF0F0' },
    firma: 'digital',
    formDeclaracion: 'labarra',
    plantillas: {},
    docs: ['datos', 'cedula', 'foto', 'estudios', 'conducta', 'ars', 'banco', 'declaracion', 'referencia', 'laboratorio', 'induccion'],
    orden: ['datos', 'cedula', 'referencia', 'laboratorio', 'evaluacion', 'foto', 'estudios', 'conducta', 'ars', 'banco', 'declaracion', 'induccion'],
    ajustes: {
      declaracion: { titulo: 'Declaración de relaciones e información personal', corto: 'Declaración' },
      referencia: { titulo: 'Referencia laboral (último trabajo)' }
    },
    tiendas: ['La Barra Atala', 'La Barra Atalaya', 'La Barra Miraflores', 'Zona Presidente', 'Food Shop Miraflores', 'Car Wash Miraflores'],
    tiendasPopular: ['Food Shop Miraflores', 'Car Wash Miraflores', 'Zona Presidente'],
    puestos: [
      { nombre: 'Colaborador de línea', salario: '17,701.25', propina: '5,000', propinaDespues: '5,000' },
      { nombre: 'Sandwichero/a', salario: '17,701.25', propina: '5,000', propinaDespues: '7,500', entrenamientoCompleto: '3 meses' },
      { nombre: 'Líder de turno', salario: '17,701.25', propina: '', propinaDespues: '' },
      { nombre: 'Lavador', salario: '16,993.20', propina: '', propinaDespues: '', sinPropina: true, comision: 25 }
    ],
    vacante: { posicion: 'Colaborador de línea', salario: '17,701.25', contratoMeses: 0 },
    protocoloUrl: ''
  }
};

/* Puesto de La Barra por nombre ('Servicio al cliente' es el nombre anterior de 'Colaborador de línea') */
function puestoDe(clienteId, nombre) {
  var c = CLIENTES[clienteId] || {}, n = String(nombre || '').toLowerCase();
  if (n === 'servicio al cliente') n = 'colaborador de línea';
  return (c.puestos || []).filter(function (p) { return p.nombre.toLowerCase() === n; })[0] || null;
}
/* Texto del entrenamiento y día libre (La Barra: 15 días para todos; sandwichero: entrenamiento completo de 3 meses) */
function textoEntrenamiento(clienteId, posicion) {
  var c = CLIENTES[clienteId] || {}, p = puestoDe(clienteId, posicion) || {};
  if (!c.diaLibreTrasDias) return '';
  return p.entrenamientoCompleto ?
    'Su entrenamiento completo toma ' + p.entrenamientoCompleto + '. A los primeros ' + c.diaLibreTrasDias + ' días, su líder le asigna su día libre semanal.' :
    'Su entrenamiento dura ' + c.diaLibreTrasDias + ' días. Al completarlo, su líder le asigna su día libre semanal.';
}
/* Puestos con comisión (Car Wash: lavador). Explica la comisión y el salario mínimo garantizado. */
function textoComision(clienteId, posicion) {
  var p = puestoDe(clienteId, posicion) || {};
  if (!p.comision) return '';
  return 'Gana el ' + p.comision + '% de cada factura de lavado, calculado antes del ITBIS. ' +
    'Si en el mes sus comisiones no llegan al salario mínimo (RD$' + p.salario + '), la empresa le completa hasta ese mínimo. ' +
    'Si sus comisiones pasan el mínimo, cobra el total de lo que generó.';
}
/* Empresa a nombre de la cual se genera el referimiento del laboratorio (solo RRHH) */
function cuentaLab(clienteId) { var c = CLIENTES[clienteId] || {}; return c.labCuenta || EMPRESA.razon; }

/* Salario quincenal aproximado después de AFP (2.87%) y SFS (3.04%), y del ISR si aplica (escala anual DGII). */
function numeroRD(v) { return parseFloat(String(v || '').replace(/[^0-9.]/g, '')) || 0; }
function formatoRD(n) { return 'RD$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function netoQuincenal(salario) {
  var s = numeroRD(salario); if (!s) return null;
  var tss = Math.min(s, 232230) * 0.0304 + Math.min(s, 464460) * 0.0287, anual = (s - tss) * 12, isr = 0;
  if (anual > 867123.01) isr = 79776 + (anual - 867123) * 0.25;
  else if (anual > 624329.01) isr = 31216 + (anual - 624329) * 0.20;
  else if (anual > 416220.01) isr = (anual - 416220) * 0.15;
  var neto = s - tss - isr / 12;
  return { bruto: s / 2, aportes: tss / 2, isr: isr / 24, neto: neto / 2 };
}

/* Empresa que contrata y firma los mensajes: La Barra (directo) o Asesores Técnicos (tercerización) */
function empleador(clienteId) { var c = CLIENTES[clienteId]; return (c && c.marca) ? c.marca : { nombre: EMPRESA.nombre, razon: EMPRESA.razon, logo: 'ATE', firmaRRHH: EMPRESA.firmaRRHH }; }
function bancoDeTienda(clienteId, tienda) { var c = CLIENTES[clienteId] || {}; if (!c.tiendas) return 'Banco Popular'; return (c.tiendasPopular || []).indexOf(tienda) >= 0 ? 'Banco Popular' : 'Banco BHD'; }

var DOCS = [
  { id: 'foto', n: 1, titulo: 'Foto 2x2 con fondo blanco', tipo: 'archivo', max: 1, soloImagen: true,
    ayuda: 'Foto de frente, con fondo blanco. Sin gorra ni lentes oscuros.' },
  { id: 'solicitud', n: 2, titulo: 'Solicitud de empleo', tipo: 'formulario', max: 3 },
  { id: 'declaracion', n: 3, titulo: 'Formulario de declaración de relaciones personales y comerciales', corto: 'Formulario de conocimiento', tipo: 'formulario', max: 3 },
  { id: 'cedula', n: 4, titulo: 'Cédula de identidad (ambos lados)', tipo: 'archivo', max: 2, lados: ['Frente', 'Parte de atrás'],
    ayuda: 'Suba una foto de cada lado. Que se lea bien y se vean las 4 esquinas.' },
  { id: 'estudios', n: 5, titulo: 'Constancia de estudios', tipo: 'archivo', max: 3,
    ayuda: 'Título, récord de notas o certificación del centro de estudios.' },
  { id: 'conducta', n: 6, titulo: 'Carta de buena conducta', tipo: 'archivo', max: 2,
    ayuda: 'Tiene un costo de RD$800 y se saca en la Procuraduría General de la República. Puede pedirla en línea con el botón de abajo.',
    enlace: { texto: 'Solicitar en línea (PGR)', url: 'https://portal.servicios.pgr.gob.do/certificadonoantecedentespenales/visualizarcnap' } },
  { id: 'banco', n: 7, titulo: 'Constancia bancaria del Banco Popular', tipo: 'archivo', max: 2,
    ayuda: 'Debe verse su nombre y su número de cuenta.',
    noAplica: 'No tengo cuenta en el Banco Popular',
    noAplicaMsg: 'Está bien. Le orientaremos para abrirla el día de su ingreso.' },
  { id: 'ars', n: 8, titulo: 'Seguro médico (ARS)', tipo: 'archivo', max: 2, lados: ['Frente', 'Parte de atrás'],
    ayuda: 'Si tiene ARS, suba una foto de cada lado de su carnet.',
    noAplica: 'No tengo ARS',
    noAplicaMsg: 'No se preocupe. Nosotros le haremos la solicitud de afiliación a una ARS cuando ingrese.' },
  { id: 'laboratorio', n: 9, titulo: 'Evaluación pre empleo', tipo: 'laboratorio' },
  { id: 'referencia', n: 10, titulo: 'Contacto de su anterior supervisor', tipo: 'referencia' },
  { id: 'covid', n: 11, titulo: 'Constancia de vacunación Covid-19 (opcional)', corto: 'Vacuna Covid-19', tipo: 'archivo', max: 2,
    ayuda: 'No es obligatoria. Si la tiene, súbala: puede ser una foto de la tarjeta o una captura legible. Si la perdió, puede ver su certificado digital en la página del Gobierno con su cédula.',
    enlace: { texto: 'Ver mi certificado digital (Vacúnate RD)', url: 'https://vacunate.gob.do' },
    noAplica: 'No la tengo',
    noAplicaMsg: 'Está bien, no es obligatoria. Puede seguir con su proceso.' },
  { id: 'datos', n: 12, titulo: 'Sus datos y contactos', corto: 'Datos y contactos', tipo: 'datos' },
  { id: 'induccion', n: 13, titulo: 'Conozca La Barra (inducción)', corto: 'Inducción', tipo: 'induccion' }
];
var DOCS_BASE = ['foto', 'solicitud', 'declaracion', 'cedula', 'estudios', 'conducta', 'banco', 'ars', 'laboratorio', 'referencia', 'covid'];

/* Documentos de un expediente según su cliente (con número y textos propios de ese cliente y tienda) */
function docsDe(rec) {
  var cli = CLIENTES[rec.cliente] || {}, ids = cli.docs || DOCS_BASE;
  return ids.map(function (id, i) {
    var d = mezclar(docPorId(id), (cli.ajustes || {})[id] || {}); d.n = i + 1;
    if (id === 'banco' && cli.tiendas) {
      var b = bancoDeTienda(rec.cliente, rec.tienda);
      d.titulo = 'Constancia de cuenta · ' + b; d.corto = 'Cuenta ' + b;
      d.ayuda = 'Debe verse su nombre y su número de cuenta de ' + b + '. Nunca envíe PIN ni contraseñas.';
      d.noAplica = 'No tengo cuenta en ' + b + ': necesito abrirla';
      d.noAplicaMsg = 'Está bien. Le enviaremos aquí una carta para que abra su cuenta en ' + b + '. Cuando la abra, vuelva a este paso y suba la constancia.';
    }
    return d;
  });
}
function docDe(rec, id) { var l = docsDe(rec); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
function ordenDe(rec) {
  var cli = CLIENTES[rec.cliente] || {}, ids = docsDe(rec).map(function (d) { return d.id; });
  return (cli.orden || ORDEN_CANDIDATO).filter(function (x) { return x === 'evaluacion' ? !!(rec.evaluacion && rec.evaluacion.url) : ids.indexOf(x) >= 0; });
}

/* Orden en que el candidato ve los pasos: cédula, y luego lo que toma tiempo (referencia y laboratorio). */
var ORDEN_CANDIDATO = ['cedula', 'referencia', 'laboratorio', 'evaluacion', 'foto', 'solicitud', 'declaracion', 'estudios', 'conducta', 'banco', 'ars', 'covid'];

/* Número de paso tal como lo ve el candidato */
function numeroPaso(rec, id) { return ordenDe(rec).indexOf(id) + 1; }

function docPorId(id) { for (var i = 0; i < DOCS.length; i++) if (DOCS[i].id === id) return DOCS[i]; return null; }

/* Prueba interna de laboratorio. NUNCA se muestra al candidato. */
function pruebaLaboratorio(sexo) { return sexo === 'F' ? 'Panel 2 + BHCG' : 'Panel 2'; }

function formatoCedula(c) { var d = String(c || '').replace(/\D/g, ''); return d.length === 11 ? d.slice(0, 3) + '-' + d.slice(3, 10) + '-' + d.slice(10) : String(c || '').trim(); }

function ahoraISO() { return new Date().toISOString(); }

function generarToken(n) {
  var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789', s = '';
  for (var i = 0; i < (n || 24); i++) s += abc.charAt(Math.floor(Math.random() * abc.length));
  return s;
}

function nuevoCandidato(d) {
  var cli = CLIENTES[d.cliente];
  if (!cli) throw new Error('Cliente no válido');
  if (!d.nombre) throw new Error('Falta el nombre');
  if (d.sexo !== 'F' && d.sexo !== 'M') throw new Error('Indique el sexo (uso interno)');
  if (cli.tiendas && cli.tiendas.indexOf(d.tienda) < 0) throw new Error('Elija la tienda');
  if (cli.turnos && !String(d.turno || '').trim()) throw new Error('Indique el turno');
  var rec = {
    id: 'C' + Date.now().toString(36).toUpperCase() + generarToken(3).toUpperCase(),
    token: generarToken(28),
    creado: ahoraISO(),
    actualizado: ahoraISO(),
    cliente: d.cliente,
    nombre: String(d.nombre).trim(),
    cedula: formatoCedula(d.cedula),
    cedulaVence: String(d.cedulaVence || '').trim(),
    plazoExtraDias: 0,
    tareas: { ars: false, banco: false },
    telefono: String(d.telefono || '').trim(),
    correo: String(d.correo || '').trim(),
    sexo: d.sexo,
    tienda: String(d.tienda || '').trim(),
    turno: String(d.turno || '').trim(),
    lider: String(d.lider || '').trim(),
    liderTelefono: String(d.liderTelefono || '').trim(),
    vacante: {
      posicion: d.posicion || cli.vacante.posicion,
      salario: d.salario || cli.vacante.salario,
      contratoMeses: cli.directo ? 0 : Number(d.contratoMeses || cli.vacante.contratoMeses || 6),
      propina: String(d.propina || '').trim(),
      propinaDespues: String(d.propinaDespues || '').trim()
    },
    estado: 'activo',          // activo | listo | enviado_cliente | descartado
    enviadoEn: '',             // cuando el candidato presiona "Enviar expediente"
    docs: {},
    lab: { prueba: pruebaLaboratorio(d.sexo), referimiento: false, referimientoEn: '', referimientoArchivo: null,
           asistio: false, fechaAsistencia: '', resultado: '', resultadoArchivo: null, notas: '' },
    referencia: { verificada: false, resultado: '', fecha: '', contacto: '', comentarios: '', verificadoPor: '' },
    familiares: { declara: '', detalle: '', verificado: false, conflicto: false, notas: '' },
    cartaBancoArchivo: null,
    evaluacion: d.evaluacionUrl ? { url: String(d.evaluacionUrl).trim(), nombre: String(d.evaluacionNombre || '').trim() } : {},
    notas: '',
    historial: []
  };
  DOCS.forEach(function (doc) { rec.docs[doc.id] = { estado: 'pendiente', archivos: [], datos: {}, nota: '', actualizado: '' }; });
  registrar(rec, 'Candidato creado y enlace generado');
  return rec;
}

function registrar(rec, msg) {
  rec.historial = rec.historial || [];
  rec.historial.push({ t: ahoraISO(), msg: msg });
  rec.actualizado = ahoraISO();
}

/* ¿El candidato ya hizo su parte en este paso? */
function pasoHecho(rec, docId) {
  var d = rec.docs[docId], def = docDe(rec, docId) || docPorId(docId);
  if (!d || !def) return false;
  if (d.estado === 'rechazado') return false;
  if (def.tipo === 'laboratorio') return !!rec.lab.asistio;
  if (def.tipo === 'datos' || def.tipo === 'induccion') return !!(d.datos && d.datos.completo);
  if (def.tipo === 'referencia') { var dr = datosRef(rec), r0 = dr.refs && dr.refs[0]; if (dr.primerEmpleo) return !!(r0 && r0.nombre && r0.telefono && (r0.relacion || dr.desdeSolicitud)); return !!(r0 && r0.nombre && r0.telefono && r0.empresa && r0.trabajaAun); }
  if (d.datos && d.datos.noAplica) return true;
  if (def.id === 'declaracion' && !(d.datos && d.datos.familiares)) return false;
  if (def.lados && d.estado !== 'aprobado') {
    var ls = (d.archivos || []).map(function (a) { return a.lado; });
    return def.lados.every(function (l) { return ls.indexOf(l) >= 0; }) || (d.archivos || []).some(function (a) { return /pdf/.test(a.mime || ''); });
  }
  return d.archivos && d.archivos.length > 0;
}

/* Referencia: si el candidato marcó "primer empleo" en la solicitud, sus referencias personales de la solicitud cuentan */
function datosRef(rec) {
  var d = (rec.docs.referencia && rec.docs.referencia.datos) || {};
  if (d.refs && d.refs.length) return d;
  var s = (rec.docs.solicitud && rec.docs.solicitud.datos) || {}, f = s.formulario || s;
  if (f && f.primerEmpleo) return { primerEmpleo: true, desdeSolicitud: true, refs: (f.refPersonales || []).filter(function (x) { return x && x.nombre; }).map(function (x) { return { nombre: x.nombre, telefono: x.telefono || '', relacion: x.relacion || '', ocupacion: x.ocupacion || '' }; }) };
  return d;
}
/* Tareas administrativas del primer día */
function tareasIngreso(rec) {
  var c = CLIENTES[rec.cliente] || {}, talla = (((rec.docs.datos || {}).datos) || {}).talla || (((rec.docs.induccion || {}).datos) || {}).talla;
  return c.directo ?
    [['tss', 'Alta en la TSS'], ['nomina', 'Registro en la nómina'], ['ponche', 'Registro en el ponche'], ['uniforme', 'Uniforme entregado' + (talla ? ' (talla ' + talla + ')' : '')], ['cartaNomina', 'Carta de nómina enviada']] :
    [['tss', 'Alta en la TSS'], ['nomina', 'Registro en la nómina'], ['cartaNomina', 'Carta de nómina enviada'], ['uniforme', 'T-shirt y carnet entregados' + (talla ? ' (talla ' + talla + ')' : '')]];
}
function progreso(rec) {
  var h = 0;
  var lista = docsDe(rec);
  lista.forEach(function (doc) { if (pasoHecho(rec, doc.id)) h++; });
  return { hechos: h, total: lista.length, pct: Math.round(h * 100 / lista.length) };
}

function venceEn(rec) { return new Date(new Date(rec.creado).getTime() + (EMPRESA.plazoDias + Number(rec.plazoExtraDias || 0) + diasEnPausa(rec)) * 86400000).toISOString(); }
function cedulaVencida(rec) { return !!rec.cedulaVence && new Date(rec.cedulaVence + 'T23:59:59') < new Date(); }
function alertas(rec) {
  var a = [], ref = (datosRef(rec).refs || [])[0] || {}, t = rec.tareas || {};
  if (cedulaVencida(rec)) a.push({ t: 'Cédula vencida', mal: true });
  if (datosRef(rec).primerEmpleo) a.push({ t: 'Primer empleo: verificar referencia personal' });
  else if (ref.trabajaAun === 'si') a.push({ t: 'Aún trabaja con la referencia', mal: true });
  if (rec.familiares.declara === 'si') a.push({ t: 'Familiar en la empresa', mal: true });
  if ((rec.docs.ars.datos || {}).noAplica && !t.ars) a.push({ t: 'Afiliar a ARS' });
  var cliA = CLIENTES[rec.cliente] || {};
  if ((rec.docs.banco.datos || {}).noAplica && !t.banco) a.push({ t: cliA.tiendas ? (rec.cartaBancoArchivo ? 'Cuenta ' + bancoDeTienda(rec.cliente, rec.tienda) + ' en trámite' : 'Enviar carta ' + bancoDeTienda(rec.cliente, rec.tienda)) : 'Abrir cuenta Popular' });
  return a;
}

/* Revisión de depuración: lo que debe estar OK antes de enviar al cliente */
function depuracion(rec) {
  var docsOk = true, pendientesRevision = 0;
  docsDe(rec).forEach(function (doc) {
    if (doc.tipo === 'laboratorio' || doc.tipo === 'referencia' || doc.tipo === 'induccion' || doc.tipo === 'datos') return;
    var d = rec.docs[doc.id];
    if (d.datos && d.datos.noAplica) return;
    if (d.estado !== 'aprobado') { docsOk = false; if (d.estado === 'recibido') pendientesRevision++; }
  });
  var lab = rec.lab.resultado === 'apto' ? 'ok' : (rec.lab.resultado === 'no_apto' ? 'mal' : 'pendiente');
  var ref = rec.referencia.verificada ? (rec.referencia.resultado === 'negativa' ? 'mal' : 'ok') : 'pendiente';
  var fam = rec.familiares.verificado ? (rec.familiares.conflicto ? 'mal' : 'ok') : 'pendiente';
  var docs = docsOk ? 'ok' : 'pendiente', ev = rec.evaluacion || {};
  var eva = !ev.url ? 'na' : ev.completadaEn ? 'ok' : 'pendiente'; // constancia de conocimientos: sin nota
  return { docs: docs, pendientesRevision: pendientesRevision, lab: lab, referencia: ref, familiares: fam, evaluacion: eva,
           listo: docs === 'ok' && lab === 'ok' && ref === 'ok' && fam === 'ok' && (eva === 'ok' || eva === 'na') };
}

function etapa(rec) {
  if (rec.estado === 'descartado') return { clave: 'descartado', texto: 'Descartado' };
  if (rec.estado === 'enviado_cliente') return { clave: 'enviado_cliente', texto: 'Enviado al cliente' };
  if (rec.listoIngreso && rec.listoIngreso.en) { var ti = tareasIngreso(rec), th = ti.filter(function (x) { return (rec.tareas || {})[x[0]]; }).length; return { clave: 'ingreso', texto: th === ti.length ? 'Ingresado' : 'Listo para ingreso · ' + th + '/' + ti.length }; }
  if (rec.estado === 'listo') return { clave: 'listo', texto: 'Expediente listo' };
  if (rec.pausa && rec.pausa.activa) return { clave: 'pausa', texto: 'En pausa' };
  if (rec.enviadoEn) return { clave: 'depuracion', texto: 'En depuración' };
  var p = progreso(rec);
  if (p.hechos === 0) return { clave: 'enlace', texto: 'Enlace enviado' };
  return { clave: 'completando', texto: 'Completando ' + p.hechos + '/' + p.total };
}

/* Lo que le toca a RRHH hoy con este candidato (pantalla "Hoy") */
function pendientesHoy(rec) {
  if (rec.estado === 'descartado' || rec.estado === 'enviado_cliente' || (rec.pausa && rec.pausa.activa)) return [];
  var out = [], dep = depuracion(rec), ahora = Date.now(), dia = 86400000, lab = rec.lab || {};
  function add(t, prio, tipo) { out.push({ t: t, p: prio, tipo: tipo }); }
  var ing = rec.ingreso || {};
  if (ing.fecha) {
    var hoy0 = new Date(); hoy0.setHours(0, 0, 0, 0);
    var dif = Math.round((new Date(ing.fecha + 'T00:00:00') - hoy0) / dia);
    if (dif === 0) add('Ingresa HOY', 1, 'ingreso'); else if (dif === 1) add((rec.mensajes || {}).ingreso ? 'Ingresa mañana' : 'Ingresa mañana: enviar mensaje de ingreso', 1, 'ingreso');
    if (dif >= 0 && docDe(rec, 'induccion') && !pasoHecho(rec, 'induccion')) add('No ha confirmado la inducción', 2, 'ingreso');
  }
  if (dep.pendientesRevision) add('Revisar ' + dep.pendientesRevision + ' documento' + (dep.pendientesRevision > 1 ? 's' : ''), 2, 'docs');
  var dr = datosRef(rec);
  if (!rec.referencia.verificada && dr.refs && dr.refs.length && dr.refs[0].nombre) add('Llamar ' + (dr.primerEmpleo ? 'referencia personal' : 'referencia laboral'), 2, 'ref');
  if (docDe(rec, 'laboratorio')) {
    if (!lab.referimiento) add('Generar referimiento de laboratorio', 2, 'lab');
    else if (!lab.asistio) { var dl = lab.referimientoEn ? Math.floor((ahora - new Date(lab.referimientoEn).getTime()) / dia) : 0; if (dl >= 2) add('Lleva ' + dl + ' días sin ir al laboratorio', 2, 'lab'); }
    else if (!lab.resultado) add('Subir resultado del laboratorio', 2, 'lab');
  }
  if (rec.familiares.declara === 'si' && !rec.familiares.verificado) add('Verificar familiares', 3, 'fam');
  if (!rec.enviadoEn && rec.estado === 'activo') {
    if (new Date(venceEn(rec)).getTime() < ahora) add('Plazo vencido', 1, 'plazo');
    else if (rec.actualizado && ahora - new Date(rec.actualizado).getTime() > dia) add('Sin avanzar desde hace ' + Math.floor((ahora - new Date(rec.actualizado).getTime()) / dia) + ' día(s): recordatorio', 3, 'plazo');
  }
  if (rec.listoIngreso && rec.listoIngreso.en) { var ti = tareasIngreso(rec), th = ti.filter(function (x) { return (rec.tareas || {})[x[0]]; }).length; if (th < ti.length) add('Tareas de ingreso ' + th + '/' + ti.length, 3, 'ingreso'); }
  return out.sort(function (a, b) { return a.p - b.p; });
}
function resumen(rec) {
  var p = progreso(rec), dep = depuracion(rec);
  return { id: rec.id, nombre: rec.nombre, cedula: rec.cedula, telefono: rec.telefono, cliente: rec.cliente, tienda: rec.tienda || '', turno: rec.turno || '',
           posicion: rec.vacante.posicion, creado: rec.creado, actualizado: rec.actualizado, vence: venceEn(rec),
           enviadoEn: rec.enviadoEn, estado: rec.estado, etapa: etapa(rec), progreso: p, depuracion: dep,
           familiaresDeclara: rec.familiares.declara, alertas: alertas(rec), hoy: pendientesHoy(rec),
           ingreso: rec.ingreso && rec.ingreso.sucursal ? { sucursal: rec.ingreso.sucursal, direccion: rec.ingreso.direccion || '' } : null };
}

/* Lo único que ve el candidato (sin sexo, sin tipo de prueba, sin notas internas) */
function asegurarDocs(rec) { docsDe(rec).forEach(function (doc) { if (!rec.docs[doc.id]) rec.docs[doc.id] = { estado: 'pendiente', archivos: [], datos: {}, nota: '', actualizado: '' }; }); }

function vistaCandidato(rec) {
  asegurarDocs(rec);
  var docs = {}, defs = docsDe(rec), emp = empleador(rec.cliente);
  defs.forEach(function (doc) {
    var d = rec.docs[doc.id];
    docs[doc.id] = { estado: d.estado, nota: d.estado === 'rechazado' ? d.nota : '', datos: limpiarDatosCand(d.datos),
                     archivos: (d.archivos || []).map(function (a) { return { nombre: a.nombre, lado: a.lado || '' }; }), hecho: pasoHecho(rec, doc.id) };
  });
  if (docs.referencia) { var drv = datosRef(rec); if (drv.desdeSolicitud) docs.referencia.datos = { primerEmpleo: true, refs: drv.refs }; }
  return { nombre: rec.nombre, cedula: rec.cedula, telefono: rec.telefono, correo: rec.correo, cliente: rec.cliente, vacante: rec.vacante, creado: rec.creado, vence: venceEn(rec),
           tienda: rec.tienda || '', turno: rec.turno || '', lider: rec.lider || '', liderTelefono: rec.liderTelefono || '', banco: bancoDeTienda(rec.cliente, rec.tienda), empleador: emp, defs: defs, orden: ordenDe(rec),
           cartaBanco: !!rec.cartaBancoArchivo, ingreso: rec.ingreso && rec.ingreso.fecha ? rec.ingreso : null, listoIngreso: !!(rec.listoIngreso && rec.listoIngreso.en), pausa: rec.pausa && rec.pausa.activa ? { motivo: rec.pausa.mensaje || '' } : null,
           enviadoEn: rec.enviadoEn, cerrado: rec.estado !== 'activo', docs: docs, progreso: progreso(rec),
           lab: { listo: !!rec.lab.referimiento, referimiento: !!rec.lab.referimientoArchivo, asistio: !!rec.lab.asistio, fechaAsistencia: rec.lab.fechaAsistencia },
           evaluacion: rec.evaluacion && rec.evaluacion.url ? { url: rec.evaluacion.url, nombre: rec.evaluacion.nombre || '', instrucciones: rec.evaluacion.instrucciones || '',
             abierta: !!rec.evaluacion.abiertaEn, completada: !!rec.evaluacion.completadaEn } : null };
}
function limpiarDatosCand(d) { var o = {}; for (var k in (d || {})) if (k !== 'formulario') o[k] = d[k]; return o; }

function exigirAbierto(rec) {
  if (rec.estado !== 'activo') throw new Error('Este expediente ya fue cerrado. Si necesita ayuda, escríbanos por WhatsApp.');
  if (rec.pausa && rec.pausa.activa) throw new Error('Su proceso está en pausa. Le avisaremos cuando pueda continuar.');
}
/* Pausa: mientras está en pausa el plazo no corre (se suman los días al reanudar) */
function diasEnPausa(rec) { return rec.pausa && rec.pausa.activa && rec.pausa.desde ? Math.max(0, (Date.now() - new Date(rec.pausa.desde).getTime()) / 86400000) : 0; }

function aplicarSubida(rec, docId, archivos, datos, reemplazar, porAdmin) {
  if (!porAdmin) exigirAbierto(rec);
  asegurarDocs(rec);
  var def = docDe(rec, docId) || docPorId(docId);
  if (def && def.tipo === 'induccion' && datos && datos.compromiso) {
    /* Compromiso de integridad firmado: PDF dentro del paso de inducción */
    var dI = rec.docs[docId], di = dI.datos || {};
    dI.archivos = archivos; di.compromiso = { codigo: datos.compromiso.codigo || '', firmadoEn: datos.compromiso.firmadoEn || ahoraISO(), dispositivo: datos.compromiso.dispositivo || '' };
    if (di.modulosTotal && (di.leidos || []).length >= di.modulosTotal && di.quiz && (!di.requiereProtocolo || di.protocolo) && !di.completo) { di.completo = true; registrar(rec, 'Candidato completó la inducción'); }
    dI.datos = di; dI.actualizado = ahoraISO(); registrar(rec, 'Candidato firmó el compromiso de integridad'); return;
  }
  if (!def || ['laboratorio', 'referencia', 'datos', 'induccion'].indexOf(def.tipo) >= 0) throw new Error('Paso no válido');
  var d = rec.docs[docId];
  if (def.lados && archivos.length && archivos[0].lado) {
    var nuevos = archivos.map(function (a) { return a.lado; });
    d.archivos = (reemplazar ? [] : d.archivos).filter(function (a) { return nuevos.indexOf(a.lado) < 0; }).concat(archivos);
  } else {
    if (reemplazar || d.estado === 'rechazado') d.archivos = [];
    d.archivos = d.archivos.concat(archivos);
  }
  if (d.archivos.length > (def.max || 1)) d.archivos = d.archivos.slice(-(def.max || 1));
  d.datos = mezclar(d.datos || {}, datos || {}); delete d.datos.noAplica;
  d.estado = porAdmin ? 'aprobado' : 'recibido'; d.nota = ''; d.actualizado = ahoraISO();
  if (docId === 'declaracion' && d.datos.familiares) { rec.familiares.declara = d.datos.familiares; rec.familiares.detalle = d.datos.familiaresDetalle || ''; }
  registrar(rec, (porAdmin ? 'RRHH subió: ' : 'Candidato subió: ') + def.titulo);
}

function aplicarDatos(rec, docId, datos) {
  exigirAbierto(rec);
  asegurarDocs(rec);
  var def = docDe(rec, docId) || docPorId(docId); if (!def) throw new Error('Paso no válido');
  var d = rec.docs[docId];
  if (def.tipo === 'datos') {
    var x = datos || {}, falta = [];
    [['nacimiento', 'fecha de nacimiento'], ['correo', 'correo'], ['direccion', 'dirección'], ['emergenciaNombre', 'contacto de emergencia'], ['emergenciaTelefono', 'teléfono de emergencia']].forEach(function (c) { if (!String(x[c[0]] || '').trim()) falta.push(c[1]); });
    if (x.salud !== 'si' && x.salud !== 'no') falta.push('si padece alguna enfermedad');
    if (x.salud === 'si' && !String(x.saludDetalle || '').trim()) falta.push('cuál enfermedad');
    if (!x.consentimiento) falta.push('la autorización de uso de datos');
    if (falta.length) throw new Error('Complete: ' + falta.join(', '));
    d.datos = mezclar(x, { completo: true, guardadoEn: ahoraISO() }); d.estado = 'recibido'; d.actualizado = ahoraISO();
    if (x.correo && !rec.correo) rec.correo = String(x.correo).trim();
    registrar(rec, 'Candidato completó sus datos y contactos');
    return;
  }
  if (def.tipo === 'induccion') {
    var di = d.datos || {}; di.leidos = di.leidos || [];
    if (datos.modulo && di.leidos.indexOf(datos.modulo) < 0) di.leidos.push(datos.modulo);
    if (datos.quiz) { di.quiz = { respuestas: datos.quiz.respuestas || {}, correctas: Number(datos.quiz.correctas || 0), total: Number(datos.quiz.total || 0), en: ahoraISO() }; registrar(rec, 'Candidato respondió el cuestionario de inducción: ' + di.quiz.correctas + '/' + di.quiz.total); }
    if (datos.protocolo) di.protocolo = ahoraISO();
    var modTotal = Number(datos.modulosTotal || di.modulosTotal || 0); if (modTotal) di.modulosTotal = modTotal;
    if (datos.talla) di.talla = String(datos.talla).slice(0, 8);
    var reqComp = rec.cliente === 'labarra';
    var listo = di.modulosTotal && di.leidos.length >= di.modulosTotal && di.quiz && (!reqComp || di.compromiso) && (!datos.requiereProtocolo && !di.requiereProtocolo || di.protocolo);
    if (datos.requiereProtocolo) di.requiereProtocolo = true;
    if (listo && !di.completo) { di.completo = true; registrar(rec, 'Candidato completó la inducción'); }
    d.datos = di; d.actualizado = ahoraISO(); rec.actualizado = ahoraISO();
    return;
  }
  if (def.tipo === 'laboratorio') {
    if (!rec.lab.referimiento) throw new Error('Su evaluación todavía no está lista. Le avisaremos.');
    rec.lab.asistio = true; rec.lab.fechaAsistencia = datos.fecha || ahoraISO().slice(0, 10);
    d.estado = 'recibido'; d.actualizado = ahoraISO();
    registrar(rec, 'Candidato confirmó que se realizó la evaluación pre empleo (' + rec.lab.fechaAsistencia + ')');
    return;
  }
  if (def.tipo === 'referencia') {
    var refs = (datos.refs || []).filter(function (r) { return r && r.nombre; });
    if (datos.primerEmpleo) {
      if (!refs.length || !refs[0].telefono || !refs[0].relacion) throw new Error('Escriba el nombre, teléfono y relación de su referencia personal');
      d.datos = { primerEmpleo: true, refs: refs }; d.estado = 'recibido'; d.actualizado = ahoraISO();
      registrar(rec, 'Candidato indicó que es su primer empleo y envió referencias personales');
      return;
    }
    if (!refs.length || !refs[0].telefono || !refs[0].empresa) throw new Error('Escriba el nombre, teléfono y empresa de su supervisor');
    if (!refs[0].trabajaAun) throw new Error('Indique si todavía trabaja en esa empresa');
    d.datos = { refs: refs }; d.estado = 'recibido'; d.actualizado = ahoraISO();
    registrar(rec, 'Candidato envió contacto de referencia laboral');
    return;
  }
  if (datos.noAplica) {
    if (!def.noAplica) throw new Error('Este documento es obligatorio');
    d.datos = { noAplica: true }; d.archivos = []; d.estado = 'recibido'; d.actualizado = ahoraISO();
    registrar(rec, 'Candidato indicó: ' + def.noAplica);
    return;
  }
  d.datos = mezclar(d.datos || {}, datos);
  if (docId === 'declaracion' && d.datos.familiares) { rec.familiares.declara = d.datos.familiares; rec.familiares.detalle = d.datos.familiaresDetalle || ''; }
  d.actualizado = ahoraISO(); rec.actualizado = ahoraISO();
}

function aplicarEvaluacion(rec, accion) {
  exigirAbierto(rec);
  var ev = rec.evaluacion || {}; if (!ev.url) throw new Error('No tiene evaluación asignada.');
  if (accion === 'abrir') { if (!ev.abiertaEn) { ev.abiertaEn = ahoraISO(); registrar(rec, 'Candidato abrió la evaluación del puesto'); } }
  else if (accion === 'completar') { ev.completadaEn = ahoraISO(); registrar(rec, 'Candidato indicó que completó la evaluación del puesto'); }
  else throw new Error('Acción no válida');
  rec.evaluacion = ev; rec.actualizado = ahoraISO();
}

/* Archivos de RRHH (CV y reportes de evaluación): solo los ve RRHH y van en el expediente */
var TIPOS_RRHH = { cv: { n: 0, titulo: 'Currículum (CV)' }, reportes: { n: 12, titulo: 'Reportes de evaluación' }, psico: { n: 13, titulo: 'Evaluaciones psicométricas' } };
function aplicarRRHH(rec, tipo, metas) {
  if (!TIPOS_RRHH[tipo]) throw new Error('Tipo no válido');
  rec.rrhh = rec.rrhh || {}; rec.rrhh[tipo] = (rec.rrhh[tipo] || []).concat(metas);
  registrar(rec, 'RRHH subió: ' + TIPOS_RRHH[tipo].titulo + ' (' + metas.length + ')');
}
function quitarRRHH(rec, tipo, fileId) {
  rec.rrhh = rec.rrhh || {}; var antes = (rec.rrhh[tipo] || []).length;
  rec.rrhh[tipo] = (rec.rrhh[tipo] || []).filter(function (a) { return a.fileId !== fileId; });
  if (rec.rrhh[tipo].length !== antes) registrar(rec, 'RRHH quitó un archivo de ' + TIPOS_RRHH[tipo].titulo + ' (sigue en Drive)');
}
function nombreRRHH(rec, tipo, idx, ext) {
  var t = TIPOS_RRHH[tipo], n = t.n < 10 ? '0' + t.n : String(t.n);
  return n + ' - ' + t.titulo + ' - ' + rec.nombre + (idx > 0 ? ' (' + (idx + 1) + ')' : '') + (ext ? '.' + ext : '');
}

function enviarExpediente(rec) {
  exigirAbierto(rec);
  var faltan = docsDe(rec).filter(function (doc) { return doc.tipo !== 'laboratorio' && doc.tipo !== 'induccion' && !pasoHecho(rec, doc.id); });
  if (faltan.length) throw new Error('Le falta completar: ' + faltan.map(function (f) { return f.n + '. ' + (f.corto || f.titulo); }).join(', '));
  rec.enviadoEn = ahoraISO();
  registrar(rec, 'Candidato envió su expediente: "Documentos enviados completos"');
}

var ASPECTOS_REF = ['Puntualidad', 'Responsabilidad', 'Calidad del trabajo', 'Comportamiento', 'Trabajo en equipo', 'Confiabilidad', 'Servicio / trato al cliente', 'Iniciativa'];
var NIVELES_REF = ['Excelente', 'Muy bueno', 'Bueno', 'Aceptable', 'Deficiente'];
/* Referencia personal (primer empleo): más corta. No puede ser familiar. */
var ASPECTOS_PERS = ['Responsabilidad', 'Honestidad', 'Puntualidad', 'Trato con las personas'];
var NIVELES_PERS = ['Excelente', 'Bueno', 'Regular', 'Malo'];
var RELACIONES_PERS = ['Amigo/a', 'Compañero/a de estudio', 'Vecino/a', 'Profesor/a', 'Otro (no familiar)'];

/* Cambios del administrador: rutas permitidas */
var RUTAS_ADMIN = /^(mensajes\.(invitacion|recordatorio|lab|ingreso|carta|reanudar)|ingreso\.(fecha|hora|sucursal|direccion)|listoIngreso|pausa|tienda|turno|lider|liderTelefono|vacante\.(propina|propinaDespues)|nombre|cedula|cedulaVence|plazoExtraDias|tareas\.(ars|banco|tss|nomina|ponche|uniforme|cartaNomina)|psico\.(enviada|completada)|telefono|correo|sexo|notas|estado|vacante\.(posicion|salario|contratoMeses)|lab\.(referimiento|referimientoEn|asistio|fechaAsistencia|resultado|notas)|evaluacion\.(url|nombre|instrucciones|resultado|nota|abiertaEn|completadaEn)|referencia\.(verificada|resultado|fecha|contacto|comentarios|verificadoPor|formulario|validacion)|familiares\.(verificado|conflicto|notas)|enviadoEn)$/;
/* ---------- Validación de referencias por otra persona (enlace con código) ---------- */
function exigirValidacion(rec, codigo) {
  var vv = (rec.referencia || {}).validacion || {};
  if (!vv.codigo || vv.codigo !== String(codigo || '')) throw new Error('Este enlace de validación no es válido. Pida uno nuevo a RRHH.');
  return vv;
}
function vistaValidacion(rec, codigo) {
  var vv = exigirValidacion(rec, codigo), c = CLIENTES[rec.cliente] || {}, rf = rec.referencia || {};
  var sol = (rec.docs.solicitud && rec.docs.solicitud.datos) || {}, f = sol.formulario || sol;
  return {
    nombre: rec.nombre, clienteNombre: c.nombre || '', posicion: (rec.vacante || {}).posicion || '',
    referencia: { formulario: rf.formulario || null, resultado: rf.resultado || '', fecha: rf.fecha || '', contacto: rf.contacto || '', comentarios: rf.comentarios || '', verificadoPor: rf.verificadoPor || '', verificada: !!rf.verificada },
    docs: { referencia: { datos: (rec.docs.referencia && rec.docs.referencia.datos) || {} }, solicitud: { datos: { formulario: { primerEmpleo: !!(f && f.primerEmpleo), refPersonales: (f && f.refPersonales) || [] } } } },
    validacion: { por: vv.por || '', solicitadaEn: vv.solicitadaEn || '', completadaEn: vv.completadaEn || '' }
  };
}
function aplicarValidacion(rec, codigo, F, resultado) {
  var vv = exigirValidacion(rec, codigo);
  if (['positiva', 'negativa', 'no_localizable'].indexOf(resultado) < 0) throw new Error('Elija el resultado de la referencia.');
  F = F || {};
  if (F.tipo === 'personal' && F.familiar === 'Sí' && resultado === 'positiva') throw new Error('Un familiar no puede ser referencia.');
  var rf = rec.referencia;
  rf.formulario = F; rf.resultado = resultado; rf.contacto = F.suministrado || ''; rf.fecha = F.fecha || ''; rf.comentarios = F.comentarios || '';
  rf.verificadoPor = F.verificadoPor || vv.por || ''; rf.verificada = true; vv.completadaEn = ahoraISO();
  registrar(rec, 'Referencia validada por ' + (rf.verificadoPor || 'validador') + ': ' + resultado);
}
function adminCambiar(rec, ruta, valor) {
  if (!RUTAS_ADMIN.test(ruta)) throw new Error('Campo no editable: ' + ruta);
  var p = ruta.split('.'), o = rec;
  for (var i = 0; i < p.length - 1; i++) { if (o[p[i]] == null) o[p[i]] = {}; o = o[p[i]]; }
  o[p[p.length - 1]] = valor;
  if (ruta === 'cedula') rec.cedula = formatoCedula(valor);
  if (ruta === 'sexo') rec.lab.prueba = pruebaLaboratorio(valor);
  if (ruta === 'lab.referimiento' && valor) rec.lab.referimientoEn = ahoraISO();
  registrar(rec, 'Admin actualizó ' + ruta + (typeof valor === 'boolean' ? (valor ? ' ✓' : ' ✗') : (ruta === 'notas' ? '' : ': ' + String(valor).slice(0, 60))));
}

function adminDocEstado(rec, docId, estado, nota) {
  asegurarDocs(rec);
  var def = docDe(rec, docId) || docPorId(docId); if (!def) throw new Error('Documento no válido');
  if (['pendiente', 'recibido', 'aprobado', 'rechazado'].indexOf(estado) < 0) throw new Error('Estado no válido');
  var d = rec.docs[docId]; d.estado = estado; d.nota = nota || ''; d.actualizado = ahoraISO();
  if (estado === 'rechazado' && rec.enviadoEn) rec.enviadoEn = ''; // vuelve al candidato
  registrar(rec, (estado === 'aprobado' ? 'Aprobado: ' : estado === 'rechazado' ? 'Rechazado: ' : 'Estado ' + estado + ': ') + def.titulo + (nota ? ' — ' + nota : ''));
}

function mezclar(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }

function nombreArchivo(rec, docId, idx, ext, lado) {
  var def = docDe(rec, docId) || docPorId(docId), n = def ? (def.n < 10 ? '0' + def.n : def.n) : '00';
  return n + ' - ' + (def ? (def.corto || def.titulo) : docId) + (lado ? ' - ' + lado : (idx > 0 ? ' (' + (idx + 1) + ')' : '')) + (ext ? '.' + ext : '');
}

/* Para documentos de dos lados (cédula, carnet ARS): asigna Frente / Parte de atrás si no viene indicado */
function asignarLados(rec, docId, archivos) {
  var def = docDe(rec, docId) || docPorId(docId); if (!def || !def.lados) return archivos;
  var usados = (rec.docs[docId].archivos || []).map(function (a) { return a.lado; });
  return (archivos || []).map(function (f) {
    if (!f.lado || def.lados.indexOf(f.lado) < 0) { f.lado = def.lados.filter(function (l) { return usados.indexOf(l) < 0; })[0] || def.lados[def.lados.length - 1]; }
    usados.push(f.lado); return f;
  });
}
function ordenarLados(def, archivos) {
  if (!def || !def.lados) return archivos || [];
  return (archivos || []).slice().sort(function (a, b) { return def.lados.indexOf(a.lado) - def.lados.indexOf(b.lado); });
}

/* ---------- Acceso individual: cada persona entra con su correo y un código ----------
   kv = almacén { get(k), set(k, v), del(k), keys() }. Lo usan el servidor y el modo demostración. */
var USUARIOS_INICIALES = [{ correo: 'aixa@alconia.com', nombre: 'Aixa Castillo', rol: 'admin' }, { correo: 'empleosinforma@gmail.com', nombre: 'Empleos Informa', rol: 'admin' }];
var SESION_DIAS = 30;
function normCorreo(c) { return String(c || '').trim().toLowerCase(); }
function authUsuarios(kv) {
  var u = null; try { u = JSON.parse(kv.get('USUARIOS') || 'null'); } catch (e) {}
  if (!u || !u.length) { u = JSON.parse(JSON.stringify(USUARIOS_INICIALES)); kv.set('USUARIOS', JSON.stringify(u)); }
  return u;
}
function authUsuario(kv, correo) { correo = normCorreo(correo); return authUsuarios(kv).filter(function (x) { return x.correo === correo; })[0] || null; }
function authLimpiar(kv, ahora) {
  kv.keys().forEach(function (k) { if (/^(SES_|COD_)/.test(k)) { try { var d = JSON.parse(kv.get(k)); if (!d || d.vence < ahora) kv.del(k); } catch (e) { kv.del(k); } } });
}
/* Devuelve el código si el correo está autorizado (para enviarlo por correo); si no, null. Nunca dice si el correo existe. */
function authPedirCodigo(kv, correo, ahora, azar) {
  correo = normCorreo(correo); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) throw new Error('Escriba un correo válido.');
  var u = authUsuario(kv, correo); if (!u) return null;
  var k = 'COD_' + correo, prev = null; try { prev = JSON.parse(kv.get(k) || 'null'); } catch (e) {}
  if (prev && prev.creado && ahora - prev.creado < 60000) throw new Error('Ya le enviamos un código. Espere un minuto para pedir otro.');
  var codigo = String(100000 + Math.floor(azar() * 900000));
  kv.set(k, JSON.stringify({ codigo: codigo, vence: ahora + 10 * 60000, creado: ahora, intentos: 0 }));
  return { codigo: codigo, usuario: u };
}
function authEntrar(kv, correo, codigo, ahora, token) {
  correo = normCorreo(correo); var k = 'COD_' + correo, d = null; try { d = JSON.parse(kv.get(k) || 'null'); } catch (e) {}
  var u = authUsuario(kv, correo);
  if (!u || !d || d.vence < ahora) throw new Error('El código venció. Pida uno nuevo.');
  if (String(codigo || '').replace(/\D/g, '') !== d.codigo) {
    d.intentos = (d.intentos || 0) + 1;
    if (d.intentos >= 5) { kv.del(k); throw new Error('Demasiados intentos. Pida un código nuevo.'); }
    kv.set(k, JSON.stringify(d)); throw new Error('Código incorrecto. Revise el correo e intente de nuevo.');
  }
  kv.del(k); authLimpiar(kv, ahora);
  kv.set('SES_' + token, JSON.stringify({ correo: correo, vence: ahora + SESION_DIAS * 86400000 }));
  return { sesion: token, correo: u.correo, nombre: u.nombre, rol: u.rol };
}
function authSesion(kv, token, ahora) {
  if (!token) return null; var d = null; try { d = JSON.parse(kv.get('SES_' + token) || 'null'); } catch (e) {}
  if (!d || d.vence < ahora) return null;
  return authUsuario(kv, d.correo);
}
function authSalir(kv, token) { if (token) kv.del('SES_' + token); }
function authGuardarUsuario(kv, yo, datos) {
  if (!yo || yo.rol !== 'admin') throw new Error('Solo una administradora puede manejar los accesos.');
  var correo = normCorreo(datos.correo), nombre = String(datos.nombre || '').trim(), rol = datos.rol === 'admin' ? 'admin' : 'rrhh';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) throw new Error('Escriba un correo válido.');
  if (!nombre) throw new Error('Escriba el nombre de la persona.');
  var lista = authUsuarios(kv).filter(function (x) { return x.correo !== correo; });
  if (correo === yo.correo && rol !== 'admin') throw new Error('No puede quitarse a sí misma el permiso de administradora.');
  lista.push({ correo: correo, nombre: nombre, rol: rol }); kv.set('USUARIOS', JSON.stringify(lista));
  return lista;
}
function authQuitarUsuario(kv, yo, correo) {
  if (!yo || yo.rol !== 'admin') throw new Error('Solo una administradora puede manejar los accesos.');
  correo = normCorreo(correo); if (correo === yo.correo) throw new Error('No puede quitarse su propio acceso.');
  var lista = authUsuarios(kv).filter(function (x) { return x.correo !== correo; });
  if (!lista.some(function (x) { return x.rol === 'admin'; })) throw new Error('Debe quedar al menos una administradora.');
  kv.set('USUARIOS', JSON.stringify(lista));
  kv.keys().forEach(function (k) { if (/^SES_/.test(k)) { try { if (JSON.parse(kv.get(k)).correo === correo) kv.del(k); } catch (e) {} } });
  return lista;
}
