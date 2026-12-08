/* Contenido de La Barra: inducción (tomado del portal La Barra Talento) y cuestionario del menú */

function dinero(v) { return 'RD$' + String(v || '').replace(/^RD\$/, ''); }

/* Cada tema: icono, título, "en pocas palabras" (clave), puntos cortos (p), Así sí / Así no, y un ejemplo de la vida real. */
function modulosTienda(V) {
  var t = V.tienda || 'su tienda', banco = V.banco, vac = V.vacante || {}, sal = dinero(vac.salario || '17,701.25');
  var nq = netoQuincenal(vac.salario), pu = puestoDe(V.cliente || 'labarra', vac.posicion) || {};
  var entreno = textoEntrenamiento(V.cliente || 'labarra', vac.posicion) || 'Su líder le asigna su día libre semanal.';
  var sandw = /sandwich/i.test(vac.posicion || ''), food = t === 'Food Shop Miraflores', com = textoComision(V.cliente || 'labarra', vac.posicion);
  var quincena = nq ? formatoRD(nq.neto) : '';
  var mods = [
    { id: 'bienvenida', icono: '👋', titulo: '¡Bienvenido/a al equipo!', sub: 'Lo primero que debe saber',
      clave: 'En La Barra hacemos los mejores sándwiches y batidas de Santo Domingo. Desde hoy, usted es parte de eso.',
      p: ['Su puesto: ' + (vac.posicion || '') + ' en ' + t + (V.turno ? ', turno ' + String(V.turno).replace(/\.$/, '') : '') + '.',
        (V.lider ? 'Su líder: ' + V.lider + (V.liderTelefono ? ' (' + V.liderTelefono + ')' : '') + '. Esa persona le enseña y le acompaña.' : 'Su líder le enseña y le acompaña en todo.'),
        entreno],
      ejemplo: { t: 'Su primer día de trabajo.', bien: 'Llega 10 minutos antes, se presenta con su líder y, si no sabe algo, pregunta.', mal: 'Hacer algo "a su manera" sin preguntar. Preguntar no es malo; equivocarse por no preguntar, sí.' } },

    { id: 'integridad', icono: '🤝', titulo: 'Integridad: lo más importante', sub: 'Sin esto, no hay relación laboral',
      clave: 'En La Barra no se roba, no se toma la propina y no se le miente al cliente. Si no puede cumplir con esto, este trabajo no es para usted.',
      si: ['La propina es colectiva: va completa al lugar de las propinas', 'Decir la verdad al cliente, aunque nos hayamos equivocado', 'Reportar a su líder cualquier error o faltante', 'Pedir apoyo a su líder cuando lo necesite'],
      no: ['Tomar dinero, comida o productos de la tienda', 'Guardarse una propina, aunque sea pequeña', 'Inventar excusas al cliente', 'Esconder un error'],
      ejemplos: [
        { t: 'Un cliente le pone RD$100 de propina en la mano.', bien: 'Le da las gracias y la pone con las propinas del equipo. La propina es de todos.', mal: 'Guardársela en el bolsillo. Eso es tomar dinero que es de todos.' },
        { t: 'Se le olvidó la batida de un cliente que lleva 15 minutos esperando.', bien: 'Le dice la verdad: "Disculpe, se me pasó su batida. Se la preparo ahora mismo". Si necesita ayuda, avisa a su líder.', mal: 'Decirle "es que se dañó la licuadora". Al cliente no se le miente.' }] },

    { id: 'presentacion', icono: '👕', titulo: 'Su presentación', sub: 'Lo primero que ve el cliente',
      clave: 'Venga SIEMPRE bien vestido/a, presentado/a e higienizado/a, con el uniforme limpio. NO se permiten chancletas.',
      si: ['Uniforme completo y limpio, todos los días', 'Gorra puesta y cabello recogido', 'Pantalón jean o negro', 'Zapatos cerrados', 'Bañado/a, uñas cortas y limpias'],
      no: ['Chancletas: NUNCA, ni un día', 'Uniforme sucio, manchado o arrugado', 'Uñas largas o postizas', 'Anillos, pulseras o relojes al preparar comida'],
      ejemplo: { t: 'Su uniforme se manchó ayer y no le dio tiempo de lavarlo.', bien: 'Lávelo la noche antes. Si no puede, avise a su líder antes de llegar.', mal: 'Venir con el uniforme sucio "porque nadie se va a fijar". El cliente sí se fija: juzga el sándwich por la persona que lo prepara.' } },

    { id: 'normas', icono: '⏰', titulo: 'Puntualidad y normas', sub: 'Lo que se espera cada día',
      clave: 'Llegue a tiempo, registre su entrada y salida, y avise ANTES si pasa algo.',
      si: ['Registrar su entrada y salida en el sistema', 'Seguir las recetas y medidas tal como se le enseñan', 'Tratar con respeto a clientes y compañeros', 'Avisar faltantes o equipos dañados'],
      no: ['Usar el celular mientras atiende', 'Cambiar turnos o días libres sin permiso', 'Dejar su puesto sin avisar'],
      ejemplo: { t: 'Hay mucho tráfico y va a llegar tarde.', bien: 'Escriba a su líder ANTES de su hora de entrada.', mal: 'Llegar tarde y explicar después.' } },

    { id: 'servicio', icono: '🙋', titulo: 'Cómo atendemos al cliente', sub: 'Siempre en este orden',
      clave: 'El saludo es ley: "¡Bienvenido a La Barra!". Luego: tomar la orden → confirmar → cobrar → entregar.',
      p: ['1. Saludar: "¡Bienvenido a La Barra!"', '2. Tomar la orden. Si es mucho, anótelo.', '3. Confirmar: repita el pedido al cliente.', '4. Cobrar.', '5. Entregar, revisando que esté igual a lo que pidió.',
        'Tomamos órdenes de 3 formas:', '🪑 En barra: el cliente pide y come en la tienda.', '🛵 Delivery: se anota la dirección completa y un teléfono, y se le dice el tiempo aproximado de entrega.', '🥡 Para llevar (takeout): se confirma el nombre de quien lo va a recoger y en qué sucursal.'],
      ejemplos: [{ t: 'Llaman para un delivery de 2 sándwiches.', bien: 'Saluda, anota el pedido, la dirección completa (calle, número, referencia) y el teléfono, confirma todo, dice el total y el tiempo aproximado.', mal: 'Anotar solo "2 sándwiches para Juan". El delivery no llega o llega lo que no era.' }],
      ejemplo: { t: 'Un cliente dice: "Dame un Barra Club y una batida de chinola".', bien: '"¡Bienvenido a La Barra! ¿La batida natural o en leche?… Natural. Le confirmo: un Barra Club y una batida de chinola natural. Son RD$690." Cobra, prepara y entrega.', mal: '"¿Qué quiere?", no confirmar y entregar una batida en leche que el cliente no pidió.' } },

    { id: 'limpieza', icono: '🧽', titulo: 'Tienda, baños y áreas limpias', sub: 'La higiene es parte de nosotros',
      clave: 'Todos colaboramos para mantener la tienda, los baños y las áreas siempre limpias. Sobre todo donde están los alimentos.',
      si: ['Limpiar mientras trabaja: "limpio al usar, limpio al terminar"', 'Revisar los baños: limpios, con papel y jabón', 'Mesas, barra y piso limpios para el próximo cliente', 'Botar la basura a tiempo y con la tapa cerrada'],
      no: ['Decir "eso no me toca a mí"', 'Dejar derrames en el piso', 'Acumular trastes o basura en el área de alimentos'],
      ejemplo: { t: 'Entra al baño y no hay papel y el piso está mojado.', bien: 'Repone el papel, seca el piso o avisa a su compañero de turno de inmediato.', mal: 'Salir y no decir nada. El próximo cliente se lleva esa imagen de La Barra.' } },

    { id: 'higiene', icono: '🧼', titulo: 'Manos limpias (ServSafe)', sub: 'Esto aplica para todos',
      clave: 'Lávese las manos por al menos 20 segundos, con agua tibia y jabón. Los guantes NO sustituyen el lavado.',
      si: ['Lavarse al llegar, después del baño, de tocar dinero, basura, el celular o carne cruda', 'Cambiar guantes si se rompen, se ensucian, al cambiar de tarea o cada 4 horas', 'Avisar a su líder si tiene vómitos, diarrea, piel u ojos amarillos, o dolor de garganta con fiebre'],
      no: ['Tocar comida después de cobrar sin lavarse', 'Venir a trabajar enfermo/a sin avisar'],
      ejemplo: { t: 'Acaba de cobrar en efectivo y le piden un sándwich.', bien: 'Se lava las manos (o se cambia los guantes) antes de tocar la comida.', mal: 'Preparar el sándwich con las mismas manos. El dinero es de lo más sucio que hay.' } },

    { id: 'temperaturas', icono: '🌡️', titulo: 'Temperaturas (ServSafe)', sub: 'Lo frío, frío. Lo caliente, caliente.',
      clave: 'Entre 5 °C y 57 °C es la ZONA DE PELIGRO: ahí las bacterias crecen rápido.',
      si: ['Neveras a 5 °C o menos', 'Congeladores a −18 °C o menos', 'Comida caliente a 57 °C o más', 'Pollo cocido hasta 74 °C por dentro; burgers hasta 68 °C', 'Descongelar dentro de la nevera'],
      no: ['Dejar comida fuera de la nevera "un ratito"', 'Usar algo que pasó más de 4 horas en la zona de peligro', 'Descongelar sobre la mesa'],
      ejemplo: { t: 'Abre la nevera y el termómetro marca 9 °C.', bien: 'Avisa a su líder en ese momento.', mal: 'Esperar al final del turno. Para entonces, la comida ya puede estar dañada.' } },

    { id: 'contaminacion', icono: '🔪', titulo: 'Lo crudo, separado (ServSafe)', sub: 'Cada cosa en su lugar',
      clave: 'Lo crudo nunca toca lo que ya está listo para comer.',
      si: ['Tablas y utensilios separados para lo crudo', 'En la nevera: lo listo arriba, las carnes crudas abajo y el pollo crudo en lo más bajo', 'Lo primero que entra es lo primero que sale', 'Etiquetar con fecha y revisar vencimientos'],
      no: ['Usar la misma tabla del pollo crudo para cortar tomate', 'Usar algo vencido o en mal estado'],
      ejemplo: { t: 'Un cliente le dice: "Soy alérgico al maní".', bien: 'Avisa a su líder y prepara su pedido con utensilios limpios, sin tocar ese ingrediente.', mal: 'Decir "no creo que tenga" sin preguntar. Una alergia puede mandar a alguien al hospital.' } }
  ];
  if (sandw) mods.push({ id: 'sandwichero', icono: '🥪', titulo: 'Para sandwicheros', sub: 'Su puesto es especializado',
      clave: 'Cada sándwich tiene su receta, su pan, sus medidas y su orden de armado. Siempre igual.',
      si: ['Aprender cada receta con su líder', 'Usar las medidas exactas', 'Fijarse en el pan, el queso (danés o cheddar) y si va con o sin vegetales', 'Limpiar y desinfectar la plancha y los utensilios'],
      no: ['Cambiar ingredientes o porciones por su cuenta', 'Adivinar cuando no recuerda una receta'],
      ejemplo: { t: 'Le piden un Jamón y Queso, queso cheddar, sin vegetales.', bien: 'Lee la orden dos veces, arma el sándwich como manda la receta y revisa antes de entregar.', mal: 'Hacerlo "como siempre" con queso danés y vegetales. El cliente lo devuelve y se pierde tiempo y comida.' } });
  mods.push(
    { id: 'pago', icono: '💵', titulo: food ? 'Su salario y su incentivo' : com ? 'Su salario y su comisión' : 'Su salario y sus propinas', sub: 'Cuándo y cuánto cobra',
      clave: 'Cobra dos veces al mes: los días 15 y 30.' + (quincena ? ' Cada quincena recibe aproximadamente ' + quincena + '.' : ''),
      p: [(com ? 'Salario mínimo garantizado: ' : 'Salario base mensual: ') + sal + '. A eso se le descuentan los aportes de ley (AFP y SFS).',
        com ? 'Comisión: ' + com : food ? 'Incentivo por desempeño: hasta RD$5,000 al mes, según su evaluación.' :
          (vac.propina ? 'Propina asignada: ' + dinero(vac.propina) + ' al mes, se paga el día 5.' + (vac.propinaDespues && vac.propinaDespues !== vac.propina ? ' Después de 3 meses: ' + dinero(vac.propinaDespues) + '.' : '') : 'Administración le explicará las propinas de su puesto.'),
        'Si tiene dudas de un pago, escriba a Administración con su nombre, tienda y la quincena.'] },
    { id: 'comunicacion', icono: '📱', titulo: '¿A quién le pregunto?', sub: 'Así no se pierde',
      clave: 'Lo del día a día: a su líder. Lo de RR. HH. y nómina: a Administración, 829-470-8263.',
      ejemplo: { t: 'Le cambiaron el horario y no le llegó completo el pago.', bien: 'Lo del horario se lo pregunta a su líder. Lo del pago, a Administración (829-470-8263), diciendo su nombre completo, sucursal y el motivo.', mal: 'Comentarlo con compañeros y quedarse con la duda.' } },
    { id: 'banco', icono: '🏦', titulo: 'Su cuenta de banco', sub: 'Para recibir su pago',
      clave: 'En ' + t + ' la nómina se paga por ' + banco + '.',
      p: ['Si no tiene cuenta en ' + banco + ', márquelo en el paso del banco. Le enviaremos la carta por este portal.', 'Cuando abra la cuenta, suba la constancia en ese mismo paso.', 'Nunca comparta su PIN, contraseñas ni códigos con nadie.'] },
    { id: 'avances', icono: '📝', titulo: esCarWash(V) ? 'Avances de salario' : 'Avances de propina o salario', sub: 'Solo con formulario',
      clave: 'Puede pedir un avance cuando tenga 6 meses o más en la empresa. La empresa no hace préstamos.',
      p: ['1. Pida el formulario a su líder.', '2. Llénelo y entrégueselo.', '3. Su líder lo envía a Administración y se tramita.'],
      ejemplo: { t: 'Tiene 4 meses trabajando y necesita un avance.', bien: 'Espera a cumplir 6 meses y lo pide con el formulario.', mal: 'Pedírselo de palabra a un compañero o a su líder.' } },
    { id: 'permisos', icono: '📅', titulo: 'Permisos y otros trámites', sub: 'Siempre con tiempo',
      clave: 'Todo se pide con anticipación. Si es una emergencia, avise lo antes posible.',
      p: ['Permisos: a su líder, con anticipación.', 'Licencia médica: avise a su líder y envíe el certificado a Administración.', 'Vacaciones: coordínelas con su líder y Administración. Espere la confirmación antes de hacer planes.', 'Horas extras y feriados: deben quedar registrados.', 'Constancias de trabajo: pídalas a Administración con tiempo.', 'Renuncia: carta firmada con su nombre, cédula y fecha de salida.'],
      ejemplo: { t: 'Tiene una cita médica el jueves.', bien: 'Lo pide a su líder desde el lunes.', mal: 'Avisar el mismo jueves por la mañana.' } }
  );
  return mods;
}

