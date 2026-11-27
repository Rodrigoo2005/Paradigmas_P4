const prompt = require("prompt-sync")();
const {
    crearTareaInmutable,
    agregarTareaALista,
    actualizarTareaEnLista,
    porPalabraEnTitulo,
    filtrarTareas,
    comparadores,
    filtrarYOrdenarTareas
} = require("./tareasPuras");
const { cargarTareasJSON, guardarTareasJSON } = require("./persistenciaFuncional");

const dibujarDificultad = (dificultad) => {
    switch (dificultad) {
        case "Facil":
            return "🟩⬜⬜";
        case "Medio":
            return "🟨🟨⬜";
        case "Dificil":
            return "🟥🟥🟥";
        default:
            return "⬜⬜⬜";
    }
};

const imprimirTarea = (tarea, indice = null) => {
    const prefijo = indice !== null ? "[" + (indice + 1) + "] " : "";
    console.log(prefijo + "📒 " + tarea.titulo);
    console.log("   Descripcion: " + (tarea.descripcion !== null ? tarea.descripcion : "---"));
    console.log("   Estado: " + tarea.estado);
    console.log("   Dificultad: " + tarea.dificultad + " " + dibujarDificultad(tarea.dificultad));
    console.log("   Vencimiento: " + (tarea.vencimiento !== null ? tarea.vencimiento : "Sin vencimiento"));
    console.log("   Creacion: " + tarea.creacion);
    console.log("   Ultima edicion: " + (tarea.ultimaEdicion !== null ? tarea.ultimaEdicion : "Sin ediciones"));
};

const imprimirListado = (lista) => {
    if (lista.length === 0) {
        console.log("No hay tareas para mostrar ❓");
        return;
    }
    lista.forEach((tarea, idx) => {
        console.log("   [" + (idx + 1) + "] " + tarea.titulo + " (" + tarea.estado + ")");
    });
};

const seleccionarComparador = () => {
    console.log("Ordenar por:");
    console.log("  1. Titulo (A-Z)");
    console.log("  2. Titulo (Z-A)");
    console.log("  3. Dificultad (Menor a Mayor)");
    console.log("  4. Dificultad (Mayor a Menor)");
    console.log("  5. Creacion (Mas antigua)");
    console.log("  6. Creacion (Mas reciente)");
    const op = prompt(">").trim();
    console.clear();

    switch (op) {
        case "1":
            return comparadores.tituloAsc;
        case "2":
            return comparadores.tituloDesc;
        case "3":
            return comparadores.dificultadAsc;
        case "4":
            return comparadores.dificultadDesc;
        case "5":
            return comparadores.creacionAsc;
        case "6":
            return comparadores.creacionDesc;
        default:
            return comparadores.tituloAsc;
    }
};

