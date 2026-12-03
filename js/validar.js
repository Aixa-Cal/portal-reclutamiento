/* Página para que otra persona de RRHH valide las referencias de un candidato. */
(function () {
  var q = new URLSearchParams(location.search), token = q.get('t'), codigo = q.get('c');
  var app = $('#app'), V = null;
  if (API.demo) $('#demo').classList.remove('hidden');
  function telWa(t) { var d = String(t || '').replace(/\D/g, ''); if (d.length === 10) d = '1' + d; return d; }
  if (!token || !codigo) { app.innerHTML = '<div class="card"><h2>Enlace incompleto</h2><p class="muted">Abra el enlace exacto que le enviaron por WhatsApp.</p></div>'; return; }

  async function cargar() {
    try { V = await API.call('val.ver', { token: token, codigo: codigo }); pintar(); }
    catch (e) { app.innerHTML = '<div class="card"><h2>No se pudo abrir</h2><p class="muted">' + esc(e.message) + '</p></div>'; }
  }
  function pintar(listo) {
    var RF = refFormHTML(V, { verificador: V.validacion.por || '' }), refs = RF.refs, rf = V.referencia;
    app.innerHTML =
      (listo ? '<div class="aviso ok" style="margin-top:16px"><b>¡Gracias! La referencia quedó guardada.</b> RRHH ya la puede ver. Si necesita corregir algo, cambie y vuelva a guardar.</div>' : '') +
      '<div class="card"><h2 style="margin-top:0">' + esc(V.nombre) + '</h2><p class="muted" style="margin-top:-6px">' + esc([V.posicion, V.clienteNombre].filter(Boolean).join(' · ')) + '</p>' +
      (rf.verificada && !listo ? '<span class="pill ok">Ya tiene una referencia guardada' + (rf.verificadoPor ? ' por ' + esc(rf.verificadoPor) : '') + '</span>' : '') +
      '<ol class="small" style="padding-left:18px;line-height:1.7"><li>Llame a la referencia (botón <b>Llamar</b>).</li><li>Mientras habla, llene el formulario.</li><li>Elija el resultado y toque <b>Guardar</b>.</li></ol></div>' +
      '<div class="card"><h3>' + (RF.primerE ? 'Referencia personal · primer empleo' : 'Referencia laboral') + '</h3>' +
      (RF.primerE ? '<div class="aviso pend">Es su primer empleo: la referencia es <b>personal</b>. No puede ser familiar.</div>' : '') +
      (refs.length ? refs.map(function (x) { return '<div class="doc-row"><div class="t"><b>' + esc(x.nombre) + '</b> <span class="muted small">' + esc((RF.primerE ? [x.relacion, x.ocupacion] : [x.cargo, x.empresa]).filter(Boolean).join(' · ')) + '</span><div class="small">' + esc(x.telefono) + (x.fechaSalida ? ' · salió ' + esc(x.fechaSalida) : '') + '</div></div><a class="btn sm" href="tel:' + esc(x.telefono) + '">Llamar</a><a class="btn sm" target="_blank" href="https://wa.me/' + telWa(x.telefono) + '">WhatsApp</a></div>'; }).join('') : '<p class="muted small">El candidato todavía no envió el contacto de su referencia.</p>') +
      RF.html +
      '<button class="btn pri" id="valGuardar" style="margin-top:6px">Guardar</button></div>';
    $('#valGuardar').onclick = guardar;
  }
  async function guardar() {
    var res = $('#refRes').value; if (!res) return toast('Elija el resultado', 'mal');
    var F = refFormLeer(document);
    if (!F.verificadoPor) return toast('Escriba su nombre en "Verificado por"', 'mal');
    var b = $('#valGuardar'); b.disabled = true; b.textContent = 'Guardando…';
    try { V = await API.call('val.guardar', { token: token, codigo: codigo, formulario: F, resultado: res }); pintar(true); window.scrollTo(0, 0); toast('Guardado', 'ok'); }
    catch (e) { toast(e.message, 'mal'); b.disabled = false; b.textContent = 'Guardar'; }
  }
  cargar();
})();