/* ¿El candidato es del Car Wash (lavador)? Su inducción es otra: no maneja comida ni el menú. */
function esCarWash(V) { var vac = (V && V.vacante) || {}; return /lavador/i.test(vac.posicion || '') || (V && V.tienda) === 'Car Wash Miraflores'; }

/* Inducción que le toca: tienda (La Barra / Food Shop) o Car Wash */
function modulosLaBarra(V) {
  var base = modulosTienda(V);
  if (!esCarWash(V)) return base;
  var comunes = base.filter(function (m) { return ['pago', 'comunicacion', 'banco', 'avances', 'permisos'].indexOf(m.id) >= 0; });
  return modulosCarWash(V).concat(comunes);
}

function modulosCarWash(V) {
  var vac = V.vacante || {}, t = V.tienda || 'el Car Wash';
  var entreno = textoEntrenamiento(V.cliente || 'labarra', vac.posicion) || 'Su líder le asigna su día libre semanal.';
  return [
    { id: 'bienvenida', icono: '👋', titulo: '¡Bienvenido al Car Wash!', sub: 'Lo primero que debe saber',
      clave: 'En nuestro Car Wash cuidamos el carro de cada cliente como si fuera nuestro.',
      p: ['Su puesto: ' + (vac.posicion || 'Lavador') + ' en ' + t + (V.turno ? ', turno ' + String(V.turno).replace(/\.$/, '') : '') + '.',
        (V.lider ? 'Su líder: ' + V.lider + (V.liderTelefono ? ' (' + V.liderTelefono + ')' : '') + '. Esa persona le enseña y le acompaña.' : 'Su líder le enseña y le acompaña en todo.'),
        entreno],
      ejemplo: { t: 'Su primer día de trabajo.', bien: 'Llega 10 minutos antes, con su uniforme completo, se presenta con su líder y pregunta lo que no sabe.', mal: 'Lavar "a su manera" sin preguntar. Preguntar no es malo; dañar un carro por no preguntar, sí.' } },

    { id: 'integridad', icono: '🤝', titulo: 'Integridad: lo más importante', sub: 'Sin esto, no hay relación laboral',
      clave: 'No se toma nada del carro ni de la empresa, y al cliente no se le miente. Si no puede cumplir con esto, este trabajo no es para usted.',
      si: ['Todo lo que hay dentro del carro es del cliente y se queda en su lugar', 'Decir la verdad, aunque se haya equivocado', 'Reportar a su líder cualquier daño, faltante o problema', 'La propina que el cliente le da por su buen servicio es suya'],
      no: ['Tomar dinero, objetos o cualquier cosa del carro', 'Tomar productos o equipos de la empresa', 'Esconder un rayón o un daño', 'Pedirle propina al cliente'],
      ejemplos: [
        { t: 'Está aspirando y encuentra RD$200 debajo del asiento.', bien: 'Se los entrega al cliente al devolverle el carro, o se los da a su líder para que se los entregue.', mal: 'Quedarse con el dinero. Eso es robar, aunque sea poco.' },
        { t: 'Sin querer, le hizo un rayón al carro.', bien: 'Le avisa a su líder en ese momento y se le dice la verdad al cliente.', mal: 'Esconderlo y entregar el carro como si nada. El cliente lo va a ver y perdemos su confianza.' }] },

    { id: 'presentacion', icono: '👕', titulo: 'Su uniforme', sub: 'Lo primero que ve el cliente',
      clave: 'Venga SIEMPRE con su uniforme completo: t-shirt de la empresa, gorra de la empresa, pantalón negro y sus botas.',
      si: ['T-shirt de la empresa, limpio', 'Gorra de la empresa', 'Pantalón negro', 'Botas', 'Bañado y presentable'],
      no: ['Chancletas o tenis: NUNCA', 'Venir sin el t-shirt o la gorra de la empresa', 'Uniforme sucio de días anteriores'],
      ejemplo: { t: 'Su t-shirt quedó sucio ayer.', bien: 'Lo lava la noche antes. Si no puede, le avisa a su líder antes de llegar.', mal: 'Venir con otra ropa "porque es para mojarse". El cliente ve al lavador antes de ver el carro.' } },

    { id: 'normas', icono: '⏰', titulo: 'Puntualidad y normas', sub: 'Lo que se espera cada día',
      clave: 'Llegue a tiempo y avise ANTES a su líder si pasa algo.',
      si: ['Llegar a la hora de su turno', 'Tratar con respeto a los clientes y a sus compañeros', 'Avisar a su líder si falta algún producto o si un equipo está dañado'],
      no: ['Usar el celular mientras lava o atiende al cliente', 'Cambiar turnos o días libres sin permiso', 'Irse de su puesto sin avisar'],
      ejemplo: { t: 'Va a llegar tarde por el tráfico.', bien: 'Le escribe a su líder ANTES de su hora de entrada.', mal: 'Llegar tarde y explicar después.' } },

    { id: 'recibir', icono: '🚗', titulo: 'Cómo recibimos y entregamos el carro', sub: 'Siempre en este orden',
      clave: 'Saludar → revisar el carro con el cliente → confirmar el servicio → lavar → revisar → entregar.',
      p: ['1. Salude al cliente con amabilidad.', '2. Revise el carro por fuera con el cliente: golpes, rayones o algo roto. Si ve algo, díganlo en ese momento.', '3. Confirme qué servicio quiere el cliente.', '4. Asegúrese de que el servicio quede facturado. Su comisión sale de lo facturado.', '5. Lave con cuidado.', '6. Antes de entregar, revise que todo quedó limpio y que nada falta en el carro.', '7. Entregue y despida al cliente.'],
      ejemplo: { t: 'Al recibir un carro, ve un rayón en la puerta.', bien: 'Se lo enseña al cliente antes de lavar: "Le comento que tiene este rayón aquí".', mal: 'No decir nada. Después el cliente puede pensar que lo hicimos nosotros.' } },

    { id: 'productos', icono: '🧴', titulo: 'Los productos y el equipo', sub: 'Se usan bien y se cuidan',
      clave: 'Use cada producto en la cantidad que le indica su líder. Los productos se cuentan cada semana.',
      si: ['Usar el shampoo, el desengrasante y el amorol como le enseñe su líder', 'Usar la cantidad justa: ni más ni menos', 'Proteger sus manos y sus ojos con los productos fuertes', 'Cuidar las mangueras, la aspiradora y el resto del equipo'],
      no: ['Mezclar productos por su cuenta', 'Botar o regalar producto', 'Usar un trapo o una esponja que se cayó al piso sin enjuagarla: raya la pintura'],
      ejemplo: { t: 'Se está acabando el desengrasante.', bien: 'Le avisa a su líder antes de que se acabe.', mal: 'Echarle agua para que rinda. El carro no queda bien y se pierde el producto.' } },

    { id: 'limpieza', icono: '🧽', titulo: 'Área limpia y ordenada', sub: 'Todos colaboramos',
      clave: 'Al terminar cada carro, el área queda lista para el próximo.',
      si: ['Recoger trapos, cubos y mangueras', 'Botar la basura que sale de los carros', 'Dejar el área sin charcos de jabón donde alguien pueda resbalar'],
      no: ['Decir "eso no me toca a mí"', 'Dejar los equipos tirados en el piso'],
      ejemplo: { t: 'Terminó un carro y el área quedó llena de basura de la aspiradora.', bien: 'La recoge antes de recibir el próximo carro.', mal: 'Dejarla para el final del día. El próximo cliente ve un lugar sucio.' } }
  ];
}

