// Utilidades puras de RUSSAPP: fechas, dinero y estado de mensualidades.
// Se mantienen en CommonJS para poder probarlas con `node --test` sin Expo.

const DIA_MS = 24 * 60 * 60 * 1000;
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MESES_LARGOS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

function dosDigitos(numero) {
  return String(numero).padStart(2, "0");
}

/** Fecha local de hoy como YYYY-MM-DD. */
function hoyISO(fecha = new Date()) {
  return `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}`;
}

/** Convierte YYYY-MM-DD a milisegundos UTC (medianoche). Devuelve null si no es válida. */
function parseFecha(texto) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(texto || "").trim());
  if (!match) return null;
  const anio = Number(match[1]);
  const mes = Number(match[2]);
  const dia = Number(match[3]);
  const ms = Date.UTC(anio, mes - 1, dia);
  const fecha = new Date(ms);
  if (fecha.getUTCFullYear() !== anio || fecha.getUTCMonth() !== mes - 1 || fecha.getUTCDate() !== dia) {
    return null;
  }
  return ms;
}

function aISO(ms) {
  const fecha = new Date(ms);
  return `${fecha.getUTCFullYear()}-${dosDigitos(fecha.getUTCMonth() + 1)}-${dosDigitos(fecha.getUTCDate())}`;
}

function sumarDias(fechaISO, dias) {
  const ms = parseFecha(fechaISO);
  if (ms == null) return fechaISO;
  return aISO(ms + Number(dias || 0) * DIA_MS);
}

/** Suma meses ajustando el día al último del mes destino (31 ene + 1 mes = 28/29 feb). */
function sumarMeses(fechaISO, meses) {
  const ms = parseFecha(fechaISO);
  if (ms == null) return fechaISO;
  const origen = new Date(ms);
  const anio = origen.getUTCFullYear();
  const mes = origen.getUTCMonth() + Number(meses || 0);
  const dia = origen.getUTCDate();
  const ultimoDia = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
  return aISO(Date.UTC(anio, mes, Math.min(dia, ultimoDia)));
}

/** Número de días del mes (mes 1-12). diasDelMes(2024, 2) = 29. */
function diasDelMes(anio, mes) {
  return new Date(Date.UTC(Number(anio), Number(mes), 0)).getUTCDate();
}

/** Posición del día 1 en una semana que empieza en lunes (0 = lunes). */
function offsetLunes(anio, mes) {
  const diaSemana = new Date(Date.UTC(Number(anio), Number(mes) - 1, 1)).getUTCDay(); // 0 = domingo
  return (diaSemana + 6) % 7;
}

function diasHasta(fechaISO, hoy = hoyISO()) {
  const objetivo = parseFecha(fechaISO);
  const base = parseFecha(hoy);
  if (objetivo == null || base == null) return 0;
  return Math.round((objetivo - base) / DIA_MS);
}

/** Estado de la mensualidad de un atleta según su fecha de vencimiento. */
function estadoMensualidad(vencimiento, diasAviso = 3, hoy = hoyISO()) {
  const dias = diasHasta(vencimiento, hoy);
  const aviso = Math.max(0, Number(diasAviso) || 0);
  if (dias < 0) {
    const debe = Math.abs(dias);
    return { key: "vencido", tono: "rojo", dias, label: debe === 1 ? "Debe 1 día" : `Debe ${debe} días` };
  }
  if (dias === 0) {
    return { key: "venceHoy", tono: "naranja", dias, label: "Vence hoy" };
  }
  if (dias <= aviso) {
    return { key: "porVencer", tono: "ambar", dias, label: `Vence en ${dias} ${dias === 1 ? "día" : "días"}` };
  }
  return { key: "alDia", tono: "verde", dias, label: "Al día" };
}

/**
 * Fecha de vencimiento después de registrar un pago.
 * Si la mensualidad todavía está vigente se extiende desde el vencimiento;
 * si ya venció (o vence hoy) se extiende desde la fecha del pago.
 */
function nuevoVencimiento(vencimientoActual, fechaPago = hoyISO(), meses = 1) {
  const base =
    parseFecha(vencimientoActual) != null && vencimientoActual > fechaPago ? vencimientoActual : fechaPago;
  return sumarMeses(base, Math.max(1, Number(meses) || 1));
}

function formatFecha(fechaISO) {
  const ms = parseFecha(fechaISO);
  if (ms == null) return String(fechaISO || "-");
  const fecha = new Date(ms);
  return `${fecha.getUTCDate()} ${MESES_CORTOS[fecha.getUTCMonth()]} ${fecha.getUTCFullYear()}`;
}

function mesDe(fechaISO) {
  return String(fechaISO || "").slice(0, 7);
}

/** "2026-12" -> "Diciembre 2026". */
function nombreMes(claveMes) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(claveMes || ""));
  if (!match) return String(claveMes || "");
  const mes = MESES_LARGOS[Number(match[2]) - 1] || "";
  return `${mes.charAt(0).toUpperCase()}${mes.slice(1)} ${match[1]}`;
}

