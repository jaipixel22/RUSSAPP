// Núcleo de sincronización de RUSSAPP.
// Se comparte entre la app (Expo/Metro) y el servidor (Node) para que ambos
// fusionen los datos exactamente igual: gana el cambio más reciente por registro,
// las eliminaciones quedan como "tombstones" (deleted: true) y los empates se
// resuelven de forma determinista para que los dos teléfonos converjan siempre.
// CommonJS puro, sin dependencias, para poder probarlo con `node --test`.

const COLECCIONES = ["atletas", "pagos"];

const CATEGORIAS_POR_DEFECTO = ["U-9", "U-11", "U-13", "U-15", "U-17", "U-19"];
// Lista anterior: se migra sola para que los equipos que ya la tenían vean las U-.
const CATEGORIAS_ANTERIORES = ["Sub-12", "Sub-15", "Sub-17", "Sub-20", "Mayor"];
const SEDES_POR_DEFECTO = ["Juan Pablo II", "Palmar Nuevo"];

const AJUSTES_POR_DEFECTO = {
  diasAviso: 3,
  montoSugerido: 50000,
  notificaciones: true,
  moneda: "COP",
  categorias: CATEGORIAS_POR_DEFECTO,
  sedes: SEDES_POR_DEFECTO,
};

function esObjeto(valor) {
  return !!valor && typeof valor === "object" && !Array.isArray(valor);
}

/** Serialización canónica (claves ordenadas) para comparar registros. */
function ordenEstable(valor) {
  if (Array.isArray(valor)) return `[${valor.map(ordenEstable).join(",")}]`;
  if (esObjeto(valor)) {
    return `{${Object.keys(valor)
      .sort()
      .map((clave) => `${JSON.stringify(clave)}:${ordenEstable(valor[clave])}`)
      .join(",")}}`;
  }
  return JSON.stringify(valor === undefined ? null : valor);
}

function timestampRegistro(registro) {
  const propio = Number(registro && registro.updatedAt);
  if (Number.isFinite(propio) && propio > 0) return propio;
  const creado = Date.parse((registro && registro.createdAt) || "");
  return Number.isFinite(creado) && creado > 0 ? creado : 0;
}

/** Orden total: updatedAt y, si empatan, contenido canónico. */
function compararRegistros(a, b) {
  const ta = Number(a && a.updatedAt) || 0;
  const tb = Number(b && b.updatedAt) || 0;
  if (ta !== tb) return ta > tb ? 1 : -1;
  const sa = ordenEstable(a);
  const sb = ordenEstable(b);
  if (sa === sb) return 0;
  return sa > sb ? 1 : -1;
}

/** Se queda con el registro "mayor" de cada id. */
function fusionarColeccion(local, remoto) {
  const porId = new Map();
  for (const registro of [...(local || []), ...(remoto || [])]) {
    if (!esObjeto(registro) || typeof registro.id !== "string" || !registro.id) continue;
    const previo = porId.get(registro.id);
    if (!previo || compararRegistros(previo, registro) < 0) porId.set(registro.id, registro);
  }
  return [...porId.values()];
}

/** Lista de textos sin vacíos ni duplicados; si no es una lista, usa el valor por defecto. */
function normalizarLista(lista, porDefecto) {
  if (!Array.isArray(lista)) return [...porDefecto];
  const vistos = new Set();
  const resultado = [];
  for (const item of lista) {
    const texto = String(item ?? "").trim();
    if (!texto || vistos.has(texto)) continue;
    vistos.add(texto);
    resultado.push(texto);
  }
  return resultado;
}

function mismoContenido(a, b) {
  return a.length === b.length && a.every((item, indice) => item === b[indice]);
}

/** Si el equipo todavía tiene la lista vieja tal cual, se pasa a las categorías U-. */
function migrarCategorias(lista) {
  return mismoContenido(lista, CATEGORIAS_ANTERIORES) ? [...CATEGORIAS_POR_DEFECTO] : lista;
}

function normalizarAjustes(ajustes) {
  const valor = esObjeto(ajustes) ? ajustes : {};
  return {
    ...AJUSTES_POR_DEFECTO,
    ...valor,
    categorias: migrarCategorias(normalizarLista(valor.categorias, CATEGORIAS_POR_DEFECTO)),
    sedes: normalizarLista(valor.sedes, SEDES_POR_DEFECTO),
    updatedAt: Number(valor.updatedAt) || 0,
  };
}

function fusionarAjustes(a, b) {
  const local = normalizarAjustes(a);
  const remoto = normalizarAjustes(b);
  return compararRegistros(local, remoto) >= 0 ? local : remoto;
}

/**
 * Deja el estado en una forma canónica: sin registros inválidos ni duplicados,
 * con updatedAt numérico en cada registro y en los ajustes.
 */
function normalizarEstado(estado) {
  const valor = esObjeto(estado) ? estado : {};
  const resultado = {
    version: 1,
    atletas: [],
    pagos: [],
    ajustes: normalizarAjustes(valor.ajustes),
  };
  for (const coleccion of COLECCIONES) {
    const lista = Array.isArray(valor[coleccion]) ? valor[coleccion] : [];
    const porId = new Map();
    for (const registro of lista) {
      if (!esObjeto(registro) || typeof registro.id !== "string" || !registro.id) continue;
      const normal = { ...registro, updatedAt: timestampRegistro(registro) };
      const previo = porId.get(normal.id);
      if (!previo || compararRegistros(previo, normal) < 0) porId.set(normal.id, normal);
    }
    resultado[coleccion] = [...porId.values()];
  }
  return resultado;
}

/**
 * Fusión conmutativa e idempotente de dos estados. Da igual en qué orden
 * lleguen los cambios: los dos teléfonos terminan con el mismo resultado.
 */
function mergeEstado(local, remoto) {
  const a = normalizarEstado(local);
  const b = normalizarEstado(remoto);
  const resultado = {
    version: 1,
    atletas: fusionarColeccion(a.atletas, b.atletas),
    pagos: fusionarColeccion(a.pagos, b.pagos),
    ajustes: fusionarAjustes(a.ajustes, b.ajustes),
  };
  return resultado;
}

/** Estado para la interfaz: sin eliminados ni pagos de atletas eliminadas. */
function estadoVisible(estado) {
  const normal = normalizarEstado(estado);
  const eliminadas = new Set(normal.atletas.filter((registro) => registro.deleted).map((registro) => registro.id));
  return {
    ...normal,
    atletas: normal.atletas.filter((registro) => !registro.deleted),
    pagos: normal.pagos.filter((registro) => !registro.deleted && !eliminadas.has(registro.atletaId)),
  };
}

function iguales(a, b) {
  return ordenEstable(normalizarEstado(a)) === ordenEstable(normalizarEstado(b));
}

module.exports = {
  AJUSTES_POR_DEFECTO,
  CATEGORIAS_POR_DEFECTO,
  COLECCIONES,
  SEDES_POR_DEFECTO,
  compararRegistros,
  estadoVisible,
  fusionarAjustes,
  fusionarColeccion,
  iguales,
  mergeEstado,
  normalizarAjustes,
  normalizarEstado,
  ordenEstable,
  timestampRegistro,
};
