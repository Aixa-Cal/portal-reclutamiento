/* Formulario de verificación de referencias (lo usan el panel de RRHH y la página de validación). */
function refFormHTML(r, opt) {
  opt = opt || {};
  var refs = (datosRef(r).refs || []);
    var rf = r.referencia, F = rf.formulario || {}, r0 = refs[0] || {};
  function v(k, def) { return esc(F[k] != null ? F[k] : (def || '')); }
  var primerE = !!datosRef(r).primerEmpleo;
  function formPersonal() {
    var rel = F.relacion || r0.relacion || '';
    return '<p class="small muted" style="margin-top:10px">Referencia personal corta: llámela y llene esto. <b>No puede ser familiar</b> (sí: amigo, compañero de estudio, vecino, profesor). Se guarda como PDF y entra en el expediente.</p><div id="refForm"><input type="hidden" data-rf="tipo" value="personal">' +
      '<div class="grid g3"><div class="campo"><label>Nombre de la referencia</label><input data-rf="suministrado" value="' + v('suministrado', rf.contacto || r0.nombre) + '"></div><div class="campo"><label>Teléfono</label><input data-rf="telefono" value="' + v('telefono', r0.telefono) + '"></div>' +
      '<div class="campo"><label>¿Qué es del candidato?</label><input data-rf="relacion" list="relPers" value="' + esc(rel) + '"><datalist id="relPers">' + RELACIONES_PERS.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist></div>' +
      '<div class="campo"><label>¿Desde cuándo lo conoce?</label><input data-rf="conoceDesde" placeholder="Ej.: 5 años" value="' + v('conoceDesde') + '"></div><div class="campo"><label>Ocupación de la referencia</label><input data-rf="ocupacion" value="' + v('ocupacion', r0.ocupacion) + '"></div>' +
      '<div class="campo"><label>¿Es familiar del candidato?</label><select data-rf="familiar"><option value="No"' + (F.familiar !== 'Sí' ? ' selected' : '') + '>No</option><option value="Sí"' + (F.familiar === 'Sí' ? ' selected' : '') + '>Sí (no sirve como referencia)</option></select></div></div>' +
      '<div style="overflow:auto"><table class="small"><thead><tr><th>¿Cómo es el candidato?</th>' + NIVELES_PERS.map(function (n) { return '<th style="text-align:center">' + n + '</th>'; }).join('') + '</tr></thead><tbody>' +
      ASPECTOS_PERS.map(function (asp, i) { var cal = (F.calif || {})[asp]; return '<tr><td>' + esc(asp) + '</td>' + NIVELES_PERS.map(function (n) { return '<td style="text-align:center;padding:6px"><input type="radio" style="width:auto" name="calp' + i + '" data-asp="' + esc(asp) + '" value="' + n + '"' + (cal === n ? ' checked' : '') + '></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="grid g2" style="margin-top:10px"><div class="campo"><label>¿Lo recomendaría para trabajar?</label><div class="radios" style="padding-top:8px"><label><input type="radio" name="recontratar" value="Sí"' + (F.recontratar === 'Sí' ? ' checked' : '') + '> Sí</label><label><input type="radio" name="recontratar" value="No"' + (F.recontratar === 'No' ? ' checked' : '') + '> No</label></div></div>' +
      '<div class="campo"><label>Fecha</label><input type="date" data-rf="fecha" value="' + v('fecha', rf.fecha || new Date().toISOString().slice(0, 10)) + '"></div></div>' +
      '<div class="campo"><label>Comentarios</label><input data-rf="comentarios" value="' + v('comentarios', rf.comentarios) + '"></div>';
  }
  var html = (primerE ? formPersonal() : '<p class="small muted" style="margin-top:10px">Llene esto mientras habla con la referencia. Se guarda como PDF "Solicitud de referencias laborales" y entra en el expediente.</p><div id="refForm">' +
      '<div class="grid g3"><div class="campo"><label>Empresa</label><input data-rf="empresa" value="' + v('empresa', r0.empresa) + '"></div><div class="campo"><label>Teléfono</label><input data-rf="telefono" value="' + v('telefono', r0.telefono) + '"></div><div class="campo"><label>Supervisor</label><input data-rf="supervisor" value="' + v('supervisor', r0.nombre) + '"></div>' +
      '<div class="campo"><label>Posición que ocupó</label><input data-rf="posicion" value="' + v('posicion') + '"></div><div class="campo"><label>Desde – hasta</label><input data-rf="periodo" placeholder="01/2022 – 06/2025" value="' + v('periodo') + '"></div><div class="campo"><label>Último salario</label><input data-rf="salario" value="' + v('salario') + '"></div></div>' +
      '<div style="overflow:auto"><table class="small"><thead><tr><th>Aspecto</th>' + NIVELES_REF.map(function (n) { return '<th style="text-align:center">' + n + '</th>'; }).join('') + '</tr></thead><tbody>' +
      ASPECTOS_REF.map(function (asp, i) { var cal = (F.calif || {})[asp]; return '<tr><td>' + esc(asp) + '</td>' + NIVELES_REF.map(function (n) { return '<td style="text-align:center;padding:6px"><input type="radio" style="width:auto" name="cal' + i + '" data-asp="' + esc(asp) + '" value="' + n + '"' + (cal === n ? ' checked' : '') + '></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="grid g2" style="margin-top:10px"><div class="campo"><label>Fortalezas</label><input data-rf="fortalezas" value="' + v('fortalezas') + '"></div><div class="campo"><label>Debilidades</label><input data-rf="debilidades" value="' + v('debilidades') + '"></div>' +
      '<div class="campo"><label>Motivo de salida</label><input data-rf="motivo" value="' + v('motivo') + '"></div><div class="campo"><label>¿Lo volvería a contratar?</label><div class="radios" style="padding-top:8px"><label><input type="radio" name="recontratar" value="Sí"' + (F.recontratar === 'Sí' ? ' checked' : '') + '> Sí</label><label><input type="radio" name="recontratar" value="No"' + (F.recontratar === 'No' ? ' checked' : '') + '> No</label></div></div></div>' +
      '<div class="campo"><label>Comentarios adicionales</label><input data-rf="comentarios" value="' + v('comentarios', rf.comentarios) + '"></div>' +
      '<div class="grid g3"><div class="campo"><label>Datos suministrados por</label><input data-rf="suministrado" value="' + v('suministrado', rf.contacto || r0.nombre) + '"></div><div class="campo"><label>Su posición</label><input data-rf="suministradoPos" value="' + v('suministradoPos', r0.cargo) + '"></div><div class="campo"><label>Fecha</label><input type="date" data-rf="fecha" value="' + v('fecha', rf.fecha || new Date().toISOString().slice(0, 10)) + '"></div></div>') +
      '<div class="grid g2"><div class="campo"><label>Resultado</label><select id="refRes"><option value="">Pendiente</option><option value="positiva"' + (rf.resultado === 'positiva' ? ' selected' : '') + '>Positiva</option><option value="negativa"' + (rf.resultado === 'negativa' ? ' selected' : '') + '>Negativa</option><option value="no_localizable"' + (rf.resultado === 'no_localizable' ? ' selected' : '') + '>No localizable</option></select></div><div class="campo"><label>Verificado por (RRHH)</label><input data-rf="verificadoPor" value="' + v('verificadoPor', opt.verificador || 'Aixa Castillo') + '"></div></div></div>';
  return { html: html, primerE: primerE, refs: refs };
}
function refFormLeer(root) {
  root = root || document;
  var F = {}; Array.prototype.forEach.call(root.querySelectorAll('#refForm [data-rf]'), function (el) { F[el.getAttribute('data-rf')] = el.value.trim(); });
  F.calif = {}; Array.prototype.forEach.call(root.querySelectorAll('#refForm input[data-asp]:checked'), function (el) { F.calif[el.getAttribute('data-asp')] = el.value; });
  var rc = root.querySelector('#refForm input[name=recontratar]:checked'); F.recontratar = rc ? rc.value : '';
  return F;
}