/** 1234567 -> "1.234.567" (separador de miles colombiano). */
function agruparMiles(entero) {
  return String(entero).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/**
 * Formatea dinero. Por defecto pesos colombianos (COP), sin centavos:
 * formatMoney(50000) -> "$ 50.000".
 */
function formatMoney(valor, moneda = "COP") {
  const numero = Number(valor) || 0;
  if (moneda === "COP") {
    const redondeado = Math.round(Math.abs(numero));
    return `${numero < 0 ? "-" : ""}$ ${agruparMiles(redondeado)}`;
  }
  try {
    return new Intl.NumberFormat("es", {
      style: "currency",
      currency: moneda,
      maximumFractionDigits: 2,
    }).format(numero);
  } catch (error) {
    return `$${numero.toFixed(2)}`;
  }
}

/** Edad en años cumplidos a partir de la fecha de nacimiento (YYYY-MM-DD). */
function calcularEdad(nacimiento, hoy = hoyISO()) {
  const nace = parseFecha(nacimiento);
  const actual = parseFecha(hoy);
  if (nace == null || actual == null || nace > actual) return null;
  const fNace = new Date(nace);
  const fActual = new Date(actual);
  let edad = fActual.getUTCFullYear() - fNace.getUTCFullYear();
  const meses = fActual.getUTCMonth() - fNace.getUTCMonth();
  if (meses < 0 || (meses === 0 && fActual.getUTCDate() < fNace.getUTCDate())) edad -= 1;
  return Math.max(0, edad);
}

// Categorías por edad para voleibol formativo: la primera cuyo límite supera la edad.
const CATEGORIAS_EDAD = [
  { limite: 9, categoria: "U-9" },
  { limite: 11, categoria: "U-11" },
  { limite: 13, categoria: "U-13" },
  { limite: 15, categoria: "U-15" },
  { limite: 17, categoria: "U-17" },
  { limite: 19, categoria: "U-19" },
];

/**
 * Categoría sugerida a partir de la edad (U-9 … U-19).
 * Devuelve "" si no hay edad o si ya es mayor de la última categoría.
 */
function categoriaPorEdad(edad) {
  if (edad == null || !Number.isFinite(Number(edad))) return "";
  const anios = Number(edad);
  for (const { limite, categoria } of CATEGORIAS_EDAD) {
    if (anios < limite) return categoria;
  }
  return "";
}

/** Categoría sugerida directamente desde la fecha de nacimiento (YYYY-MM-DD). */
function categoriaPorNacimiento(nacimiento, hoy = hoyISO()) {
  return categoriaPorEdad(calcularEdad(nacimiento, hoy));
}

function iniciales(nombre) {
  return String(nombre || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0))
    .join("")
    .toUpperCase();
}

function normalizarTelefono(telefono) {
  return String(telefono || "").replace(/\D/g, "");
}

/** Totales para el inicio y la pantalla de pagos. */
function resumen(data, hoy = hoyISO()) {
  const atletas = (data?.atletas || []).filter((atleta) => atleta.activo !== false);
  const ajustes = data?.ajustes || {};
  const conteo = { alDia: 0, porVencer: 0, venceHoy: 0, vencido: 0 };
  let esperado = 0;
  for (const atleta of atletas) {
    esperado += Number(atleta.mensualidad) || 0;
    conteo[estadoMensualidad(atleta.vencimiento, ajustes.diasAviso ?? 3, hoy).key] += 1;
  }
  const mes = mesDe(hoy);
  const pagosMes = (data?.pagos || []).filter((pago) => mesDe(pago.fecha) === mes);
  const cobrado = pagosMes.reduce((total, pago) => total + (Number(pago.monto) || 0), 0);
  return {
    activos: atletas.length,
    ...conteo,
    pendientes: conteo.porVencer + conteo.venceHoy + conteo.vencido,
    esperado,
    cobrado,
    porCobrar: Math.max(0, esperado - cobrado),
    pagosMes: pagosMes.length,
  };
}

function saludo(fecha = new Date()) {
  const hora = fecha.getHours();
  if (hora < 12) return "Buenos días";
  if (hora < 19) return "Buenas tardes";
  return "Buenas noches";
}

function nuevoId(prefijo = "id") {
  return `${prefijo}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

module.exports = {
  DIA_MS,
  MESES_CORTOS,
  MESES_LARGOS,
  hoyISO,
  parseFecha,
  aISO,
  sumarDias,
  sumarMeses,
  diasDelMes,
  offsetLunes,
  diasHasta,
  estadoMensualidad,
  nuevoVencimiento,
  formatFecha,
  mesDe,
  nombreMes,
  formatMoney,
  agruparMiles,
  calcularEdad,
  categoriaPorEdad,
  categoriaPorNacimiento,
  iniciales,
  normalizarTelefono,
  resumen,
  saludo,
  nuevoId,
};
