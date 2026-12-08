/* Panel de administración RRHH */
(function () {
  var app = $('#app'), cfg = window.PORTAL_CONFIG || {}, KEY = (localStorage.getItem('ate_admin_key') || sessionStorage.getItem('ate_admin_key')) || '';
  var LISTA = [], REC = null, filtros = { cliente: '', etapa: '', q: '' };
  if (API.demo) $('#demo').classList.remove('hidden');

  var SES = localStorage.getItem('ate_sesion') || '', YO = null; try { YO = JSON.parse(localStorage.getItem('ate_yo') || 'null'); } catch (e) {}
  function call(a, p) { return API.call(a, Object.assign(SES ? { sesion: SES } : { key: KEY }, p || {})); }
  var MARCA0 = null, MSGS = {};
  function temaAdmin(id) {
    aplicarTema(id); var m = document.querySelector('.topbar .marca'); if (!m) return;
    if (MARCA0 === null) MARCA0 = m.innerHTML;
    var c = CLIENTES[id];
    m.innerHTML = c && c.marca ? '<div class="logo" style="background:' + c.colores.pri + '">' + esc(c.marca.logo) + '</div><div>' + esc(c.marca.nombre) + '<small>Reclutamiento · RRHH</small></div>' : MARCA0;
  }
  function enlace(rec) { return new URL(((CLIENTES[rec.cliente] || {}).pagina || 'c.html') + '?t=' + rec.token, location.href.split('?')[0].replace(/index\.html$/, '')).href; }
  function telWa(t) { var d = String(t || '').replace(/\D/g, ''); if (d.length === 10) d = '1' + d; return d; }
  function primer(n) { return String(n || '').split(' ')[0]; }
  /* En computadora se abre WhatsApp Web (respeta saltos de línea); en el celular, la app. */
  function wa(rec, texto) {
    var movil = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    return (movil ? 'https://wa.me/' + telWa(rec.telefono) + '?text=' : 'https://web.whatsapp.com/send?phone=' + telWa(rec.telefono) + '&text=') + encodeURIComponent(texto);
  }
  function copiar(t) { navigator.clipboard.writeText(t).then(function () { toast('Copiado', 'ok'); }, function () { prompt('Copie:', t); }); }

  function fechaLimite(rec) { return new Date(venceEn(rec)).toLocaleString('es-DO', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }); }
  /* Grupo La Barra: si no tenemos el correo, se pide en el mensaje para enviar las evaluaciones psicométricas */
  function pideCorreo(rec) {
    var dd = (rec.docs.datos && rec.docs.datos.datos) || {};
    return CLIENTES[rec.cliente].directo && !rec.correo && !dd.correo ? '*Importante:* responda este mensaje con su *correo electrónico*. Lo necesitamos para enviarle sus *evaluaciones psicométricas*.\n\n' : '';
  }
  function msgInvitacion(rec) {
    var c = CLIENTES[rec.cliente], cedOk = pasoHecho(rec, 'cedula'), labOk = !!rec.lab.referimiento, ev = rec.evaluacion || {};
    var pasos = [], E = empleador(rec.cliente);
    if (rec.docs.datos) pasos.push(numeroPaso(rec, 'datos') + '. Complete *sus datos y contactos*.');
    pasos.push(numeroPaso(rec, 'cedula') + '. ' + (cedOk ? 'Su cédula ya la tenemos ✓' : 'Suba su *cédula* por ambos lados.'));
    pasos.push(numeroPaso(rec, 'referencia') + '. Escriba el contacto de su *supervisor anterior*.');
    pasos.push(numeroPaso(rec, 'laboratorio') + '. *Evaluación pre empleo:* ' + (labOk ? 'ya está lista. Descargue su referimiento y vaya *cuanto antes* a Laboratorios Referencia con su cédula. No paga nada.' : 'le avisaremos cuando pueda ir. Cuando le avisemos, vaya *cuanto antes* a Laboratorios Referencia.'));
    if (ev.url) pasos.push(numeroPaso(rec, 'evaluacion') + '. *Evaluación del puesto:* hágala cuando esté listo/a, en un lugar tranquilo.');
    return 'Hola *' + primer(rec.nombre) + '*,\n' +
      'Le saluda RRHH de *' + E.nombre + '*.\n\n' +
      (c.directo ? '¡Nos alegra que siga en el proceso para unirse a *' + E.nombre + '* como *' + rec.vacante.posicion + '*' + (rec.tienda ? ' en *' + rec.tienda + '*' : '') + (rec.turno ? ', turno *' + rec.turno + '*' : '') + '!' + (rec.lider ? ' Su líder será *' + rec.lider + '*.' : '') + ' Ahora completamos su expediente de ingreso.\n\n'
        : 'Tenemos el placer de informarle que *' + c.nombre + '* desea continuar con la fase de depuración y completación de su expediente para la posición de *' + rec.vacante.posicion + '*.\n\n') +
      '*Complete su expediente aquí, paso a paso:*\n' + enlace(rec) + '\n\n' +
      '*Empiece por aquí:*\n' + pasos.join('\n') + '\n\n' +
      'Después suba los demás documentos que le pide el enlace.\n\n' +
      '*Plazo: ' + EMPRESA.plazoDias + ' días* (hasta el ' + fechaLimite(rec) + ').\n' +
      'Mientras antes lo complete, más rápido avanzamos con su posible fecha de ingreso.\n\n' + pideCorreo(rec) +
      '¿Tiene dudas? Responda a este mensaje.\n\n' + E.firmaRRHH;
  }
  function msgRecordatorio(rec) {
    var orden = ordenDe(rec).filter(function (id) { return id !== 'laboratorio' && id !== 'evaluacion' && id !== 'induccion' && docDe(rec, id); });
    var falta = orden.filter(function (id) { return !pasoHecho(rec, id); }).map(function (id) {
      var d = docDe(rec, id); return '• Paso ' + numeroPaso(rec, id) + ': ' + (d.corto || d.titulo) + (id === 'covid' ? ' (opcional)' : '') + (rec.docs[id].estado === 'rechazado' ? ' — *corregir:* ' + rec.docs[id].nota : '');
    });
    var ev = rec.evaluacion || {};
    if (ev.url && !ev.completadaEn) falta.push('• Paso ' + numeroPaso(rec, 'evaluacion') + ': Evaluación del puesto');
    if (rec.lab.referimiento && !rec.lab.asistio) falta.push('• Paso ' + numeroPaso(rec, 'laboratorio') + ': Ir a Laboratorios Referencia (evaluación pre empleo)');
    return 'Hola *' + primer(rec.nombre) + '*,\n' +
      'Le recordamos completar su expediente para *' + CLIENTES[rec.cliente].nombre + '*.\n\n' +
      (falta.length ? '*Le falta:*\n' + falta.join('\n') + '\n\n' : '') +
      '*Su enlace:*\n' + enlace(rec) + '\n\n' +
      '*Su plazo vence el* ' + fechaLimite(rec) + '\n\n' + pideCorreo(rec) + empleador(rec.cliente).firmaRRHH;
  }
  function msgLab(rec) {
    var p = numeroPaso(rec, 'laboratorio');
    return 'Hola *' + primer(rec.nombre) + '*,\n' +
      'Su *evaluación pre empleo* ya está lista. Vaya *cuanto antes*.\n\n' +
      '1. Abra su enlace y en el *paso ' + p + '* descargue su *referimiento*.\n' +
      '2. Vaya a *Laboratorios Referencia* con su *cédula* y el referimiento (en el celular o impreso).\n' +
      '3. Diga que va de parte de *' + empleador(rec.cliente).nombre + (CLIENTES[rec.cliente].directo && rec.tienda ? ' (' + rec.tienda + ')' : '') + '*.\n' +
      '4. *No tiene que pagar nada.*\n\n' +
      'Su enlace: ' + enlace(rec) + '\n\n' +
      'Cuando vaya, márquelo en el paso ' + p + '.\n\n' + empleador(rec.cliente).firmaRRHH;
  }
  function msgReanudar(rec) {
    return 'Hola *' + primer(rec.nombre) + '*,\nYa puede continuar con su proceso para *' + CLIENTES[rec.cliente].nombre + '*.\n\n*Su enlace:*\n' + enlace(rec) + '\n\n*Su plazo vence el* ' + fechaLimite(rec) + '\n\n' + empleador(rec.cliente).firmaRRHH;
  }
  /* Fecha de ingreso en palabras: "mañana, martes 20 de octubre de 2026, a las 10:00 a. m." */
  function textoIngreso(ing) {
    if (!ing || !ing.fecha) return '';
    var d = new Date(ing.fecha + 'T' + (ing.hora || '08:00') + ':00'), hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    var dias = Math.round((new Date(ing.fecha + 'T00:00:00') - hoy) / 86400000);
    var f = d.toLocaleDateString('es-DO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(/^([^,\s]+),\s/, '$1 ');
    var h = ing.hora ? ', a las ' + d.toLocaleTimeString('es-DO', { hour: 'numeric', minute: '2-digit' }) : '';
    return (dias === 0 ? 'hoy, ' : dias === 1 ? 'mañana, ' : '') + f + h;
  }
  function msgIngreso(rec) {
    var c = CLIENTES[rec.cliente], E = empleador(rec.cliente), ing = rec.ingreso || {}, fem = rec.sexo === 'F';
    var talla = (((rec.docs.datos || {}).datos) || {}).talla || (((rec.docs.induccion || {}).datos) || {}).talla;
    var ind = docDe(rec, 'induccion'), indHecha = ind && pasoHecho(rec, 'induccion'), banco = bancoDeTienda(rec.cliente, rec.tienda);
    var lugar = ing.sucursal || rec.tienda || '';
    var puntos = [];
    puntos.push((ind && indHecha ? 'Repase su *inducción*' : 'Lea su *inducción*') + (ind ? ' (paso ' + numeroPaso(rec, 'induccion') + ' de su enlace)' : '') + ' aquí:\n' + enlace(rec) + (ind ? '&paso=induccion' : ''));
    if (!talla) puntos.push(ind ? 'Elija su talla de t-shirt en la inducción (XS a XXL).' : 'Confirme su talla de t-shirt: XS, S, M, L, XL o XXL.');
    puntos.push(c.directo ? 'Asista bien vestido/a, puntual, higienizado/a y sin chancletas.' : 'Asista con vestimenta completamente negra, puntual y con buena presentación.');
    puntos.push((c.directo ? 'Su líder le entregará su uniforme' : 'Su líder gestionará en la tienda su t-shirt y carnet') + (talla ? ' (talla ' + talla + ').' : '.'));
    return 'Hola *' + primer(rec.nombre) + '*. ¡' + (fem ? 'Bienvenida' : 'Bienvenido') + ' al equipo!\n\n' +
      'Su ingreso está pautado para *' + textoIngreso(ing) + '*' + (lugar ? ', en *' + lugar + '*' : '') + '.\n\n' +
      '*Dirección:*\n' + (ing.direccion || 'Pendiente confirmar') + '\n\n' +
      (c.directo ? 'Las solicitudes y situaciones del trabajo diario debe comunicarlas primero a su líder' + (rec.lider ? ', *' + rec.lider + '*' : '') + '. Para Recursos Humanos y nómina, estamos a la orden.\n\n' :
        'Le recordamos que estará prestando servicios para *' + c.nombre + '* mediante la empresa contratista *' + EMPRESA.razon + ', RNC ' + EMPRESA.rnc + '*. Nosotros somos su empleador y su contacto para cualquier asistencia relacionada con su contratación y nómina.\n\n' +
        'Las solicitudes y situaciones del trabajo diario debe comunicarlas primero a su líder de tienda. De igual manera, siempre estaremos a la orden para ' + (fem ? 'orientarla y asistirla' : 'orientarlo y asistirlo') + '.\n\n') +
      (rec.vacante.salario ? 'Su salario mensual será de *RD$' + rec.vacante.salario + '*, sujeto a los aportes de ley correspondientes (AFP, SFS y demás).\n\n' : '') +
      'Por favor:\n' + puntos.map(function (p) { return '- ' + p; }).join('\n') + '\n\n' +
      (rec.cartaBancoArchivo ? 'Su *carta de nómina* ya está en su enlace (paso ' + numeroPaso(rec, 'banco') + '). Descárguela y diríjase al *' + banco + '* para abrir su cuenta.' :
        'También le adjuntamos su *carta de nómina*, con la cual deberá dirigirse al *' + banco + '* para abrir su cuenta.') +
      ' Una vez abierta, envíenos una foto clara de la constancia bancaria donde aparezcan su nombre y número de cuenta, para poder registrar correctamente el pago de su nómina.\n\n' +
      (ind ? (indHecha && talla ? '' : 'Al terminar su inducción ' + (talla ? '' : 'y elegir su talla ') + 'en el enlace, nos llega la confirmación automáticamente.\n\n') :
        'Responda:\n*"Confirmo que leí la inducción.' + (talla ? '"' : ' Mi talla de t-shirt es ____."') + '*\n\n') +
      'Quedamos a la orden. ¡Le deseamos mucho éxito!\n\n' + E.firmaRRHH;
  }
  /* Cuál mensaje toca ahora, según la etapa y lo que ya se envió */
  function siguienteMensaje(rec) {
    var m = rec.mensajes || {}, ing = rec.ingreso || {};
    if (rec.pausa && rec.pausa.activa) return null;
    if (rec.pausa && rec.pausa.reanudado && (!m.reanudar || m.reanudar < rec.pausa.reanudado)) return { id: 'reanudar', t: 'Ya puede continuar', txt: msgReanudar(rec) };
    if (ing.fecha && !m.ingreso) return { id: 'ingreso', t: 'Mensaje de ingreso', txt: msgIngreso(rec) };
    if (rec.cartaBancoArchivo && CLIENTES[rec.cliente].tiendas && !m.carta) return { id: 'carta', t: 'Carta del banco lista', txt: msgCarta(rec) };
    if (rec.enviadoEn || rec.estado !== 'activo') return null;
    if (!m.invitacion) return { id: 'invitacion', t: 'Invitación', txt: msgInvitacion(rec) };
    if (rec.lab.referimiento && !rec.lab.asistio && !m.lab) return { id: 'lab', t: 'Ya puede ir al laboratorio', txt: msgLab(rec) };
    return { id: 'recordatorio', t: 'Recordatorio', txt: msgRecordatorio(rec) };
  }
  /* Horas de ingreso de siempre (6:00 a. m. a 8:00 p. m., cada media hora) */
  var HORAS_INGRESO = (function () { var a = []; for (var m = 6 * 60; m <= 20 * 60; m += 30) { var h = Math.floor(m / 60), mi = m % 60, v = (h < 10 ? '0' : '') + h + ':' + (mi ? '30' : '00'); a.push([v, ((h + 11) % 12 + 1) + ':' + (mi ? '30' : '00') + (h < 12 ? ' a. m.' : ' p. m.')]); } return a; })();
  /* Sucursales y direcciones ya usadas en otros ingresos */
  function sucursalesConocidas() {
    var vistos = {}, out = [];
    LISTA.forEach(function (x) { if (x.ingreso && x.ingreso.sucursal && !vistos[x.ingreso.sucursal.toLowerCase()]) { vistos[x.ingreso.sucursal.toLowerCase()] = 1; out.push(x.ingreso); } });
    return out;
  }
  /* Validación de referencias por Anabel */
  var VALIDADORA = 'Anabelle';
  function telValidadora(cambiar) {
    var t = ''; try { t = localStorage.getItem('ate_tel_validadora') || ''; } catch (e) {}
    if (!t || cambiar) {
      var n = prompt('Número de WhatsApp de ' + VALIDADORA + ' (ej.: 809-555-1234):', t); if (n == null) return '';
      n = String(n).replace(/\D/g, ''); if (n.length < 10) { toast('Número no válido', 'mal'); return ''; }
      t = n; try { localStorage.setItem('ate_tel_validadora', t); } catch (e) {}
    }
    return t;
  }
  function enlaceValidacion(rec, codigo) { return new URL('v.html?t=' + rec.token + '&c=' + codigo, location.href.split('?')[0].replace(/index\.html$/, '')).href; }
  function msgValidacion(rec, url) {
    var pe = !!datosRef(rec).primerEmpleo, c = CLIENTES[rec.cliente] || {}, tipo = pe ? 'referencias personales' : 'referencias laborales';
    return 'Hola ' + VALIDADORA + '. Por favor, agradezco tu apoyo con validar estas ' + tipo + '.\n\n' +
      '*Candidato:* ' + rec.nombre + '\n*Puesto:* ' + ((rec.vacante || {}).posicion || '') + ' – ' + (c.nombre || '') + '\n\n' +
      '*Pasos:*\n' +
      '1. Abre este enlace: ' + url + '\n' +
      '2. Arriba verás a quién llamar. Toca *Llamar*.\n' +
      '3. Mientras hablas, llena el formulario' + (pe ? ' (recuerda: un familiar no sirve como referencia)' : '') + '.\n' +
      '4. Elige el resultado: *Positiva*, *Negativa* o *No localizable*.\n' +
      '5. Toca *Guardar* cuando termines.\n\n' +
      'Si no contesta, intenta más tarde. Si no logras localizarla, marca *No localizable* y guarda.\n\n¡Muchas gracias!';
  }
  function msgCarta(rec) {
    var b = bancoDeTienda(rec.cliente, rec.tienda);
    return 'Hola *' + primer(rec.nombre) + '*,\n' +
      'Su *carta para abrir la cuenta en ' + b + '* ya está lista.\n\n' +
      '1. Abra su enlace y en el *paso ' + numeroPaso(rec, 'banco') + '* descargue la carta.\n' +
      '2. Vaya a ' + b + ' con su *cédula* y la carta.\n' +
      '3. Cuando abra la cuenta, suba la constancia en ese mismo paso.\n\n' +
      'Su enlace: ' + enlace(rec) + '\n\n' + empleador(rec.cliente).firmaRRHH;
  }

  /* ---------------- Login: cada persona entra con su correo y un código ---------------- */
  function login() {
    $('#nav').classList.add('hidden'); $('#salir').classList.add('hidden'); var yoEl = $('#yo'); if (yoEl) yoEl.textContent = '';
    app.innerHTML = '<div class="card login"><h2>Entrar al panel</h2><p class="muted small">Escriba su correo. Le enviaremos un código de 6 números.</p><div class="campo"><label>Correo</label><input type="email" id="lgCorreo" autofocus placeholder="nombre@correo.com" value="' + esc(localStorage.getItem('ate_ultimo_correo') || '') + '"></div><button class="btn pri block" id="lgPedir">Enviarme el código</button><p class="small" style="text-align:center;margin:14px 0 0"><a href="#" id="lgClave" class="muted">Entrar con clave maestra</a></p></div>';
    $('#lgClave').onclick = function (e) { e.preventDefault(); loginClave(); };
    async function pedir() {
      var c = $('#lgCorreo').value.trim(); if (!/@/.test(c)) return toast('Escriba su correo', 'mal');
      var b = $('#lgPedir'); b.disabled = true; b.textContent = 'Enviando…';
      try { var res = await API.call('sesion.codigo', { correo: c }); localStorage.setItem('ate_ultimo_correo', c); pasoCodigo(c, res.demoCodigo); }
      catch (e) { toast(e.message, 'mal'); b.disabled = false; b.textContent = 'Enviarme el código'; }
    }
    $('#lgPedir').onclick = pedir; $('#lgCorreo').onkeydown = function (e) { if (e.key === 'Enter') pedir(); };
  }
  function pasoCodigo(correo, demoCodigo) {
    app.innerHTML = '<div class="card login"><h2>Revise su correo</h2><p class="small">Si <b>' + esc(correo) + '</b> tiene acceso, le llegó un código de 6 números. Vence en 10 minutos.</p><p class="muted small">¿No lo ve? Revise "Spam" o "Promociones".</p>' + (demoCodigo ? '<p class="small">(demostración) código: <b id="demoCod">' + demoCodigo + '</b></p>' : '') +
      '<div class="campo"><label>Código</label><input id="lgCodigo" inputmode="numeric" autocomplete="one-time-code" maxlength="6" autofocus style="font-size:22px;letter-spacing:6px;text-align:center"></div><button class="btn pri block" id="lgEntrar">Entrar</button><p class="small" style="text-align:center;margin:14px 0 0"><a href="#" id="lgVolver">Cambiar correo o pedir otro código</a></p></div>';
    $('#lgVolver').onclick = function (e) { e.preventDefault(); login(); };
    async function entrar() {
      var cod = $('#lgCodigo').value.replace(/\D/g, ''); if (cod.length !== 6) return toast('El código tiene 6 números', 'mal');
      try {
        var r = await API.call('sesion.entrar', { correo: correo, codigo: cod });
        SES = r.sesion; YO = { correo: r.correo, nombre: r.nombre, rol: r.rol }; KEY = '';
        localStorage.setItem('ate_sesion', SES); localStorage.setItem('ate_yo', JSON.stringify(YO)); localStorage.removeItem('ate_admin_key');
        LISTA = await call('admin.lista'); inicio();
      } catch (e) { toast(e.message, 'mal'); }
    }
    $('#lgEntrar').onclick = entrar; $('#lgCodigo').oninput = function () { if (this.value.replace(/\D/g, '').length === 6) entrar(); };
  }
  function loginClave() {
    app.innerHTML = '<div class="card login"><h2>Clave maestra</h2><p class="muted small">Solo para emergencias. Lo normal es entrar con su correo.</p><div class="campo"><label>Clave</label><input type="password" id="clave" autofocus></div><button class="btn pri block" id="entrar">Entrar</button><p class="small" style="text-align:center;margin:14px 0 0"><a href="#" id="lgVolver">Entrar con mi correo</a></p></div>';
    $('#lgVolver').onclick = function (e) { e.preventDefault(); login(); };
    async function entrar() { KEY = $('#clave').value; SES = ''; try { LISTA = await call('admin.lista'); YO = { nombre: 'Clave maestra', rol: 'admin', correo: '' }; localStorage.setItem('ate_admin_key', KEY); localStorage.setItem('ate_yo', JSON.stringify(YO)); inicio(); } catch (e) { toast(e.message, 'mal'); } }
    $('#entrar').onclick = entrar; $('#clave').onkeydown = function (e) { if (e.key === 'Enter') entrar(); };
  }
  $('#salir').onclick = function () {
    if (SES) API.call('sesion.salir', { sesion: SES }).catch(function () {});
    ['ate_admin_key', 'ate_sesion', 'ate_yo'].forEach(function (k) { localStorage.removeItem(k); }); sessionStorage.removeItem('ate_admin_key'); KEY = ''; SES = ''; YO = null; login();
  };
  $$('#nav .tab').forEach(function (t) { t.onclick = function () { $$('#nav .tab').forEach(function (x) { x.classList.remove('on'); }); t.classList.add('on'); var vv = t.getAttribute('data-vista'); vv === 'nuevo' ? vistaNuevo() : vv === 'accesos' ? vistaAccesos() : vistaLista(); }; });

  async function inicio() {
    $('#nav').classList.remove('hidden'); $('#salir').classList.remove('hidden');
    $('#tabAccesos').classList.toggle('hidden', !(YO && YO.rol === 'admin'));
    var yoEl = $('#yo'); if (yoEl) yoEl.textContent = YO ? YO.nombre : '';
    $$('#nav .tab').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-vista') === 'lista'); }); vistaLista();
  }

  /* ---------------- Accesos: quién puede entrar al panel ---------------- */
  async function vistaAccesos() {
    app.innerHTML = '<div class="vacio">Cargando…</div>';
    var lista; try { lista = await call('admin.usuarios'); } catch (e) { app.innerHTML = '<div class="card"><p>' + esc(e.message) + '</p></div>'; return; }
    function pintarA() {
      app.innerHTML = '<div class="card"><h2 style="margin-top:0">Accesos al panel</h2><p class="muted small">Cada persona entra con <b>su propio correo</b> y un código que le llega en ese momento. No hay clave que recordar. Si quita a alguien, sale del panel enseguida.</p>' +
        lista.map(function (u) { return '<div class="doc-row"><div class="t"><b>' + esc(u.nombre) + '</b> <span class="pill ' + (u.rol === 'admin' ? 'ok' : 'gris') + '">' + (u.rol === 'admin' ? 'Administradora' : 'RRHH') + '</span><div class="small muted">' + esc(u.correo) + '</div></div>' + (YO && u.correo === YO.correo ? '<span class="small muted">Usted</span>' : '<button class="btn sm" data-quitar="' + esc(u.correo) + '">Quitar acceso</button>') + '</div>'; }).join('') +
        '</div><div class="card"><h3>Dar acceso a otra persona</h3><div class="grid g3"><div class="campo"><label>Nombre</label><input id="acNom" placeholder="Ej.: Anabel"></div><div class="campo"><label>Correo</label><input id="acCorreo" type="email" placeholder="nombre@correo.com"></div><div class="campo"><label>Permiso</label><select id="acRol"><option value="rrhh">RRHH (trabaja candidatos)</option><option value="admin">Administradora (también maneja accesos)</option></select></div></div><button class="btn pri sm" id="acGuardar">Dar acceso</button></div>';
      $('#acGuardar').onclick = async function () {
        try { lista = await call('admin.usuarioGuardar', { usuario: { nombre: $('#acNom').value, correo: $('#acCorreo').value, rol: $('#acRol').value } }); pintarA(); toast('Acceso guardado. Ya puede entrar con su correo.', 'ok'); } catch (e) { toast(e.message, 'mal'); }
      };
      $$('[data-quitar]').forEach(function (b) { b.onclick = async function () {
        var c = b.getAttribute('data-quitar'); if (!confirm('¿Quitar el acceso de ' + c + '? Saldrá del panel enseguida.')) return;
        try { lista = await call('admin.usuarioQuitar', { correo: c }); pintarA(); toast('Acceso quitado', 'ok'); } catch (e) { toast(e.message, 'mal'); }
      }; });
    }
    pintarA();
  }

  /* ---------------- Lista ---------------- */
  async function recargar() { LISTA = await call('admin.lista'); }
  function dot(v, t) { return '<span title="' + t + '" class="pill ' + (v === 'ok' ? 'ok' : v === 'mal' ? 'mal' : 'gris') + '" style="padding:2px 7px">' + t + '</span>'; }
  function pillEtapa(e) { var m = { enlace: 'gris', completando: '', depuracion: 'pend', listo: 'ok', enviado_cliente: 'ok', descartado: 'mal' }; return '<span class="pill ' + (m[e.clave] || '') + '">' + esc(e.texto) + '</span>'; }

  async function vistaLista(sinRecargar) {
    temaAdmin(null);
    if (!sinRecargar) { app.innerHTML = '<div class="vacio">Cargando…</div>'; try { await recargar(); } catch (e) { if (/Clave|Sesión/.test(e.message)) return login(); toast(e.message, 'mal'); } }
    var ahora = new Date(), act = LISTA.filter(function (r) { return r.estado !== 'descartado' && r.estado !== 'enviado_cliente'; });
    var k = { act: act.length, comp: act.filter(function (r) { return r.etapa.clave === 'enlace' || r.etapa.clave === 'completando'; }).length,
      dep: act.filter(function (r) { return r.etapa.clave === 'depuracion'; }).length, listo: LISTA.filter(function (r) { return r.estado === 'listo'; }).length,
      venc: act.filter(function (r) { return !r.enviadoEn && r.estado === 'activo' && new Date(r.vence) < ahora; }).length };
    var filas = LISTA.filter(function (r) {
      if (filtros.cliente && r.cliente !== filtros.cliente) return false;
      if (filtros.etapa && r.etapa.clave !== filtros.etapa) return false;
      if (filtros.q && (r.nombre + ' ' + r.cedula + ' ' + r.telefono).toLowerCase().indexOf(filtros.q.toLowerCase()) < 0) return false;
      return true;
    });
    var conHoy = act.filter(function (r) { return (r.hoy || []).length; }).sort(function (a, b) { return a.hoy[0].p - b.hoy[0].p; });
    var nHoy = conHoy.reduce(function (n, r) { return n + r.hoy.length; }, 0);
    var hoyHtml = '<div class="card hoy"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><h3 style="margin:0">Hoy · lo que le toca</h3><span class="pill ' + (nHoy ? 'pend' : 'ok') + '">' + (nHoy ? nHoy + ' pendiente' + (nHoy > 1 ? 's' : '') : 'Todo al día') + '</span></div>' +
      (conHoy.length ? '<div class="hoy-lista">' + conHoy.map(function (r) {
        return '<div class="hoy-fila" data-id="' + r.id + '"><div class="hoy-nom"><b>' + esc(r.nombre) + '</b> ' + chipCliente(r.cliente) + '</div><div class="hoy-items">' +
          r.hoy.map(function (x) { return '<span class="pill ' + (x.p === 1 ? 'mal' : x.p === 2 ? 'pend' : 'gris') + '">' + esc(x.t) + '</span>'; }).join(' ') + '</div></div>';
      }).join('') + '</div>' : '<p class="small muted" style="margin:8px 0 0">No hay nada pendiente de su lado por ahora.</p>') + '</div>';
    app.innerHTML = hoyHtml + '<div class="kpis">' +
      '<div class="kpi"><b>' + k.act + '</b><span>En proceso</span></div><div class="kpi"><b>' + k.comp + '</b><span>Completando documentos</span></div>' +
      '<div class="kpi"><b>' + k.dep + '</b><span>En depuración (revisar)</span></div><div class="kpi"><b>' + k.listo + '</b><span>Expedientes listos</span></div>' +
      '<div class="kpi"><b style="color:' + (k.venc ? 'var(--mal)' : 'inherit') + '">' + k.venc + '</b><span>Plazo vencido</span></div></div>' +
      '<div class="card" style="padding:0"><div style="display:flex;gap:10px;padding:14px;flex-wrap:wrap;border-bottom:1px solid var(--linea)">' +
      '<input id="fq" placeholder="Buscar nombre, cédula o teléfono" style="max-width:300px" value="' + esc(filtros.q) + '">' +
      '<select id="fc" style="max-width:190px"><option value="">Todos los clientes</option>' + Object.keys(CLIENTES).map(function (id) { return '<option value="' + id + '"' + (filtros.cliente === id ? ' selected' : '') + '>' + esc(CLIENTES[id].nombre) + '</option>'; }).join('') + '</select>' +
      '<select id="fe" style="max-width:200px"><option value="">Todas las etapas</option>' + [['enlace', 'Enlace enviado'], ['completando', 'Completando'], ['pausa', 'En pausa'], ['ingreso', 'Listo para ingreso'], ['depuracion', 'En depuración'], ['listo', 'Expediente listo'], ['enviado_cliente', 'Enviado al cliente'], ['descartado', 'Descartado']].map(function (x) { return '<option value="' + x[0] + '"' + (filtros.etapa === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>' +
      '<div class="sp"></div><button class="btn sm" id="refrescar">↻ Actualizar</button></div>' +
      (filas.length ? '<div style="overflow:auto"><table class="lista"><thead><tr><th>Candidato</th><th>Cliente · Posición</th><th>Etapa</th><th style="width:150px">Documentos</th><th>Depuración</th><th>Plazo</th></tr></thead><tbody>' +
        filas.map(function (r) {
          var venc = !r.enviadoEn && r.estado === 'activo' && new Date(r.vence) < ahora, d = r.depuracion;
          return '<tr class="fila" data-id="' + r.id + '"><td><b>' + esc(r.nombre) + '</b><div class="tiny muted">' + esc(r.cedula || r.telefono) + '</div></td>' +
            '<td>' + chipCliente(r.cliente) + '<div class="tiny muted" style="margin-top:4px">' + esc(r.posicion) + '</div></td><td>' + pillEtapa(r.etapa) + ((r.alertas || []).map(function (x) { return ' <span class="pill ' + (x.mal ? 'mal' : 'pend') + '" style="margin-top:4px">' + esc(x.t) + '</span>'; }).join('')) + '</td>' +
            '<td><div class="tiny muted">' + r.progreso.hechos + '/' + r.progreso.total + (d.pendientesRevision ? ' · <b style="color:var(--pend)">' + d.pendientesRevision + ' por revisar</b>' : '') + '</div><div class="barra"><i style="width:' + r.progreso.pct + '%"></i></div></td>' +
            '<td style="white-space:nowrap">' + dot(d.docs, 'Docs') + ' ' + dot(d.lab, 'Lab') + ' ' + dot(d.referencia, 'Ref') + ' ' + dot(d.familiares, 'Fam') + '</td>' +
            '<td class="small">' + (r.enviadoEn ? '<span class="muted">Enviado ' + fechaCorta(r.enviadoEn) + '</span>' : '<span style="color:' + (venc ? 'var(--mal)' : 'inherit') + '">' + (venc ? 'Venció ' : 'Vence ') + fechaHora(r.vence) + '</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="vacio">No hay candidatos todavía. Use <b>+ Nuevo candidato</b> para crear el primer enlace.</div>') + '</div>';
    $('#fq').oninput = function () { filtros.q = this.value; vistaLista(true); var i = $('#fq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); };
    $('#fc').onchange = function () { filtros.cliente = this.value; vistaLista(true); };
    $('#fe').onchange = function () { filtros.etapa = this.value; vistaLista(true); };
    $('#refrescar').onclick = function () { vistaLista(); };
    $$('tr.fila, .hoy-fila').forEach(function (tr) { tr.onclick = function () { abrir(tr.getAttribute('data-id')); }; });
  }

  /* ---------------- Nuevo candidato ---------------- */
  function vistaNuevo() {
    var ops = Object.keys(CLIENTES).map(function (id) { return '<option value="' + id + '">' + esc(CLIENTES[id].nombre) + ' — firma ' + CLIENTES[id].firma + '</option>'; }).join('');
    app.innerHTML = '<div class="nuevo-grid"><div class="card nuevo-form"><h2>Nuevo candidato</h2><p class="muted small">Se crea el expediente y un enlace único para enviárselo por WhatsApp.</p>' +
      '<div class="campo"><label>1. Cédula del candidato (foto o PDF, opcional)</label><input type="file" id="n_cedfile" accept="image/*,application/pdf" multiple><div class="tiny muted" style="margin-top:4px">Súbala primero: se ve al lado para copiar los datos, y el candidato ya no tiene que subirla.</div></div>' +
      '<div class="campo"><label>2. Referimiento del laboratorio (opcional)</label><input type="file" id="n_reffile" accept="application/pdf,image/*"><div class="tiny muted" style="margin-top:4px">Si ya lo generó, súbalo aquí: el candidato lo descarga desde su enlace para llevarlo al laboratorio.</div></div>' +
      '<div class="grid g2"><div class="campo"><label>Empresa</label><select id="n_cliente">' + ops + '</select></div><div class="campo"><label>Posición</label><input id="n_posicion" list="n_puestos"><datalist id="n_puestos"></datalist></div></div>' +
      '<div class="grid g3 hidden" id="lbCampos"><div class="campo"><label>Tienda *</label><select id="n_tienda"></select></div><div class="campo" id="cProp1"><label>Propina mensual (RD$)</label><input id="n_propina"></div><div class="campo" id="cProp2"><label>Propina después de 3 meses</label><input id="n_propina2"></div><div class="campo"><label>Turno *</label><input id="n_turno" list="n_turnos" placeholder="Elija o escriba"><datalist id="n_turnos"></datalist></div><div class="campo"><label>Líder del colaborador</label><input id="n_lider" placeholder="Nombre del líder"></div><div class="campo"><label>Teléfono del líder (opcional)</label><input id="n_lidertel" type="tel"></div></div>' +
      '<div class="aviso hidden" id="n_comnota" style="margin:4px 0 12px"></div>' +
      '<div class="grid g2"><div class="campo"><label>Nombre completo *</label><input id="n_nombre"></div><div class="campo"><label>Cédula</label><input id="n_cedula" placeholder="000-0000000-0"></div>' +
      '<div class="campo"><label>Teléfono / WhatsApp *</label><input id="n_telefono" placeholder="809-000-0000"></div><div class="campo"><label>Correo</label><input id="n_correo" type="email"></div></div>' +
      '<div class="grid g3"><div class="campo"><label>Salario mensual (RD$)</label><input id="n_salario"></div><div class="campo" id="cContrato"><label>Contrato (meses)</label><input id="n_contrato" type="number" min="1"></div>' +
      '<div class="campo"><label>Sexo · uso interno *</label><div class="radios" style="padding-top:8px"><label><input type="radio" name="n_sexo" value="F"> Femenino</label><label><input type="radio" name="n_sexo" value="M"> Masculino</label></div></div></div>' +
      '<p class="tiny muted">El sexo solo define la evaluación de laboratorio. El candidato nunca ve el tipo de prueba.</p>' +
      '<div class="campo" style="max-width:320px"><label>Fecha de vencimiento de la cédula</label><input type="date" id="n_cedvence"></div>' +
      '<div class="grid g2"><div class="campo"><label>Enlace de evaluación del puesto (opcional)</label><input id="n_evalurl" type="url" placeholder="https://…"></div><div class="campo"><label>Nombre de la evaluación</label><input id="n_evalnom" placeholder="Ej.: Prueba técnica QA"></div></div>' +
      '<button class="btn pri lg" id="crear">Crear y generar enlace</button></div>' +
      '<aside id="cedPrev" class="ced-prev hidden"></aside></div><div id="creado"></div>';
    function prellenar() {
      var c = CLIENTES[$('#n_cliente').value], v = c.vacante; $('#n_posicion').value = v.posicion; $('#n_salario').value = v.salario; $('#n_contrato').value = v.contratoMeses;
      $('#lbCampos').classList.toggle('hidden', !c.tiendas); $('#cContrato').classList.toggle('hidden', !!c.directo);
      $('#n_puestos').innerHTML = (c.puestos || []).map(function (p) { return '<option value="' + esc(p.nombre) + '">'; }).join('');
      $('#n_turnos').innerHTML = (c.turnos || []).map(function (t) { return '<option value="' + esc(t) + '">'; }).join('');
      $('#n_tienda').innerHTML = c.tiendas ? '<option value="">Elija…</option>' + c.tiendas.map(function (t) { return '<option>' + esc(t) + '</option>'; }).join('') : '';
      puesto(); temaAdmin(c.id);
    }
    function puesto() {
      var c = CLIENTES[$('#n_cliente').value], p = (c.puestos || []).filter(function (x) { return x.nombre === $('#n_posicion').value; })[0];
      var sinProp = !!(p && p.sinPropina), com = textoComision(c.id, $('#n_posicion').value);
      $('#cProp1').classList.toggle('hidden', sinProp); $('#cProp2').classList.toggle('hidden', sinProp);
      $('#n_comnota').innerHTML = com ? '<b>Comisión:</b> ' + esc(com) : ''; $('#n_comnota').classList.toggle('hidden', !com);
      if (!p) return; $('#n_salario').value = p.salario || ''; $('#n_propina').value = sinProp ? '' : (p.propina || ''); $('#n_propina2').value = sinProp ? '' : (p.propinaDespues || '');
    }
    $('#n_cliente').onchange = prellenar; $('#n_posicion').onchange = puesto; prellenar();
    $('#n_cedula').onblur = function () { this.value = formatoCedula(this.value); };
    $('#n_cedfile').onchange = function () {
      var box = $('#cedPrev'), fs = Array.prototype.slice.call(this.files || []).slice(0, 2);
      box.innerHTML = fs.length ? '<div class="small" style="margin-bottom:8px"><b>Cédula</b> · copie nombre, número y vencimiento</div>' : '';
      fs.forEach(function (f) {
        var u = URL.createObjectURL(f);
        box.insertAdjacentHTML('beforeend', /pdf/.test(f.type) ? '<iframe src="' + u + '#toolbar=0&navpanes=0&view=FitH"></iframe>' : '<img src="' + u + '" alt="Cédula">');
      });
      box.classList.toggle('hidden', !fs.length);
    };
    $('#crear').onclick = async function () {
      var sx = $('input[name=n_sexo]:checked');
      var datos = { cliente: $('#n_cliente').value, posicion: $('#n_posicion').value.trim(), nombre: $('#n_nombre').value.trim(), cedula: $('#n_cedula').value.trim(), telefono: $('#n_telefono').value.trim(),
        correo: $('#n_correo').value.trim(), salario: $('#n_salario').value.trim(), contratoMeses: $('#n_contrato').value, sexo: sx ? sx.value : '', cedulaVence: $('#n_cedvence').value, evaluacionUrl: $('#n_evalurl').value.trim(), evaluacionNombre: $('#n_evalnom').value.trim(),
        tienda: $('#n_tienda').value, turno: $('#n_turno').value.trim(), lider: $('#n_lider').value.trim(), liderTelefono: $('#n_lidertel').value.trim(), propina: $('#n_propina').value.trim(), propinaDespues: $('#n_propina2').value.trim() };
      if (CLIENTES[datos.cliente].tiendas && !datos.tienda) return toast('Elija la tienda', 'mal');
      if (CLIENTES[datos.cliente].turnos && !datos.turno) return toast('Indique el turno', 'mal');
      if (datos.evaluacionUrl && !/^https?:\/\//i.test(datos.evaluacionUrl)) return toast('El enlace de evaluación debe empezar con https://', 'mal');
      if (!datos.nombre || !datos.telefono) return toast('Falta nombre o teléfono', 'mal');
      if (!datos.posicion) return toast('Escriba la posición', 'mal');
      var limpia = function (x) { return String(x || '').replace(/\D/g, ''); };
      var dup = datos.cedula && LISTA.filter(function (x) { return limpia(x.cedula) === limpia(datos.cedula); })[0];
      if (dup && !confirm('Ya existe un candidato con esa cédula (' + dup.nombre + ', ' + CLIENTES[dup.cliente].nombre + '). ¿Crear otro de todas formas?')) return;
      if (datos.cedulaVence && new Date(datos.cedulaVence + 'T23:59:59') < new Date() && !confirm('Esa cédula está VENCIDA. ¿Crear el candidato de todas formas? (pídale que la renueve)')) return;
      this.disabled = true;
      try {
        var rec = await call('admin.crear', { datos: datos });
        var cf = Array.prototype.slice.call($('#n_cedfile').files || []);
        if (cf.length) { toast('Subiendo cédula…'); var arr = []; for (var i = 0; i < cf.length && i < 2; i++) arr.push(await prepararArchivo(cf[i])); rec = await call('admin.subirDoc', { id: rec.id, doc: 'cedula', archivos: arr }); }
        var rf = ($('#n_reffile').files || [])[0];
        if (rf) { toast('Subiendo referimiento…'); rec = await call('admin.subirLab', { id: rec.id, campo: 'referimiento', archivo: await prepararArchivo(rf) }); }
        $('#creado').innerHTML = '<div class="card" style="max-width:760px"><div class="aviso ok">Expediente creado para <b>' + esc(rec.nombre) + '</b>.</div>' +
          '<div class="campo"><label>Enlace del candidato</label><input readonly value="' + esc(enlace(rec)) + '"></div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn ok" target="_blank" href="' + wa(rec, msgInvitacion(rec)) + '">Enviar por WhatsApp</a><button class="btn" id="cpL">Copiar enlace</button><button class="btn" id="cpM">Copiar mensaje</button><button class="btn" id="verN">Ver expediente</button><button class="btn" id="otro">+ Otro candidato</button></div></div>';
        $('#cpL').onclick = function () { copiar(enlace(rec)); }; $('#cpM').onclick = function () { copiar(msgInvitacion(rec)); };
        $('#verN').onclick = function () { abrir(rec.id); }; $('#otro').onclick = vistaNuevo;
        $('#crear').classList.add('hidden');
      } catch (e) { toast(e.message, 'mal'); this.disabled = false; }
    };
  }

  /* ---------------- Detalle ---------------- */
  async function abrir(id) {
    $('#panel').classList.remove('hidden'); $('#panelIn').innerHTML = '<div class="vacio">Cargando…</div>';
    try { REC = await call('admin.ver', { id: id }); pintarDetalle(); } catch (e) { toast(e.message, 'mal'); cerrar(); }
  }
  function cerrar() { $('#panel').classList.add('hidden'); REC = null; vistaLista(); }
  $('#panel').onclick = function (e) { if (e.target.id === 'panel') cerrar(); };

  async function cambiar(cambios, msg) { try { REC = await call('admin.cambiar', { id: REC.id, cambios: cambios }); if (msg) toast(msg, 'ok'); pintarDetalle(); } catch (e) { toast(e.message, 'mal'); } }
  async function verArchivo(fileId) {
    var w = window.open('', '_blank'); if (w) w.document.write('<p style="font-family:sans-serif">Abriendo documento…</p>');
    try { var f = await call('admin.archivo', { fileId: fileId }); var url = URL.createObjectURL(new Blob([b64aBytes(f.b64)], { type: f.mime })); if (w) w.location = url; else window.open(url); }
    catch (e) { if (w) w.close(); toast(e.message, 'mal'); }
  }

  function pintarDetalle() {
    temaAdmin(REC.cliente);
    var r = REC, c = CLIENTES[r.cliente], dep = depuracion(r), et = etapa(r), p = progreso(r);
    function sem(v, t, sub) { return '<div class="sem ' + (v === 'ok' ? 'ok' : v === 'mal' ? 'mal' : 'pend') + '"><b>' + t + '</b>' + (v === 'ok' ? 'Completo' : v === 'mal' ? 'Con observación' : 'Pendiente') + (sub ? '<div class="tiny muted">' + sub + '</div>' : '') + '</div>'; }
    var refs = (datosRef(r).refs || []);
    var h = '<div class="panel-h" style="border-top:5px solid ' + c.colores.pri + '"><div style="flex:1;min-width:0"><h2 style="margin:0">' + esc(r.nombre) + '</h2><div class="small muted" style="margin-top:4px">' + chipCliente(r.cliente) + ' ' + esc(r.vacante.posicion) + (r.tienda ? ' · ' + esc(r.tienda) : '') + (r.turno ? ' · Turno ' + esc(r.turno) : '') + (r.lider ? ' · Líder: ' + esc(r.lider) : '') + ' · creado ' + fechaCorta(r.creado) + '</div></div>' + pillEtapa(et) + '<button class="btn sm" id="cerrar">✕</button></div><div class="panel-b">';

    // Enlace y mensajes
    h += '<div class="card"><div style="display:flex;justify-content:space-between;font-size:.85rem;margin-bottom:6px"><b>Avance del candidato</b><span>' + p.hechos + '/' + p.total + (r.enviadoEn ? ' · Envió completo ' + fechaHora(r.enviadoEn) : ' · Vence ' + fechaHora(venceEn(r))) + '</span></div><div class="barra"><i style="width:' + p.pct + '%"></i></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn sm" id="cpEnlace">Copiar enlace</button><a class="btn sm" target="_blank" href="' + esc(enlace(r)) + '">Abrir como candidato ↗</a>' +
      (r.enviadoEn ? '' : '<button class="btn sm" id="extender">+2 días de plazo</button>') +
        (r.estado === 'activo' || r.estado === 'listo' ? (r.listoIngreso && r.listoIngreso.en ? '<button class="btn sm" id="quitarIngreso">Quitar "listo para ingreso"</button>' : '<button class="btn sm ok" id="listoIngreso">✅ Candidato listo para ingreso</button>') : '') +
        (r.estado === 'activo' ? (r.pausa && r.pausa.activa ? '<button class="btn sm ok" id="reanudar">▶ Reanudar proceso</button>' : '<button class="btn sm" id="pausar">⏸ Pausar proceso</button>' + (r.pausa && r.pausa.reanudado ? '<a class="btn sm ok" target="_blank" href="' + wa(r, msgReanudar(r)) + '">WhatsApp: ya puede continuar</a>' : '')) : '') + '</div>' +
        (function () { var sm = siguienteMensaje(r), m = r.mensajes || {};
          function fila(id, t, txt) { return '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px"><span class="small" style="min-width:170px">' + t + (m[id] ? ' <span class="tiny muted">(enviado ' + fechaCorta(m[id]) + ')</span>' : '') + '</span><a class="btn sm" target="_blank" data-msg="' + id + '" href="' + wa(r, txt) + '">WhatsApp</a><button class="btn sm" data-cpmsg="' + id + '">Copiar</button></div>'; }
          var otros = [['invitacion', 'Invitación', msgInvitacion(r)], ['recordatorio', 'Recordatorio', msgRecordatorio(r)]];
          if (r.lab.referimiento) otros.push(['lab', 'Ir al laboratorio', msgLab(r)]);
          if ((r.ingreso || {}).fecha) otros.push(['ingreso', 'Mensaje de ingreso', msgIngreso(r)]);
          if (r.cartaBancoArchivo && CLIENTES[r.cliente].tiendas) otros.push(['carta', 'Carta del banco', msgCarta(r)]);
          if (r.pausa && r.pausa.reanudado) otros.push(['reanudar', 'Ya puede continuar', msgReanudar(r)]);
          MSGS = {}; otros.forEach(function (o) { MSGS[o[0]] = o[2]; }); if (sm) MSGS[sm.id] = sm.txt;
          return (sm ? '<div class="sig-msg"><b class="small">Siguiente mensaje: ' + esc(sm.t) + '</b><a class="btn sm ok" target="_blank" data-msg="' + sm.id + '" href="' + wa(r, sm.txt) + '">WhatsApp</a><button class="btn sm" data-cpmsg="' + sm.id + '">Copiar</button></div>' :
            '<div class="sig-msg"><span class="small">No hay mensajes pendientes para este candidato.</span></div>') +
            '<details class="mas-msg"><summary>Más mensajes</summary>' + otros.map(function (o) { return fila(o[0], o[1], o[2]); }).join('') + '</details>';
        })() +
        (r.listoIngreso && r.listoIngreso.en ? (function () { var falta = tareasIngreso(r).filter(function (x) { return !(r.tareas || {})[x[0]]; }); return '<div class="aviso ok" style="margin-top:12px"><b>Listo para ingreso</b> desde ' + esc(fechaHora(r.listoIngreso.en)) + '. ' + (falta.length ? 'Solo faltan sus pasos administrativos: ' + falta.map(function (x) { return esc(x[1]); }).join(' · ') + ' (vea "Primer día" abajo).' : '¡Todas las tareas de ingreso están hechas!') + '</div>'; })() : '') +
        (r.pausa && r.pausa.activa ? '<div class="aviso pend" style="margin-top:12px"><b>Proceso en pausa</b> desde ' + esc(fechaHora(r.pausa.desde)) + '. El candidato no puede continuar y su plazo no corre.' + (r.pausa.mensaje ? '<br>Mensaje al candidato: ' + esc(r.pausa.mensaje) : '') + (r.pausa.nota ? '<br>Nota interna: ' + esc(r.pausa.nota) : '') + '</div>' : '') + '</div>';
    var al = alertas(r);
    if (al.length) h += '<div class="card" style="padding:14px 18px"><b class="small">Atención</b><div class="archivos">' + al.map(function (x) { return '<span class="pill ' + (x.mal ? 'mal' : 'pend') + '">' + esc(x.t) + '</span>'; }).join('') + '</div>' +
      (cedulaVencida(r) ? '<p class="small" style="margin:6px 0 0">La cédula venció el ' + esc(r.cedulaVence) + '. Pida una cédula vigente antes de enviar el expediente.</p>' : '') + '</div>';
    var tar = r.tareas || {}, sinArs = (r.docs.ars.datos || {}).noAplica, sinBanco = (r.docs.banco.datos || {}).noAplica, BANCO = c.tiendas ? bancoDeTienda(r.cliente, r.tienda) : 'Banco Popular';
    if (sinArs || sinBanco || c.tiendas) h += '<div class="card"><h3>Tareas de ingreso</h3>' +
      (sinArs ? '<label class="check" style="margin-bottom:8px"><input type="checkbox" data-tarea="ars"' + (tar.ars ? ' checked' : '') + '> No tiene ARS: hacer la solicitud de afiliación a ARS</label>' : '') +
      (sinBanco ? '<label class="check"><input type="checkbox" data-tarea="banco"' + (tar.banco ? ' checked' : '') + '> No tiene cuenta en ' + esc(BANCO) + ': ' + (c.tiendas ? 'enviarle la carta y confirmar la apertura' : 'orientarlo para abrirla al ingresar') + '</label>' : '') +
      (c.tiendas ? '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="small">Carta para abrir cuenta en <b>' + esc(BANCO) + '</b>:</span>' +
        (r.cartaBancoArchivo ? '<button class="btn sm" data-ver="' + r.cartaBancoArchivo.fileId + '">👁 Ver carta</button><a class="btn sm ok" target="_blank" href="' + wa(r, msgCarta(r)) + '">WhatsApp: carta lista</a>' : '') +
        '<label class="btn sm">' + (r.cartaBancoArchivo ? 'Cambiar carta' : '⬆ Subir carta (el candidato la descarga)') + '<input type="file" class="hidden" id="upCarta" accept="application/pdf,image/*"></label></div>' : '') + '</div>';

    // Depuración
    h += '<div class="card"><h3>Depuración</h3><div class="semaforo">' + sem(dep.docs, 'Documentos', dep.pendientesRevision ? dep.pendientesRevision + ' por revisar' : '') + sem(dep.lab, 'Evaluación pre empleo', r.lab.resultado === 'apto' ? 'Apto' : '') +
      sem(dep.referencia, datosRef(r).primerEmpleo ? 'Referencia personal' : 'Referencia laboral', datosRef(r).primerEmpleo ? 'Primer empleo' : '') + sem(dep.familiares, 'Familiares en ' + c.nombre, r.familiares.declara === 'si' ? 'Declaró que SÍ' : r.familiares.declara === 'no' ? 'Declaró que no' : '') +
      (dep.evaluacion !== 'na' ? sem(dep.evaluacion, 'Evaluación del puesto', (r.evaluacion || {}).completadaEn ? 'Completada ' + fechaCorta(r.evaluacion.completadaEn) : ((r.evaluacion || {}).abiertaEn ? 'Abierta, sin terminar' : 'Sin abrir')) : '') + '</div>' +
      (dep.listo ? '<div class="aviso ok" style="margin-top:12px">Depuración completa. Puede descargar el expediente y enviarlo a ' + esc(c.nombre) + '.</div>' : '') +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;align-items:center"><button class="btn pri" id="expPdf">⬇ Expediente completo (PDF)</button><button class="btn" id="expZip">⬇ Archivos sueltos (ZIP)</button>' + (API.demo ? '' : '<button class="btn sm" id="drive">Carpeta en Drive ↗</button>') +
      '<div class="sp"></div><select id="estado" style="max-width:210px"><option value="activo">Estado: En proceso</option><option value="pausa">Estado: En pausa</option><option value="listo">Estado: Expediente listo</option><option value="ingreso">Estado: Listo para ingreso</option><option value="enviado_cliente">Estado: Enviado al cliente</option><option value="descartado">Estado: Descartado</option></select></div><div id="expProg" class="tiny muted" style="margin-top:6px"></div></div>';

    // Documentos
    h += '<div class="card"><h3>Documentos</h3>';
    docsDe(r).forEach(function (doc) {
      var d = r.docs[doc.id]; if (!d) return;
      if (doc.tipo === 'datos' || doc.tipo === 'induccion') { var ok0 = pasoHecho(r, doc.id); h += '<div class="doc-row"><div class="num" style="width:28px;height:28px;font-size:.8rem">' + doc.n + '</div><div class="t"><div style="font-weight:600;font-size:.92rem">' + esc(doc.titulo) + '</div><div class="tiny muted">Ver detalle abajo</div></div><span class="pill ' + (ok0 ? 'ok' : 'gris') + '">' + (ok0 ? 'Completo' : 'Pendiente') + '</span></div>'; return; }
      var est = d.datos && d.datos.noAplica ? '<span class="pill gris">No aplica</span>' : '<span class="pill ' + ({ aprobado: 'ok', rechazado: 'mal', recibido: 'pend' }[d.estado] || 'gris') + '">' + ({ aprobado: 'Aprobado', rechazado: 'Rechazado', recibido: 'Por revisar', pendiente: 'Pendiente' }[d.estado]) + '</span>';
      var extra = '';
      if (doc.tipo === 'laboratorio') { extra = r.lab.asistio ? 'Fue el ' + esc(r.lab.fechaAsistencia) : (r.lab.referimiento ? 'Referimiento listo, aún no va' : 'Falta generar referimiento'); est = '<span class="pill ' + (r.lab.resultado === 'apto' ? 'ok' : r.lab.resultado === 'no_apto' ? 'mal' : 'gris') + '">' + (r.lab.resultado === 'apto' ? 'Apto' : r.lab.resultado === 'no_apto' ? 'No apto' : 'Ver abajo') + '</span>'; }
      else if (doc.tipo === 'referencia') extra = refs.length ? esc(refs.map(function (x) { return x.nombre; }).join(', ')) : 'No ha enviado';
      else if (d.datos && d.datos.codigo) extra = 'Firmado digitalmente ' + fechaHora(d.datos.firmadoEn) + ' · código ' + esc(d.datos.codigo);
      if (doc.id === 'declaracion' && d.datos && d.datos.familiares) extra += (extra ? ' · ' : '') + '<b style="color:' + (d.datos.familiares === 'si' ? 'var(--mal)' : 'var(--ok)') + '">Familiares en ' + esc(c.nombre) + ': ' + (d.datos.familiares === 'si' ? 'SÍ' : 'No') + '</b>';
      if (d.estado === 'rechazado' && d.nota) extra += ' · <span style="color:var(--mal)">' + esc(d.nota) + '</span>';
      h += '<div class="doc-row"><div class="num" style="width:28px;height:28px;font-size:.8rem">' + doc.n + '</div><div class="t"><div style="font-weight:600;font-size:.92rem">' + esc(doc.titulo) + '</div><div class="tiny muted">' + extra + '</div>' +
        ((d.archivos || []).length ? '<div class="archivos">' + d.archivos.map(function (a) { return '<button class="btn sm" data-ver="' + a.fileId + '">👁 ' + esc(a.nombre) + '</button>'; }).join('') + '</div>' : '') + '</div>' + est +
        ((doc.tipo === 'archivo' || doc.tipo === 'formulario') ? '<label class="btn sm" title="Subir este documento yo (RRHH)">⬆<input type="file" class="hidden" data-subirdoc="' + doc.id + '" accept="image/*,application/pdf" multiple></label>' : '') +
        ((doc.tipo === 'archivo' || doc.tipo === 'formulario') && d.archivos.length && !(d.datos && d.datos.noAplica) ? '<button class="btn sm ok" data-aprobar="' + doc.id + '" title="Aprobar">✓</button><button class="btn sm mal" data-rechazar="' + doc.id + '" title="Rechazar y pedir que lo corrija">✕</button>' : '') + '</div>';
    });
    h += '</div>';

    // Laboratorio
    var lab = r.lab;
    h += '<div class="card"><h3>Evaluación pre empleo · Laboratorios Referencia</h3><div class="interno"><div class="tiny" style="color:var(--azul);font-weight:700;margin-bottom:6px">USO INTERNO — EL CANDIDATO NO VE ESTO</div>' +
      '<div class="grid g2"><div><div class="tiny muted">Prueba a solicitar</div><b style="font-size:1.1rem">' + esc(lab.prueba) + '</b></div><div><div class="tiny muted">Datos para el portal del laboratorio</div><div class="small">' + esc(r.nombre) + ' · ' + esc(r.cedula || 'sin cédula') + '<br>Cuenta del laboratorio: ' + esc(cuentaLab(r.cliente)) + '</div></div></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn sm" id="cpLab">Copiar datos</button>' + (cfg.LAB_PORTAL_URL ? '<a class="btn sm" target="_blank" href="' + esc(cfg.LAB_PORTAL_URL) + '">Abrir portal del laboratorio ↗</a>' : '') + '</div></div>' +
      '<div style="margin-top:14px" class="grid g2"><div><label>1. Referimiento</label>' + (lab.referimiento ? '<div class="aviso ok" style="margin:0 0 8px">Generado ' + fechaHora(lab.referimientoEn) + '. El candidato ya ve las instrucciones para ir.</div>' : '<button class="btn sm pri" id="labRef">Marcar referimiento generado</button> ') +
      '<label class="btn sm" style="margin-top:6px">Subir referimiento (el candidato lo descarga)<input type="file" class="hidden" id="upRef" accept="application/pdf,image/*"></label>' + (lab.referimientoArchivo ? ' <button class="btn sm" data-ver="' + lab.referimientoArchivo.fileId + '">👁 Ver</button>' : '') +
      (lab.referimiento && !lab.asistio ? '<div style="margin-top:8px"><a class="btn sm ok" target="_blank" href="' + wa(r, msgLab(r)) + '">WhatsApp: avisar que puede ir</a></div>' : '') + '</div>' +
      '<div><label>2. Resultado</label><select id="labRes"><option value="">Pendiente</option><option value="apto"' + (lab.resultado === 'apto' ? ' selected' : '') + '>Apto para trabajar</option><option value="no_apto"' + (lab.resultado === 'no_apto' ? ' selected' : '') + '>No apto</option></select>' +
      '<div style="margin-top:8px"><label class="btn sm">Subir resultado<input type="file" class="hidden" id="upRes" accept="application/pdf,image/*"></label>' + (lab.resultadoArchivo ? ' <button class="btn sm" data-ver="' + lab.resultadoArchivo.fileId + '">👁 Ver resultado</button>' : '') + '</div>' +
      '<div class="tiny muted" style="margin-top:6px">' + (lab.asistio ? 'El candidato indicó que fue el ' + esc(lab.fechaAsistencia) : 'El candidato aún no indica que fue.') + '</div></div></div>' +
      '<div class="campo" style="margin-top:10px"><label>Notas internas del laboratorio</label><input id="labNotas" value="' + esc(lab.notas) + '"></div></div>';

    // La Barra: datos y contactos + inducción
    if (docDe(r, 'datos')) {
      var dd = r.docs.datos.datos || {};
      h += '<div class="card"><h3>Datos y contactos del candidato</h3>' + (dd.completo ?
        '<div class="grid g2 small"><div>Nacimiento: <b>' + esc(dd.nacimiento || '') + '</b></div><div>Correo: <b>' + esc(dd.correo || '') + '</b></div><div>Dirección: <b>' + esc(dd.direccion || '') + '</b></div><div>Talla: <b>' + esc(dd.talla || '—') + '</b></div>' +
        '<div>Emergencia: <b>' + esc(dd.emergenciaNombre || '') + '</b>' + (dd.emergenciaParentesco ? ' (' + esc(dd.emergenciaParentesco) + ')' : '') + ' · ' + esc(dd.emergenciaTelefono || '') + '</div></div>' +
        '<div class="interno" style="margin-top:10px"><div class="tiny" style="color:var(--azul);font-weight:700">CONFIDENCIAL — SALUD</div><div class="small">' + (dd.salud === 'si' ? '<b>Sí</b>: ' + esc(dd.saludDetalle || '') : 'No reporta condiciones') + '</div></div>'
        : '<p class="small muted">El candidato aún no completa sus datos.</p>') + '</div>';
    }
    if (docDe(r, 'induccion')) {
      var di = r.docs.induccion.datos || {}, qz = di.quiz;
      h += '<div class="card"><h3>Inducción · ' + esc(docDe(r, 'induccion').titulo.replace(' (inducción)', '')) + '</h3><div class="small">Temas leídos: <b>' + (di.leidos || []).length + ' de ' + (di.modulosTotal || 7) + '</b> · Cuestionario: <b>' + (qz ? qz.correctas + ' de ' + qz.total + ' correctas' : 'pendiente') + '</b>' +
        (di.requiereProtocolo ? ' · Protocolo: <b>' + (di.protocolo ? 'leído' : 'pendiente') + '</b>' : '') + (r.cliente === 'labarra' ? ' · Compromiso de integridad: <b>' + (di.compromiso ? 'firmado ' + fechaCorta(di.compromiso.firmadoEn) : 'pendiente') + '</b>' : '') + (di.talla ? ' · Talla T-shirt: <b>' + esc(di.talla) + '</b>' : '') + '</div>' +
        ((r.docs.induccion.archivos || []).length ? '<div class="archivos">' + r.docs.induccion.archivos.map(function (a) { return '<button class="btn sm" data-ver="' + a.fileId + '">👁 ' + esc(a.nombre) + '</button>'; }).join('') + '</div>' : '') +
        (di.completo ? '<div class="aviso ok" style="margin-top:10px">Inducción completada.</div>' : '') + '<p class="tiny muted">La inducción no confirma la contratación.</p></div>';
    }

    function bloqueRRHH2(t, a) { return bloqueRRHH(t, a); }
    // Fecha de ingreso y mensaje de bienvenida
    var ing = r.ingreso || {};
    h += '<div class="card"><h3>Fecha de ingreso y mensaje de bienvenida</h3><p class="small muted">Llénelo cuando tenga la fecha. El mensaje sale listo para WhatsApp' + (docDe(r, 'induccion') ? ', con el enlace a su inducción' : '') + '.</p>' +
      '<div class="grid g2"><div class="campo"><label>Fecha de ingreso</label><input type="date" id="ingFecha" value="' + esc(ing.fecha || '') + '"></div><div class="campo"><label>Hora</label><select id="ingHora"><option value="">Elija la hora…</option>' + HORAS_INGRESO.map(function (hh) { return '<option value="' + hh[0] + '"' + (ing.hora === hh[0] ? ' selected' : '') + '>' + hh[1] + '</option>'; }).join('') +
        (ing.hora && !HORAS_INGRESO.some(function (hh) { return hh[0] === ing.hora; }) ? '<option value="' + esc(ing.hora) + '" selected>' + esc(ing.hora) + ' (revisar)</option>' : '') + '</select></div>' +
      '<div class="campo"><label>Sucursal</label><input id="ingSucursal" list="ingSucs" placeholder="Ej.: Altice Villa Mella" value="' + esc(ing.sucursal || r.tienda || '') + '"><datalist id="ingSucs">' + sucursalesConocidas().map(function (x) { return '<option value="' + esc(x.sucursal) + '">'; }).join('') + '</datalist></div><div class="campo"><label>Dirección</label><input id="ingDireccion" placeholder="Si la deja vacía dice: Pendiente confirmar" value="' + esc(ing.direccion || '') + '"></div></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="btn sm pri" id="ingGuardar">Guardar fecha</button>' +
      (ing.fecha ? '<a class="btn sm ok" target="_blank" data-msg="ingreso" href="' + wa(r, msgIngreso(r)) + '">WhatsApp: mensaje de ingreso</a><button class="btn sm" id="cpIng">Copiar mensaje de ingreso</button>' : '') +
      (!c.tiendas ? '<label class="btn sm">' + (r.cartaBancoArchivo ? 'Cambiar carta de nómina' : '⬆ Subir carta de nómina') + '<input type="file" class="hidden" id="upCartaIng" accept="application/pdf,image/*"></label>' + (r.cartaBancoArchivo ? '<button class="btn sm" data-ver="' + r.cartaBancoArchivo.fileId + '">👁 Ver carta</button>' : '') : '') + '</div>' +
      (!c.tiendas ? '<p class="tiny muted" style="margin-top:6px">Si sube la carta aquí, el candidato la descarga desde su enlace y el mensaje se lo indica. Si no, adjúntela en WhatsApp.</p>' : '') + '</div>';

    // Evaluaciones psicométricas
    var ps = r.psico || {}, correoC = r.correo || ((r.docs.datos && r.docs.datos.datos) || {}).correo || '';
    h += '<div class="card"><h3>Evaluaciones psicométricas</h3>' +
      '<div class="small" style="margin-bottom:8px">Correo del candidato: ' + (correoC ? '<b>' + esc(correoC) + '</b> <button class="btn sm" data-copiar="' + esc(correoC) + '">Copiar</button>' : '<span class="pill pend">Sin correo</span> <span class="muted">Guárdelo en "Datos" cuando se lo envíe.</span>') + '</div>' +
      '<label class="check" style="margin-bottom:6px"><input type="checkbox" data-psico="enviada"' + (ps.enviada ? ' checked' : '') + '> Evaluaciones enviadas' + (ps.enviada ? ' <span class="muted tiny">(' + esc(fechaCorta(ps.enviada)) + ')</span>' : '') + '</label>' +
      '<label class="check"><input type="checkbox" data-psico="completada"' + (ps.completada ? ' checked' : '') + '> El candidato las completó' + (ps.completada ? ' <span class="muted tiny">(' + esc(fechaCorta(ps.completada)) + ')</span>' : '') + '</label>' +
      '<div style="margin-top:8px">' + bloqueRRHH2('psico', 'Suba aquí los resultados. Se incluyen al final del expediente.') + '</div></div>';

    // Tareas del primer día
    var tar2 = r.tareas || {}, LISTA_ING = tareasIngreso(r);
    var hechas = LISTA_ING.filter(function (x) { return tar2[x[0]]; }).length;
    h += '<div class="card"><h3>Primer día · tareas de ingreso <span class="pill ' + (hechas === LISTA_ING.length ? 'ok' : 'gris') + '">' + hechas + ' de ' + LISTA_ING.length + '</span></h3><p class="small muted">Márquelas cuando el colaborador ya entra.</p>' +
      LISTA_ING.map(function (x) { return '<label class="check" style="margin-bottom:6px"><input type="checkbox" data-ingreso="' + x[0] + '"' + (tar2[x[0]] ? ' checked' : '') + '> ' + esc(x[1]) + (tar2[x[0]] && tar2[x[0]] !== true ? ' <span class="muted tiny">(' + esc(fechaCorta(tar2[x[0]])) + ')</span>' : '') + '</label>'; }).join('') + '</div>';

    // CV y reportes de evaluación (solo RRHH)
    function bloqueRRHH(tipo, ayuda) {
      var rr = r.rrhh || {};
      var arr = rr[tipo] || [];
      return '<div class="doc-row" style="align-items:flex-start"><div class="t"><div style="font-weight:600;font-size:.92rem">' + TIPOS_RRHH[tipo].titulo + '</div><div class="tiny muted">' + ayuda + '</div>' +
        (arr.length ? '<div class="archivos">' + arr.map(function (a) { return '<span style="display:inline-flex;gap:4px"><button class="btn sm" data-ver="' + a.fileId + '">👁 ' + esc(a.nombre) + '</button><button class="btn sm mal" title="Quitar del expediente" data-quitarrrhh="' + tipo + '|' + a.fileId + '">×</button></span>'; }).join('') + '</div>' : '<div class="tiny muted" style="margin-top:4px">Sin archivos</div>') + '</div>' +
        '<label class="btn sm pri">⬆ Subir<input type="file" class="hidden" data-subirrrhh="' + tipo + '" accept="application/pdf,image/*,.doc,.docx" multiple></label></div>';
    }
    h += '<div class="card"><h3>CV y reportes de evaluación</h3><p class="small muted">Solo los ve RRHH. Se incluyen en el expediente PDF: el CV después de la portada y los reportes al final.</p>' +
      bloqueRRHH('cv', 'Currículum del candidato.') + bloqueRRHH('reportes', 'Briefing, resultados de pruebas u otros reportes. Puede subir varios.') + '</div>';

    // Evaluación del puesto
    var ev = r.evaluacion || {};
    h += '<div class="card"><h3>Evaluación del puesto</h3><p class="small muted">Constancia de conocimientos para el puesto (sin nota). Pegue el enlace: el candidato lo verá como el paso 4 y la hará cuando esté listo.</p>' +
      '<div class="grid g2"><div class="campo"><label>Enlace de la evaluación</label><input id="evUrl" type="url" placeholder="https://…" value="' + esc(ev.url || '') + '"></div><div class="campo"><label>Nombre</label><input id="evNom" placeholder="Ej.: Prueba técnica QA" value="' + esc(ev.nombre || '') + '"></div></div>' +
      '<div class="campo"><label>Instrucciones para el candidato (opcional)</label><input id="evIns" placeholder="Ej.: Dura 45 minutos. Use computadora si puede." value="' + esc(ev.instrucciones || '') + '"></div>' +
      (ev.url ? '<div class="small" style="margin-bottom:10px">' + (ev.completadaEn ? '<span class="pill ok">Completada ' + fechaHora(ev.completadaEn) + '</span>' : ev.abiertaEn ? '<span class="pill pend">Abierta ' + fechaHora(ev.abiertaEn) + ', sin terminar</span>' : '<span class="pill gris">El candidato aún no la abre</span>') + '</div>' : '') +
      '<button class="btn pri sm" id="evGuardar">Guardar evaluación</button></div>';

    // Referencia
    var RF = refFormHTML(r), rf = r.referencia, primerE = RF.primerE;
    h += '<div class="card"><h3>' + (primerE ? 'Referencia personal · primer empleo' : 'Referencia laboral') + '</h3>' + (primerE ? '<div class="aviso pend">Es su primer empleo: la referencia es <b>personal</b> (amigo, compañero de estudio, vecino…). No puede ser familiar.</div>' : '') + (refs.length ? refs.map(function (x) { return '<div class="doc-row"><div class="t"><b>' + esc(x.nombre) + '</b> <span class="muted small">' + esc((primerE ? [x.relacion, x.ocupacion] : [x.cargo, x.empresa]).filter(Boolean).join(' · ')) + '</span><div class="small">' + esc(x.telefono) + (x.fechaSalida ? ' · salió ' + esc(x.fechaSalida) : '') + (x.trabajaAun === 'si' ? ' · <b style="color:var(--mal)">todavía trabaja ahí</b>' : x.trabajaAun === 'no' ? ' · <span style="color:var(--ok)">ya no trabaja ahí</span>' : '') + '</div></div><a class="btn sm" href="tel:' + esc(x.telefono) + '">Llamar</a><a class="btn sm" target="_blank" href="https://wa.me/' + telWa(x.telefono) + '">WhatsApp</a></div>'; }).join('') : '<p class="muted small">El candidato todavía no envía el contacto. Puede llenar el formulario igual.</p>') +
      RF.html +
      (function () { var vv = rf.validacion || {}; return '<div class="val-ref"><button class="btn sm" id="refPedirVal">📲 Pedir validación a ' + esc(VALIDADORA) + '</button>' +
        (vv.completadaEn ? ' <span class="pill ok">Validada por ' + esc(rf.verificadoPor || vv.por) + ' · ' + fechaHora(vv.completadaEn) + '</span>' : vv.solicitadaEn ? ' <span class="pill pend">Enviada a ' + esc(vv.por) + ' · ' + fechaHora(vv.solicitadaEn) + ' · pendiente</span>' : '') +
        (vv.codigo ? ' <button class="btn sm" id="refCpVal">Copiar mensaje</button>' : '') + ' <a href="#" class="small" id="refTelVal">Cambiar número de ' + esc(VALIDADORA) + '</a></div>'; })() +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri sm" id="refGuardar">Guardar referencia</button><button class="btn sm" id="refPdf">⬇ PDF de la referencia</button>' + (rf.verificada ? '<span class="pill ok">Verificada ' + esc(rf.fecha) + '</span>' : '') + '</div></div>';

    // Familiares
    var fm = r.familiares;
    h += '<div class="card"><h3>Familiares en ' + esc(c.nombre) + '</h3>' +
      (fm.declara ? '<div class="aviso ' + (fm.declara === 'si' ? 'mal' : 'ok') + '">El candidato declaró: <b>' + (fm.declara === 'si' ? 'SÍ tiene familiares' : 'No tiene familiares') + '</b> en ' + esc(c.nombre) + ' o contratistas.' + (fm.detalle ? '<br>' + esc(fm.detalle) : '') + '</div>' : '<p class="muted small">El candidato aún no responde (paso 3).</p>') +
      '<div class="grid g2"><label class="check"><input type="checkbox" id="famVer"' + (fm.verificado ? ' checked' : '') + '> Verificado (revisé con el cliente / listado)</label><label class="check"><input type="checkbox" id="famCon"' + (fm.conflicto ? ' checked' : '') + '> Hay conflicto (tiene familiar en la empresa)</label></div>' +
      '<div class="campo" style="margin-top:8px"><label>Notas</label><input id="famNotas" value="' + esc(fm.notas) + '"></div><button class="btn pri sm" id="famGuardar">Guardar</button></div>';

    // Datos
    h += '<div class="card"><h3>Datos del candidato</h3><div class="grid g3">' +
      [['nombre', 'Nombre'], ['cedula', 'Cédula'], ['cedulaVence', 'Cédula vence (AAAA-MM-DD)'], ['telefono', 'Teléfono'], ['correo', 'Correo'], ['vacante.posicion', 'Posición'], ['vacante.salario', 'Salario RD$'], ['vacante.contratoMeses', 'Contrato (meses)']].concat(c.turnos ? [['turno', 'Turno'], ['lider', 'Líder'], ['liderTelefono', 'Teléfono del líder']] : []).map(function (x) {
        var v = x[0].split('.').reduce(function (o, k) { return o == null ? '' : o[k]; }, r); if (v == null) v = ''; return '<div class="campo"><label>' + x[1] + '</label><input data-campo="' + x[0] + '" value="' + esc(v) + '"></div>';
      }).join('') + '<div class="campo"><label>Sexo (interno)</label><select data-campo="sexo"><option value="F"' + (r.sexo === 'F' ? ' selected' : '') + '>Femenino</option><option value="M"' + (r.sexo === 'M' ? ' selected' : '') + '>Masculino</option></select></div></div>' +
      '<div class="campo"><label>Notas internas</label><textarea data-campo="notas" rows="2">' + esc(r.notas) + '</textarea></div><button class="btn sm" id="datosGuardar">Guardar datos</button></div>';

    h += '<div class="card"><h3>Historial</h3><div class="hist">' + r.historial.slice().reverse().map(function (x) { return '<div><b>' + fechaHora(x.t) + '</b> · ' + esc(x.msg) + '</div>'; }).join('') + '</div></div></div>';
    $('#panelIn').innerHTML = h;
    enlazarDetalle();
  }

  function enlazarDetalle() {
    var r = REC;
    $('#cerrar').onclick = cerrar;
    $('#cpEnlace').onclick = function () { copiar(enlace(r)); };
    function marcarMsg(id) { if (!id) return; setTimeout(function () { cambiar([['mensajes.' + id, ahoraISO()]], 'Mensaje marcado como enviado'); }, 300); }
    $$('[data-msg]').forEach(function (a) { a.addEventListener('click', function () { marcarMsg(a.getAttribute('data-msg')); }); });
    $$('[data-cpmsg]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-cpmsg'); copiar(MSGS[id]); marcarMsg(id); }; });
    var bli = $('#listoIngreso'); if (bli) bli.onclick = function () {
      var faltan = docsDe(r).filter(function (d) { return d.tipo !== 'induccion' && !pasoHecho(r, d.id); }).map(function (d) { return '• ' + (d.corto || d.titulo); });
      var dp = depuracion(r), dep2 = [['docs', 'Documentos aprobados'], ['lab', 'Evaluación pre empleo (apto)'], ['referencia', 'Referencia verificada'], ['familiares', 'Familiares verificados']].filter(function (x) { return dp[x[0]] !== 'ok' && dp[x[0]] !== 'na'; }).map(function (x) { return '• ' + x[1]; });
      if ((faltan.length || dep2.length) && !confirm('Todavía falta:\n' + faltan.concat(dep2).join('\n') + '\n\n¿Marcarlo como listo para ingreso de todos modos?')) return;
      cambiar([['listoIngreso', { en: ahoraISO() }], ['pausa', { activa: false }]], 'Listo para ingreso');
    };
    var bqi = $('#quitarIngreso'); if (bqi) bqi.onclick = function () { cambiar([['listoIngreso', { en: '' }]], 'Quitado'); };
    var bp = $('#pausar'); if (bp) bp.onclick = function () {
      var msg = prompt('Mensaje para el candidato (opcional). Ej.: "Estamos esperando respuesta del cliente."', ''); if (msg === null) return;
      var nota = prompt('Nota interna, solo para RRHH (opcional):', ''); if (nota === null) nota = '';
      cambiar([['pausa', { activa: true, desde: ahoraISO(), mensaje: msg.trim(), nota: nota.trim() }]], 'Proceso en pausa');
    };
    var br = $('#reanudar'); if (br) br.onclick = function () {
      var dias = Math.ceil(diasEnPausa(r) * 10) / 10;
      cambiar([['plazoExtraDias', Math.round((Number(r.plazoExtraDias || 0) + dias) * 10) / 10], ['pausa', { activa: false, reanudado: ahoraISO(), ultima: r.pausa }]], 'Proceso reanudado');
    };
    var ext = $('#extender'); if (ext) ext.onclick = function () { cambiar([['plazoExtraDias', Number(r.plazoExtraDias || 0) + 2]], 'Plazo extendido 2 días'); };
    $$('[data-psico]').forEach(function (c) { c.onchange = function () { cambiar([['psico.' + c.getAttribute('data-psico'), c.checked ? ahoraISO() : false]], 'Guardado'); }; });
    $$('[data-ingreso]').forEach(function (c) { c.onchange = function () { cambiar([['tareas.' + c.getAttribute('data-ingreso'), c.checked ? ahoraISO() : false]], 'Guardado'); }; });
    $$('[data-copiar]').forEach(function (b) { b.onclick = function () { copiar(b.getAttribute('data-copiar')); }; });
    $$('[data-tarea]').forEach(function (c) { c.onchange = function () { cambiar([['tareas.' + c.getAttribute('data-tarea'), c.checked]], 'Guardado'); }; });
    $$('[data-subirdoc]').forEach(function (inp) { inp.onchange = async function () {
      var fs = Array.prototype.slice.call(inp.files || []); if (!fs.length) return; toast('Subiendo…');
      try { var arr = []; for (var i = 0; i < fs.length && i < 3; i++) arr.push(await prepararArchivo(fs[i])); REC = await call('admin.subirDoc', { id: r.id, doc: inp.getAttribute('data-subirdoc'), archivos: arr }); pintarDetalle(); toast('Documento guardado y aprobado', 'ok'); } catch (e) { toast(e.message, 'mal'); }
    }; });
    $$('[data-ver]').forEach(function (b) { b.onclick = function () { verArchivo(b.getAttribute('data-ver')); }; });
    $$('[data-aprobar]').forEach(function (b) { b.onclick = async function () { try { REC = await call('admin.docEstado', { id: r.id, doc: b.getAttribute('data-aprobar'), estado: 'aprobado' }); pintarDetalle(); } catch (e) { toast(e.message, 'mal'); } }; });
    $$('[data-rechazar]').forEach(function (b) {
      b.onclick = async function () {
        var nota = prompt('¿Qué debe corregir el candidato? (lo verá en su enlace)', 'El documento no se ve claro. Vuelva a subirlo escaneado.'); if (nota === null) return;
        try { REC = await call('admin.docEstado', { id: r.id, doc: b.getAttribute('data-rechazar'), estado: 'rechazado', nota: nota }); pintarDetalle(); toast('Rechazado. Envíele el recordatorio por WhatsApp.', 'ok'); } catch (e) { toast(e.message, 'mal'); }
      };
    });
    $('#estado').value = r.estado === 'activo' && r.pausa && r.pausa.activa ? 'pausa' : (r.listoIngreso && r.listoIngreso.en && (r.estado === 'activo' || r.estado === 'listo') ? 'ingreso' : r.estado);
    $('#estado').onchange = function () {
      var v = this.value;
      if (v === 'pausa') { this.value = r.estado; var b1 = $('#pausar'); if (b1) b1.click(); return; }
      if (v === 'ingreso') { this.value = r.estado; var b2 = $('#listoIngreso'); if (b2) b2.click(); return; }
      if (v === 'activo' && ((r.pausa && r.pausa.activa) || (r.listoIngreso && r.listoIngreso.en))) {
        var ch = [['estado', 'activo']];
        if (r.pausa && r.pausa.activa) ch.push(['plazoExtraDias', Math.round((Number(r.plazoExtraDias || 0) + diasEnPausa(r)) * 10) / 10], ['pausa', { activa: false, reanudado: ahoraISO(), ultima: r.pausa }]);
        if (r.listoIngreso && r.listoIngreso.en) ch.push(['listoIngreso', { en: '' }]);
        return cambiar(ch, 'Estado actualizado');
      }
      if (v === 'listo' && !depuracion(r).listo && !confirm('La depuración no está completa. ¿Marcar como listo de todas formas?')) { this.value = r.estado; return; }
      cambiar([['estado', v]], 'Estado actualizado');
    };
    $('#cpLab').onclick = function () { copiar('Nombre: ' + r.nombre + '\nCédula: ' + r.cedula + '\nEmpresa: ' + cuentaLab(r.cliente) + '\nPrueba: ' + r.lab.prueba); };
    var lr = $('#labRef'); if (lr) lr.onclick = function () { cambiar([['lab.referimiento', true]], 'Referimiento marcado. Avísele por WhatsApp.'); };
    async function subirLab(input, campo) {
      var f = input.files[0]; if (!f) return; toast('Subiendo…');
      try { var a = await prepararArchivo(f); REC = await call('admin.subirLab', { id: r.id, campo: campo, archivo: a }); pintarDetalle(); toast('Archivo guardado', 'ok'); } catch (e) { toast(e.message, 'mal'); }
    }
    $('#upRef').onchange = function () { subirLab(this, 'referimiento'); };
    $('#upRes').onchange = function () { subirLab(this, 'resultado'); };
    var uc = $('#upCarta'); if (uc) uc.onchange = function () { subirLab(this, 'cartaBanco'); };
    var uci = $('#upCartaIng'); if (uci) uci.onchange = function () { subirLab(this, 'cartaBanco'); };
    $('#ingSucursal').onchange = function () {
      var k = sucursalesConocidas().filter(function (x) { return x.sucursal.toLowerCase() === $('#ingSucursal').value.trim().toLowerCase(); })[0];
      if (k && k.direccion && !$('#ingDireccion').value.trim()) { $('#ingDireccion').value = k.direccion; toast('Dirección completada', 'ok'); }
    };
    $('#ingGuardar').onclick = function () {
      var f = $('#ingFecha').value; if (!f) return toast('Indique la fecha de ingreso', 'mal');
      if (!$('#ingHora').value) return toast('Elija la hora de ingreso', 'mal');
      if ($('#ingHora').value < '06:00' && !confirm('La hora es de madrugada (' + $('#ingHora').value + '). ¿Es correcta?')) return;
      if (new Date(f + 'T23:59:59') < new Date() && !confirm('La fecha ya pasó. ¿Guardarla de todos modos?')) return;
      cambiar([['ingreso.fecha', f], ['ingreso.hora', $('#ingHora').value], ['ingreso.sucursal', $('#ingSucursal').value.trim()], ['ingreso.direccion', $('#ingDireccion').value.trim()]], 'Fecha de ingreso guardada');
    };
    var cpi = $('#cpIng'); if (cpi) cpi.onclick = function () { copiar(msgIngreso(r)); marcarMsg('ingreso'); };
    $('#labRes').onchange = function () { cambiar([['lab.resultado', this.value]], 'Resultado guardado'); };
    $('#labNotas').onchange = function () { cambiar([['lab.notas', this.value]]); };
    var claveRefA = 'refadmin_' + r.id;
    if (!r.referencia.formulario) { try { var dr = JSON.parse(localStorage.getItem(claveRefA)); if (dr) {
      $$('#refForm [data-rf]').forEach(function (el) { var k = el.getAttribute('data-rf'); if (dr[k]) el.value = dr[k]; });
      Object.keys(dr.calif || {}).forEach(function (asp) { var el = $$('#refForm input[data-asp]').filter(function (x) { return x.getAttribute('data-asp') === asp && x.value === dr.calif[asp]; })[0]; if (el) el.checked = true; });
      if (dr.recontratar) { var rc0 = $('#refForm input[name=recontratar][value="' + dr.recontratar + '"]'); if (rc0) rc0.checked = true; }
    } } catch (e) {} }
    $('#refForm').addEventListener('input', function () { try { localStorage.setItem(claveRefA, JSON.stringify(leerRef())); } catch (e) {} });
    $('#refForm').addEventListener('change', function () { try { localStorage.setItem(claveRefA, JSON.stringify(leerRef())); } catch (e) {} });
    function leerRef() {
      var F = {}; $$('#refForm [data-rf]').forEach(function (el) { F[el.getAttribute('data-rf')] = el.value.trim(); });
      F.calif = {}; $$('#refForm input[data-asp]:checked').forEach(function (el) { F.calif[el.getAttribute('data-asp')] = el.value; });
      var rc = $('#refForm input[name=recontratar]:checked'); F.recontratar = rc ? rc.value : '';
      return F;
    }
    $('#refPedirVal').onclick = function () {
      var tel = telValidadora(false); if (!tel) return;
      var vv = r.referencia.validacion || {}, codigo = vv.codigo || (Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 8));
      window.open(wa({ telefono: tel }, msgValidacion(r, enlaceValidacion(r, codigo))), '_blank');
      cambiar([['referencia.validacion', { codigo: codigo, por: VALIDADORA, solicitadaEn: ahoraISO(), completadaEn: vv.completadaEn || '' }]], 'Mensaje listo para ' + VALIDADORA);
    };
    var cpv = $('#refCpVal'); if (cpv) cpv.onclick = function () { copiar(msgValidacion(r, enlaceValidacion(r, r.referencia.validacion.codigo))); };
    $('#refTelVal').onclick = function (e) { e.preventDefault(); if (telValidadora(true)) toast('Número guardado', 'ok'); };
    $('#refGuardar').onclick = function () {
      var res = $('#refRes').value; if (!res) return toast('Seleccione el resultado', 'mal');
      var F = leerRef();
      if (F.tipo === 'personal' && F.familiar === 'Sí' && res === 'positiva') return toast('Un familiar no puede ser referencia. Pida otra persona.', 'mal');
      cambiar([['referencia.formulario', F], ['referencia.resultado', res], ['referencia.contacto', F.suministrado], ['referencia.fecha', F.fecha], ['referencia.comentarios', F.comentarios], ['referencia.verificadoPor', F.verificadoPor], ['referencia.verificada', true]], 'Referencia guardada');
    };
    $('#refPdf').onclick = async function () {
      var copia = JSON.parse(JSON.stringify(r)); copia.referencia.formulario = leerRef();
      try { descargar(new Blob([await pdfReferencia(copia)], { type: 'application/pdf' }), (datosRef(r).primerEmpleo ? 'Referencia personal - ' : 'Referencia laboral - ') + r.nombre + '.pdf'); } catch (e) { toast(e.message, 'mal'); }
    };
    $$('[data-subirrrhh]').forEach(function (inp) { inp.onchange = async function () {
      var fs = Array.prototype.slice.call(inp.files || []); if (!fs.length) return; toast('Subiendo…');
      try { var arr = []; for (var i = 0; i < fs.length && i < 5; i++) arr.push(await prepararArchivo(fs[i])); REC = await call('admin.subirRRHH', { id: r.id, tipo: inp.getAttribute('data-subirrrhh'), archivos: arr }); pintarDetalle(); toast('Archivo guardado', 'ok'); } catch (e) { toast(e.message, 'mal'); }
    }; });
    $$('[data-quitarrrhh]').forEach(function (b) { b.onclick = async function () {
      if (!confirm('¿Quitar este archivo del expediente? (sigue guardado en Drive)')) return;
      var x = b.getAttribute('data-quitarrrhh').split('|');
      try { REC = await call('admin.quitarRRHH', { id: r.id, tipo: x[0], fileId: x[1] }); pintarDetalle(); } catch (e) { toast(e.message, 'mal'); }
    }; });
    $('#evGuardar').onclick = function () {
      var url = $('#evUrl').value.trim(); if (url && !/^https?:\/\//i.test(url)) return toast('El enlace debe empezar con https://', 'mal');
      var cambios = [['evaluacion.url', url], ['evaluacion.nombre', $('#evNom').value.trim()], ['evaluacion.instrucciones', $('#evIns').value.trim()]];
      cambiar(cambios, 'Evaluación guardada');
    };
    $('#famGuardar').onclick = function () { cambiar([['familiares.verificado', $('#famVer').checked], ['familiares.conflicto', $('#famCon').checked], ['familiares.notas', $('#famNotas').value]], 'Guardado'); };
    $('#datosGuardar').onclick = function () {
      var cambios = []; $$('[data-campo]').forEach(function (el) {
        var ruta = el.getAttribute('data-campo'), actual = ruta.split('.').reduce(function (o, k) { return o == null ? '' : o[k]; }, r), v = ruta === 'vacante.contratoMeses' ? Number(el.value) : el.value;
        if (String(actual == null ? '' : actual) !== String(v == null ? '' : v)) cambios.push([ruta, v]);
      });
      if (!cambios.length) return toast('Sin cambios'); cambiar(cambios, 'Datos guardados');
    };
    var dv = $('#drive'); if (dv) dv.onclick = async function () { try { var x = await call('admin.carpeta', { id: r.id }); window.open(x.url, '_blank'); } catch (e) { toast(e.message, 'mal'); } };
    $('#expPdf').onclick = async function () {
      var btn = this; btn.disabled = true; var prog = $('#expProg');
      try {
        var bytes = await pdfExpediente(r, function (fid) { return call('admin.archivo', { fileId: fid }); }, function (i, n, t) { prog.textContent = 'Agregando ' + i + ' de ' + n + ': ' + t + '…'; });
        var nombre = 'Expediente - ' + r.nombre + ' - ' + CLIENTES[r.cliente].nombre + '.pdf';
        descargar(new Blob([bytes], { type: 'application/pdf' }), nombre);
        prog.textContent = 'Expediente descargado.';
        if (!API.demo) { prog.textContent += ' Guardando copia en Drive…'; var g = await call('admin.guardarExpediente', { id: r.id, nombre: nombre, b64: bytesAB64(bytes) }); prog.innerHTML = 'Expediente descargado y guardado en Drive. <a target="_blank" href="' + g.url + '">Abrir en Drive</a>'; }
      } catch (e) { toast(e.message, 'mal'); prog.textContent = ''; }
      btn.disabled = false;
    };
    $('#expZip').onclick = async function () {
      var btn = this; btn.disabled = true; var prog = $('#expProg');
      try {
        var zip = new JSZip(), lista = [];
        docsDe(r).forEach(function (d) { ((r.docs[d.id] || {}).archivos || []).forEach(function (a) { lista.push(a); }); });
        if (r.lab.resultadoArchivo) lista.push(r.lab.resultadoArchivo);
        ((r.rrhh || {}).cv || []).concat((r.rrhh || {}).reportes || []).forEach(function (a) { lista.push(a); });
        for (var i = 0; i < lista.length; i++) { prog.textContent = 'Descargando ' + (i + 1) + ' de ' + lista.length + '…'; var f = await call('admin.archivo', { fileId: lista[i].fileId }); zip.file(lista[i].nombre, b64aBytes(f.b64)); }
        descargar(await zip.generateAsync({ type: 'blob' }), 'Documentos - ' + r.nombre + '.zip'); prog.textContent = 'ZIP descargado.';
      } catch (e) { toast(e.message, 'mal'); }
      btn.disabled = false;
    };
  }
  function descargar(blob, nombre) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500); }

  /* ---------------- Arranque ---------------- */
  if (KEY) app.innerHTML = '<div class="vacio">Cargando…</div>';
  if (SES || KEY) call('admin.lista').then(function (l) { LISTA = l; inicio(); }, login); else login();
})();