const editarTareaPorIndice = (listaActual, indice) => {
    if (indice < 0 || indice >= listaActual.length) {
        return listaActual;
    }

    const tareaSeleccionada = listaActual[indice];
    imprimirTarea(tareaSeleccionada, indice);

    console.log("\n¿Que campo deseas modificar?");
    console.log("  1. Titulo");
    console.log("  2. Descripcion");
    console.log("  3. Estado");
    console.log("  4. Dificultad");
    console.log("  5. Vencimiento");
    console.log("  0. Cancelar");
    const campo = prompt(">").trim();
    const ahoraISO = new Date().toISOString();
    let cambios = null;

    switch (campo) {
        case "1": {
            const nuevoTitulo = prompt("Nuevo titulo: ");
            cambios = { titulo: nuevoTitulo };
            break;
        }
        case "2": {
            const nuevaDesc = prompt("Nueva descripcion (Enter para null): ");
            cambios = { descripcion: nuevaDesc.trim() === "" ? null : nuevaDesc };
            break;
        }
        case "3": {
            console.log("Estado:");
            console.log("  1. Pendiente");
            console.log("  2. En Curso");
            console.log("  3. Terminada");
            console.log("  4. Cancelada");
            const mapa = { "1": "Pendiente", "2": "En Curso", "3": "Terminada", "4": "Cancelada" };
            const elegido = mapa[prompt(">").trim()];
            if (elegido) cambios = { estado: elegido };
            break;
        }
        case "4": {
            console.log("Dificultad:");
            console.log("  1. Facil");
            console.log("  2. Medio");
            console.log("  3. Dificil");
            const mapa = { "1": "Facil", "2": "Medio", "3": "Dificil" };
            const elegido = mapa[prompt(">").trim()];
            if (elegido) cambios = { dificultad: elegido };
            break;
        }
        case "5": {
            const nuevoVenc = prompt("Nuevo vencimiento (Enter para null): ");
            cambios = { vencimiento: nuevoVenc.trim() === "" ? null : nuevoVenc };
            break;
        }
        default:
            console.clear();
            return listaActual;
    }

    console.clear();
    if (!cambios) {
        console.log("Sin cambios aplicados.");
        return listaActual;
    }

    const resEdicion = actualizarTareaEnLista(listaActual, indice, cambios, ahoraISO);
    if (!resEdicion.ok) {
        console.log("Error al actualizar: " + resEdicion.error + " ❌");
        return listaActual;
    }

    console.log("Tarea actualizada generando nueva version inmutable ✅");
    imprimirTarea(resEdicion.tareaActualizada, indice);
    prompt("\nPresiona Enter para continuar...");
    console.clear();
    return resEdicion.lista;
};

const verDetalleYOpcionEditar = (listaActual, sublista) => {
    if (sublista.length === 0) {
        prompt("\nPresiona Enter para continuar...");
        console.clear();
        return listaActual;
    }

    const detalleNum = Number(prompt("\nIngrese el numero de tarea para ver detalles (0 para volver): "));
    console.clear();

    if (!Number.isInteger(detalleNum) || detalleNum <= 0 || detalleNum > sublista.length) {
        return listaActual;
    }

    const tareaElegida = sublista[detalleNum - 1];
    imprimirTarea(tareaElegida, detalleNum - 1);

    console.log("\nOpciones:");
    console.log("  E. Editar esta tarea");
    console.log("  0. Volver");
    const accion = prompt(">").trim().toLowerCase();
    console.clear();

    if (accion === "e") {
        const indiceOriginal = listaActual.indexOf(tareaElegida);
        return editarTareaPorIndice(listaActual, indiceOriginal);
    }

    return listaActual;
};

const flujoAgregar = (listaActual) => {
    console.clear();
    console.log("AGREGAR TAREA 📚");

    const titulo = prompt("Titulo (obligatorio, max 100): ");
    const descripcionRaw = prompt("Descripcion (opcional, max 500, Enter para null): ");

    console.log("Estado inicial (Enter = Pendiente):");
    console.log("  1. Pendiente");
    console.log("  2. En Curso");
    console.log("  3. Terminada");
    console.log("  4. Cancelada");
    const opEstado = prompt(">").trim();

    console.log("Dificultad (Enter = Facil):");
    console.log("  1. Facil");
    console.log("  2. Medio");
    console.log("  3. Dificil");
    const opDif = prompt(">").trim();

    const vencimientoRaw = prompt("Vencimiento ISO o fecha (Enter para null): ");
    console.clear();

    const estadosPorOpcion = {
        "1": "Pendiente",
        "2": "En Curso",
        "3": "Terminada",
        "4": "Cancelada"
    };
    const dificultadesPorOpcion = {
        "1": "Facil",
        "2": "Medio",
        "3": "Dificil"
    };

    const ahoraISO = new Date().toISOString();
    const resultado = crearTareaInmutable({
        titulo,
        descripcion: descripcionRaw.trim() === "" ? null : descripcionRaw,
        estado: estadosPorOpcion[opEstado] || "Pendiente",
        dificultad: dificultadesPorOpcion[opDif] || "Facil",
        vencimiento: vencimientoRaw.trim() === "" ? null : vencimientoRaw
    }, ahoraISO);

    if (!resultado.ok) {
        console.log("No se pudo crear la tarea: " + resultado.error + " ❌");
        return listaActual;
    }

    const nuevaLista = agregarTareaALista(listaActual, resultado.tarea);
    console.log("Tarea agregada en nueva lista inmutable ✅");
    return nuevaLista;
};