/* Texto completo de un tema, para el botón Escuchar */
function textoModulo(m) {
  return [m.titulo, m.clave].concat(m.p || []).concat(m.si ? ['Así sí: ' + m.si.join('. ')] : []).concat(m.no ? ['Así no: ' + m.no.join('. ')] : [])
    .concat([].concat(m.ejemplo ? [m.ejemplo] : [], m.ejemplos || []).reduce(function (a, e) { return a.concat(['Ejemplo: ' + e.t, 'Lo correcto: ' + e.bien, 'Lo incorrecto: ' + e.mal]); }, [])).filter(Boolean).map(function (x) { return String(x).replace(/[.\s]+$/, ''); }).join('. ') + '.';
}

var QUIZ_LB = [
  { id: 'banos', q: 'Ve el baño de la tienda sucio. ¿Qué hace?', o: ['Nada, no es mi trabajo', 'Lo limpio o aviso de inmediato', 'Espero al cierre'], c: 1, e: 'Todos colaboramos con la limpieza de la tienda, los baños y las áreas. La higiene es parte de nosotros.' },
  { id: 'propina', q: 'Un cliente le da una propina en la mano. ¿Qué hace?', o: ['Me la quedo, me la dio a mí', 'La pongo con las propinas del equipo', 'La reparto con quien yo quiera'], c: 1, e: 'La propina es colectiva: va completa con las propinas de todo el equipo.' },
  { id: 'verdad', q: 'Se le olvidó el pedido de un cliente. ¿Qué hace?', o: ['Le digo la verdad, lo preparo ya y aviso a mi líder si necesito apoyo', 'Le digo que se dañó la máquina', 'Hago como si nada'], c: 0, e: 'Al cliente no se le miente. Se habla con la verdad y se pide apoyo al líder.' },
  { id: 'chancletas', q: '¿Puede venir a trabajar en chancletas?', o: ['Sí, si están limpias', 'Solo los fines de semana', 'No, nunca'], c: 2, e: 'No se permiten chancletas. Siempre zapatos cerrados, uniforme limpio y buena presentación.' },
  { id: 'saludo', q: '¿Cuál es el saludo de La Barra?', o: ['"Hola, ¿qué quiere?"', '"¡Bienvenido a La Barra!"', '"Siguiente"'], c: 1, e: 'El saludo es ley: a cada cliente se le dice "¡Bienvenido a La Barra!".' },
  { id: 'orden', q: '¿Cuál es el orden correcto para atender un pedido?', o: ['Cobrar, tomar la orden y entregar', 'Tomar la orden, entregar y cobrar', 'Tomar la orden, confirmarla, cobrar y entregar'], c: 2, e: 'Primero se toma la orden, se confirma, se cobra y luego se entrega.' },
  { id: 'anotar', q: 'Si no puede recordar todo el pedido, ¿qué debe hacer?', o: ['Anotarlo', 'Adivinar lo que falta', 'Preparar lo que recuerde'], c: 0, e: 'Si no puede retener el pedido, anótelo. Es mejor anotar que equivocarse.' },
  { id: 'temp', q: '¿Qué hace si una nevera no está a la temperatura correcta?', o: ['Nada, no es su trabajo', 'Avisar a su supervisor', 'Seguir usando los alimentos'], c: 1, e: 'Las temperaturas son responsabilidad de todos. Avise de inmediato a su supervisor.' },
  { id: 'frio', q: '¿A qué temperatura deben estar las neveras?', o: ['A 5 °C o menos', 'A 15 °C', 'A temperatura ambiente'], c: 0, e: 'Lo frío se mantiene a 5 °C o menos. Entre 5 °C y 57 °C es la zona de peligro.' },
  { id: 'manos', q: '¿Cuánto tiempo debe durar el lavado de manos?', o: ['5 segundos', 'Al menos 20 segundos', 'No hace falta si usa guantes'], c: 1, e: 'Lávese las manos por al menos 20 segundos. Los guantes no sustituyen el lavado.' },
  { id: 'club', q: '¿En qué pan se prepara el Barra Club?', o: ['Pan brioche', 'Tres lonjas de pan cuadrado', 'Pan de agua'], c: 1, e: 'El Barra Club se prepara en tres lonjas de pan cuadrado.' },
  { id: 'cubana', q: '¿Cuál de estos ingredientes lleva La Barra Cubana?', o: ['Pepinillos', 'Piña', 'Salsa BBQ'], c: 0, e: 'La Barra Cubana lleva pierna, queso danés, jamón, pepinillos, mayonesa y mostaza.' },
  { id: 'alitas', q: '¿Cuál de estas salsas puede elegir para las alitas?', o: ['Salsa de chocolate', 'Salsa de fresa', 'Honey Mustard'], c: 2, e: 'Las salsas de las alitas son Honey Mustard, Buffalo y BBQ.' }
];
var MENU_LB = ['labarra/menu-1.jpg', 'labarra/menu-2.jpg'];

