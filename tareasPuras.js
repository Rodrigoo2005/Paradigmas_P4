const ESTADOS_VALIDOS = Object.freeze([
    "Pendiente",
    "En Curso",
    "Terminada",
    "Cancelada"
]);

const DIFICULTADES_VALIDAS = Object.freeze([
    "Facil",
    "Medio",
    "Dificil"
]);

const PESO_DIFICULTAD = Object.freeze({
    "Facil": 1,
    "Medio": 2,
    "Dificil": 3
});

const PESO_ESTADO = Object.freeze({
    "Pendiente": 1,
    "En Curso": 2,
    "Terminada": 3,
    "Cancelada": 4
});

// ------------------------------
// COMPOSICION Y HOF DE UTILIDAD
// ------------------------------

// Composicion de funciones de derecha a izquierda: compose(f, g)(x) === f(g(x))
const componer = (...fns) => (valorInicial) =>
    fns.reduceRight((acc, fn) => fn(acc), valorInicial);

// Pipe de izquierda a derecha: pipe(f, g)(x) === g(f(x))
const encadenar = (...fns) => (valorInicial) =>
    fns.reduce((acc, fn) => fn(acc), valorInicial);

// Funcion currificada para filtrar por un predicado dado
const filtrarCon = (predicado) => (lista) =>
    Array.isArray(lista) ? lista.filter(predicado) : [];

// Funcion currificada para mapear una transformacion sobre una lista
const transformarLista = (fnTransformacion) => (lista) =>
    Array.isArray(lista) ? lista.map(fnTransformacion) : [];

// ------------------------------
// VALIDACIONES PURAS
// ------------------------------

const esTextoNoVacio = (valor) =>
    typeof valor === "string" && valor.trim().length > 0;

const validarTitulo = (titulo) => {
    if (!esTextoNoVacio(titulo)) {
        return Object.freeze({ ok: false, error: "El titulo es obligatorio." });
    }
    const limpio = titulo.trim();
    if (limpio.length > 100) {
        return Object.freeze({ ok: false, error: "El titulo no puede superar los 100 caracteres." });
    }
    return Object.freeze({ ok: true, valor: limpio });
};

const normalizarDescripcion = (descripcion) => {
    if (descripcion === null || descripcion === undefined) {
        return Object.freeze({ ok: true, valor: null });
    }
    if (typeof descripcion !== "string") {
        return Object.freeze({ ok: false, error: "La descripcion debe ser texto o null." });
    }
    const limpia = descripcion.trim();
    if (limpia.length > 500) {
        return Object.freeze({ ok: false, error: "La descripcion no puede superar los 500 caracteres." });
    }
    return Object.freeze({ ok: true, valor: limpia === "" ? null : limpia });
};

const normalizarEstado = (estado) => {
    if (estado === undefined || estado === null || estado === "") {
        return Object.freeze({ ok: true, valor: "Pendiente" });
    }
    if (typeof estado !== "string" || !ESTADOS_VALIDOS.includes(estado)) {
        return Object.freeze({ ok: false, error: "Estado invalido." });
    }
    return Object.freeze({ ok: true, valor: estado });
};

const normalizarDificultad = (dificultad) => {
    if (dificultad === undefined || dificultad === null || dificultad === "") {
        return Object.freeze({ ok: true, valor: "Facil" });
    }
    if (typeof dificultad !== "string" || !DIFICULTADES_VALIDAS.includes(dificultad)) {
        return Object.freeze({ ok: false, error: "Dificultad invalida." });
    }
    return Object.freeze({ ok: true, valor: dificultad });
};

const normalizarFechaOpcional = (fecha) => {
    if (fecha === undefined || fecha === null || fecha === "") {
        return Object.freeze({ ok: true, valor: null });
    }
    const strFecha = fecha instanceof Date ? fecha.toISOString() : String(fecha).trim();
    if (Number.isNaN(Date.parse(strFecha))) {
        return Object.freeze({ ok: false, error: "Fecha invalida." });
    }
    return Object.freeze({ ok: true, valor: strFecha });
};

// ------------------------------
// MODELO INMUTABLE Y OPERACIONES PURAS
// ------------------------------

// Crea un objeto Tarea inmutable recibiendo la fecha actual como argumento (aislamiento)
const crearTareaInmutable = (datos, fechaActualISO) => {
    const resTitulo = validarTitulo(datos.titulo);
    if (!resTitulo.ok) {
        return Object.freeze({ ok: false, error: resTitulo.error });
    }

    const resDescripcion = normalizarDescripcion(datos.descripcion);
    if (!resDescripcion.ok) {
        return Object.freeze({ ok: false, error: resDescripcion.error });
    }

    const resEstado = normalizarEstado(datos.estado);
    if (!resEstado.ok) {
        return Object.freeze({ ok: false, error: resEstado.error });
    }

    const resDificultad = normalizarDificultad(datos.dificultad);
    if (!resDificultad.ok) {
        return Object.freeze({ ok: false, error: resDificultad.error });
    }

    const resVencimiento = normalizarFechaOpcional(datos.vencimiento);
    if (!resVencimiento.ok) {
        return Object.freeze({ ok: false, error: resVencimiento.error });
    }

    const creacion = datos.creacion
        ? normalizarFechaOpcional(datos.creacion).valor || fechaActualISO
        : fechaActualISO;

    const ultimaEdicion = datos.ultimaEdicion !== undefined
        ? normalizarFechaOpcional(datos.ultimaEdicion).valor
        : creacion;

    const tarea = Object.freeze({
        titulo: resTitulo.valor,
        descripcion: resDescripcion.valor,
        estado: resEstado.valor,
        creacion,
        ultimaEdicion,
        vencimiento: resVencimiento.valor,
        dificultad: resDificultad.valor
    });

    return Object.freeze({ ok: true, tarea });
};

