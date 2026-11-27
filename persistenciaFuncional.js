const fs = require("fs/promises");
const path = require("path");
const { crearTareaInmutable } = require("./tareasPuras");

const RUTA_ARCHIVO = path.join(__dirname, "tasks.json");

const ESTADO_JSON_A_APP = Object.freeze({
    "PENDING": "Pendiente",
    "IN-PROGRESS": "En Curso",
    "FINISHED": "Terminada",
    "CANCELED": "Cancelada"
});

const ESTADO_APP_A_JSON = Object.freeze({
    "Pendiente": "PENDING",
    "En Curso": "IN-PROGRESS",
    "Terminada": "FINISHED",
    "Cancelada": "CANCELED"
});

const DIFICULTAD_JSON_A_APP = Object.freeze({
    1: "Facil",
    2: "Medio",
    3: "Dificil"
});

const DIFICULTAD_APP_A_JSON = Object.freeze({
    "Facil": 1,
    "Medio": 2,
    "Dificil": 3
});

const mapearItemJSONaDatos = (item) => {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
        return { error: "Elemento no es un objeto valido." };
    }
    const estadoMapped = ESTADO_JSON_A_APP[item.estado];
    const difMapped = DIFICULTAD_JSON_A_APP[item.dificultad];

    if (!estadoMapped || !difMapped) {
        return { error: "Estado o dificultad fuera de rango en JSON." };
    }

    return {
        error: null,
        datos: {
            titulo: item.titulo,
            descripcion: item.descripcion,
            estado: estadoMapped,
            dificultad: difMapped,
            creacion: item.creacion,
            ultimaEdicion: item.ultimaEdicion,
            vencimiento: item.vencimiento
        }
    };
};

const serializarTareaParaJSON = (tarea) => Object.freeze({
    titulo: tarea.titulo,
    descripcion: tarea.descripcion,
    estado: ESTADO_APP_A_JSON[tarea.estado] || "PENDING",
    creacion: tarea.creacion,
    ultimaEdicion: tarea.ultimaEdicion,
    vencimiento: tarea.vencimiento,
    dificultad: DIFICULTAD_APP_A_JSON[tarea.dificultad] || 1
});

const cargarTareasJSON = async (fechaRespaldoISO, rutaArchivo = RUTA_ARCHIVO) => {
    try {
        const raw = await fs.readFile(rutaArchivo, "utf-8");
        const parsed = JSON.parse(raw);

        if (!Array.isArray(parsed)) {
            throw new Error("El archivo JSON debe contener un arreglo de tareas.");
        }

        const tareasValidas = parsed.reduce((acc, item, idx) => {
            const adaptado = mapearItemJSONaDatos(item);
            if (adaptado.error) {
                throw new Error("Tarea en indice " + idx + ": " + adaptado.error);
            }
            const resultado = crearTareaInmutable(adaptado.datos, fechaRespaldoISO);
            if (!resultado.ok) {
                throw new Error("Tarea en indice " + idx + ": " + resultado.error);
            }
            return Object.freeze([...acc, resultado.tarea]);
        }, Object.freeze([]));

        return Object.freeze({ ok: true, tareas: tareasValidas, error: null });
    } catch (err) {
        const mensaje = err.code === "ENOENT"
            ? "No se encontro tasks.json; se inicia con lista vacia."
            : "Error al leer/validar tasks.json: " + err.message;
        return Object.freeze({ ok: false, tareas: Object.freeze([]), error: mensaje });
    }
};

const guardarTareasJSON = async (listaTareas, rutaArchivo = RUTA_ARCHIVO) => {
    try {
        const datosJSON = listaTareas.map(serializarTareaParaJSON);
        const contenido = JSON.stringify(datosJSON, null, 2) + "\n";
        await fs.writeFile(rutaArchivo, contenido, "utf-8");
        return Object.freeze({ ok: true, cantidad: datosJSON.length, error: null });
    } catch (err) {
        return Object.freeze({ ok: false, cantidad: 0, error: err.message });
    }
};

module.exports = Object.freeze({
    RUTA_ARCHIVO,
    mapearItemJSONaDatos,
    serializarTareaParaJSON,
    cargarTareasJSON,
    guardarTareasJSON
});