/* Cuestionario corto: 7 preguntas por candidato. Siempre las de integridad y presentación; las demás al azar
   (fijas para cada candidato, según su enlace, para que no cambien al recargar). */
var QUIZ_FIJAS = ['propina', 'verdad', 'chancletas'], QUIZ_TOTAL = 7;
function quizDe(semilla) {
  var h = 2166136261; String(semilla || '').split('').forEach(function (ch) { h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; });
  function azar() { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; }
  var resto = QUIZ_LB.filter(function (q) { return QUIZ_FIJAS.indexOf(q.id) < 0; });
  for (var i = resto.length - 1; i > 0; i--) { var j = Math.floor(azar() * (i + 1)), t = resto[i]; resto[i] = resto[j]; resto[j] = t; }
  var ids = QUIZ_FIJAS.concat(resto.slice(0, QUIZ_TOTAL - QUIZ_FIJAS.length).map(function (q) { return q.id; }));
  return QUIZ_LB.filter(function (q) { return ids.indexOf(q.id) >= 0; });
}

/* Compromiso de integridad (se firma al final de la inducción) */
var COMPROMISO_LB = [
  'No tomaré dinero, comida ni productos de la empresa.',
  'La propina es colectiva: no me quedaré con ninguna propina.',
  'No le mentiré al cliente. Si me equivoco, diré la verdad y pediré apoyo a mi líder.',
  'Vendré siempre bien presentado/a, con el uniforme limpio y sin chancletas.',
  'Cuidaré la higiene de los alimentos, de la tienda y de los baños.'
];