// Retorna una nueva lista con la tarea agregada sin mutar la lista original
const agregarTareaALista = (listaTareas, nuevaTarea) =>
    Object.freeze([...listaTareas, Object.freeze({ ...nuevaTarea })]);

// Actualiza una tarea en la posicion indicada retornando una nueva tarea y una nueva lista
const actualizarTareaEnLista = (listaTareas, indice, cambios, fechaActualISO) => {
    if (indice < 0 || indice >= listaTareas.length) {
        return Object.freeze({ ok: false, error: "Indice de tarea fuera de rango.", lista: listaTareas });
    }

    const tareaActual = listaTareas[indice];
    const candidato = {
        titulo: cambios.titulo !== undefined ? cambios.titulo : tareaActual.titulo,
        descripcion: cambios.descripcion !== undefined ? cambios.descripcion : tareaActual.descripcion,
        estado: cambios.estado !== undefined ? cambios.estado : tareaActual.estado,
        dificultad: cambios.dificultad !== undefined ? cambios.dificultad : tareaActual.dificultad,
        vencimiento: cambios.vencimiento !== undefined ? cambios.vencimiento : tareaActual.vencimiento,
        creacion: tareaActual.creacion,
        ultimaEdicion: fechaActualISO
    };

    const validada = crearTareaInmutable(candidato, fechaActualISO);
    if (!validada.ok) {
        return Object.freeze({ ok: false, error: validada.error, lista: listaTareas });
    }

    const nuevaLista = listaTareas.map((tarea, idx) =>
        idx === indice ? validada.tarea : Object.freeze({ ...tarea })
    );

    return Object.freeze({
        ok: true,
        tareaActualizada: validada.tarea,
        lista: Object.freeze(nuevaLista)
    });
};

// ------------------------------
// FILTROS Y ORDENAMIENTOS PUROS
// ------------------------------

const porEstado = (estadoBuscado) => (tarea) =>
    estadoBuscado === "Todas" || tarea.estado === estadoBuscado;

const porPalabraEnTitulo = (clave) => (tarea) => {
    const filtro = String(clave || "").trim().toLowerCase();
    return tarea.titulo.toLowerCase().includes(filtro);
};

const filtrarTareas = (listaTareas, predicado) =>
    Object.freeze(filtrarCon(predicado)(listaTareas));

// Comparadores puros (devuelven funcion comparadora para sort sobre copia)
const comparadores = Object.freeze({
    tituloAsc: (a, b) => a.titulo.localeCompare(b.titulo),
    tituloDesc: (a, b) => b.titulo.localeCompare(a.titulo),
    dificultadAsc: (a, b) => (PESO_DIFICULTAD[a.dificultad] || 0) - (PESO_DIFICULTAD[b.dificultad] || 0),
    dificultadDesc: (a, b) => (PESO_DIFICULTAD[b.dificultad] || 0) - (PESO_DIFICULTAD[a.dificultad] || 0),
    estadoAsc: (a, b) => (PESO_ESTADO[a.estado] || 0) - (PESO_ESTADO[b.estado] || 0),
    creacionAsc: (a, b) => Date.parse(a.creacion) - Date.parse(b.creacion),
    creacionDesc: (a, b) => Date.parse(b.creacion) - Date.parse(a.creacion)
});

// Ordena sobre una copia del arreglo sin mutar el original
const ordenarTareas = (listaTareas, comparador) =>
    Object.freeze([...listaTareas].sort(comparador));

// Ejemplo de composicion: filtrar por estado y luego ordenar por criterio
const filtrarYOrdenarTareas = (listaTareas, estado, comparador) =>
    encadenar(
        filtrarCon(porEstado(estado)),
        (filtradas) => ordenarTareas(filtradas, comparador)
    )(listaTareas);

// ------------------------------
// RECURSIVIDAD PURA SOBRE COLECCIONES
// ------------------------------

// Cuenta tareas que cumplen un predicado de forma recursiva (sin for ni while)
const contarRecursivo = (listaTareas, predicado, indice = 0, acumulado = 0) => {
    if (indice >= listaTareas.length) {
        return acumulado;
    }
    const suma = predicado(listaTareas[indice]) ? 1 : 0;
    return contarRecursivo(listaTareas, predicado, indice + 1, acumulado + suma);
};

// Resumen estadistico puro usando reduce y recursividad
const construirResumenEstadistico = (listaTareas) => {
    const porEstadoConteo = listaTareas.reduce((acc, tarea) => {
        const actual = acc[tarea.estado] || 0;
        return Object.freeze({ ...acc, [tarea.estado]: actual + 1 });
    }, Object.freeze({}));

    return Object.freeze({
        total: listaTareas.length,
        porEstado: porEstadoConteo,
        conVencimiento: contarRecursivo(listaTareas, (t) => t.vencimiento !== null)
    });
};

module.exports = Object.freeze({
    ESTADOS_VALIDOS,
    DIFICULTADES_VALIDAS,
    componer,
    encadenar,
    filtrarCon,
    transformarLista,
    validarTitulo,
    normalizarDescripcion,
    normalizarEstado,
    normalizarDificultad,
    normalizarFechaOpcional,
    crearTareaInmutable,
    agregarTareaALista,
    actualizarTareaEnLista,
    porEstado,
    porPalabraEnTitulo,
    filtrarTareas,
    comparadores,
    ordenarTareas,
    filtrarYOrdenarTareas,
    contarRecursivo,
    construirResumenEstadistico
});