const flujoEditar = (listaActual) => {
    console.clear();
    if (listaActual.length === 0) {
        console.log("No hay tareas para editar ❓");
        return listaActual;
    }

    imprimirListado(listaActual);
    const num = Number(prompt("\nNumero de tarea a editar (0 para cancelar): "));
    console.clear();

    if (!Number.isInteger(num) || num <= 0 || num > listaActual.length) {
        return listaActual;
    }

    return editarTareaPorIndice(listaActual, num - 1);
};

const flujoVerYOrdenar = (listaActual) => {
    console.clear();
    console.log("Filtrar por estado:");
    console.log("  1. Todas");
    console.log("  2. Pendiente");
    console.log("  3. En Curso");
    console.log("  4. Terminada");
    console.log("  5. Cancelada");
    const op = prompt(">").trim();
    console.clear();

    const estadosMenu = {
        "1": "Todas",
        "2": "Pendiente",
        "3": "En Curso",
        "4": "Terminada",
        "5": "Cancelada"
    };
    const estadoElegido = estadosMenu[op] || "Todas";
    const comparadorElegido = seleccionarComparador();
    const resultado = filtrarYOrdenarTareas(listaActual, estadoElegido, comparadorElegido);

    console.log("TAREAS (" + estadoElegido + ") - Total: " + resultado.length);
    imprimirListado(resultado);

    return verDetalleYOpcionEditar(listaActual, resultado);
};

const flujoBuscar = (listaActual) => {
    console.clear();
    const clave = prompt("Buscar palabra clave en titulo: ");
    console.clear();
    const encontrados = filtrarTareas(listaActual, porPalabraEnTitulo(clave));
    console.log("Resultados encontrados: " + encontrados.length);
    imprimirListado(encontrados);

    return verDetalleYOpcionEditar(listaActual, encontrados);
};

const ejecutarCicloMenu = async (listaTareas, fechaArranqueISO) => {
    console.log("Menu de Tareas:");
    console.log("  1. Ver");
    console.log("  2. Buscar");
    console.log("  3. Agregar");
    console.log("  4. Editar");
    console.log("  0. Salir y guardar");
    const opcion = prompt(">").trim();

    if (opcion === "0") {
        const guardado = await guardarTareasJSON(listaTareas);
        console.clear();
        if (guardado.ok) {
            console.log("Guardado en tasks.json (" + guardado.cantidad + " tareas). ¡Hasta luego! 💾");
        } else {
            console.log("Error al guardar: " + guardado.error + " ❌");
        }
        return;
    }

    let siguienteLista = listaTareas;

    if (opcion === "1") {
        siguienteLista = flujoVerYOrdenar(listaTareas);
        if (siguienteLista !== listaTareas) {
            await guardarTareasJSON(siguienteLista);
        }
    } else if (opcion === "2") {
        siguienteLista = flujoBuscar(listaTareas);
        if (siguienteLista !== listaTareas) {
            await guardarTareasJSON(siguienteLista);
        }
    } else if (opcion === "3") {
        siguienteLista = flujoAgregar(listaTareas);
        await guardarTareasJSON(siguienteLista);
    } else if (opcion === "4") {
        siguienteLista = flujoEditar(listaTareas);
        await guardarTareasJSON(siguienteLista);
    } else {
        console.clear();
        console.log("Opcion invalida ❌");
    }

    await ejecutarCicloMenu(siguienteLista, fechaArranqueISO);
};

const iniciarApp = async () => {
    const fechaArranqueISO = new Date().toISOString();
    const carga = await cargarTareasJSON(fechaArranqueISO);

    console.clear();
    if (!carga.ok) {
        console.log("Aviso de carga: " + carga.error);
    } else {
        console.log("Cargadas " + carga.tareas.length + " tareas inmutables desde tasks.json ✅");
    }

    await ejecutarCicloMenu(carga.tareas, fechaArranqueISO);
};

iniciarApp();