/* Car Wash: preguntas y compromiso propios (no hay menú ni manejo de comida) */
var QUIZ_CW = [
  { id: 'cw_propina', q: 'El cliente le da una propina por su buen servicio. ¿De quién es?', o: ['Es suya: le da las gracias', 'Se la tiene que dar a su líder', 'Va para la caja'], c: 0, e: 'La propina que el cliente le da por su buen servicio o en agradecimiento es suya.' },
  { id: 'cw_objeto', q: 'Encuentra dinero dentro del carro de un cliente. ¿Qué hace?', o: ['Me lo quedo, nadie lo va a notar', 'Se lo entrego al cliente o a mi líder', 'Lo dejo en el piso'], c: 1, e: 'Todo lo que hay en el carro es del cliente. Se le devuelve siempre.' },
  { id: 'cw_rayon', q: 'Sin querer le hizo un rayón a un carro. ¿Qué hace?', o: ['Lo escondo', 'Le aviso a mi líder y se le dice la verdad al cliente', 'Le echo cera para que no se vea'], c: 1, e: 'Al cliente no se le miente. Avise a su líder en ese momento.' },
  { id: 'cw_uniforme', q: '¿Cuál es su uniforme?', o: ['Cualquier ropa, porque me voy a mojar', 'T-shirt y gorra de la empresa, pantalón negro y botas', 'T-shirt de la empresa y chancletas'], c: 1, e: 'Uniforme completo: t-shirt y gorra de la empresa, pantalón negro y botas.' },
  { id: 'cw_comision', q: '¿Cómo se calcula lo que gana?', o: ['El 25% de cada factura de lavado, antes del ITBIS. Si no llega al mínimo, la empresa le completa', 'Un monto fijo, lave o no lave', 'Solo con propinas'], c: 0, e: 'Gana el 25% de cada factura antes del ITBIS. Si no llega al salario mínimo, la empresa le completa hasta el mínimo; si lo pasa, cobra todo lo que generó.' },
  { id: 'cw_factura', q: '¿Por qué cada lavado tiene que quedar facturado?', o: ['No importa', 'Porque su comisión se calcula con lo facturado', 'Solo para el cliente'], c: 1, e: 'Su comisión sale de las facturas. Un lavado sin factura no cuenta para su comisión.' },
  { id: 'cw_revisar', q: '¿Qué hace antes de lavar un carro?', o: ['Empiezo a lavar rápido', 'Lo reviso con el cliente para ver golpes o rayones', 'Le pido la llave y me voy'], c: 1, e: 'Se revisa el carro con el cliente antes de lavar. Así todos saben cómo llegó.' }
];
var COMPROMISO_CW = [
  'No tomaré dinero, objetos ni nada de los carros de los clientes, ni productos de la empresa.',
  'No le mentiré al cliente. Si me equivoco o daño algo, diré la verdad y avisaré a mi líder.',
  'Revisaré cada carro antes de lavarlo y antes de entregarlo.',
  'Vendré siempre con mi uniforme completo: t-shirt y gorra de la empresa, pantalón negro y botas.',
  'Usaré los productos y el equipo como me indique mi líder y los cuidaré.'
];
function compromisoDe(V) { return esCarWash(V) ? COMPROMISO_CW : COMPROMISO_LB; }
