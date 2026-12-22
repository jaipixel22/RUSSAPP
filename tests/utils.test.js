const test = require("node:test");
const assert = require("node:assert/strict");
const U = require("../src/utils.js");

test("hoyISO usa la fecha local", () => {
  assert.equal(U.hoyISO(new Date(2026, 0, 5)), "2026-01-05");
  assert.equal(U.hoyISO(new Date(2026, 11, 21)), "2026-12-21");
});

test("parseFecha rechaza fechas imposibles", () => {
  assert.equal(U.parseFecha("2026-02-30"), null);
  assert.equal(U.parseFecha("2026-13-01"), null);
  assert.equal(U.parseFecha("hola"), null);
  assert.notEqual(U.parseFecha("2026-02-28"), null);
});

test("sumarDias cruza meses y años", () => {
  assert.equal(U.sumarDias("2026-12-31", 1), "2027-01-01");
  assert.equal(U.sumarDias("2026-03-01", -1), "2026-02-28");
  assert.equal(U.sumarDias("2026-12-21", 30), "2027-01-20");
});

test("sumarMeses respeta el fin de mes", () => {
  assert.equal(U.sumarMeses("2026-01-31", 1), "2026-02-28");
  assert.equal(U.sumarMeses("2024-01-31", 1), "2024-02-29");
  assert.equal(U.sumarMeses("2026-12-15", 1), "2027-01-15");
  assert.equal(U.sumarMeses("2026-03-31", -1), "2026-02-28");
  assert.equal(U.sumarMeses("2026-12-21", 12), "2027-12-21");
});

test("diasDelMes y offsetLunes arman el calendario", () => {
  assert.equal(U.diasDelMes(2024, 2), 29);
  assert.equal(U.diasDelMes(2026, 2), 28);
  assert.equal(U.diasDelMes(2026, 12), 31);
  // Diciembre 2026 empieza martes: 1 posición después del lunes.
  assert.equal(U.offsetLunes(2026, 12), 1);
  assert.equal(U.offsetLunes(2026, 11), 6);
  assert.equal(U.offsetLunes(2027, 1), 4);
});

test("diasHasta cuenta días de calendario", () => {
  assert.equal(U.diasHasta("2026-12-24", "2026-12-21"), 3);
  assert.equal(U.diasHasta("2026-12-21", "2026-12-21"), 0);
  assert.equal(U.diasHasta("2026-12-19", "2026-12-21"), -2);
});

test("estadoMensualidad clasifica según los días de aviso", () => {
  const hoy = "2026-12-21";
  assert.equal(U.estadoMensualidad("2026-12-20", 3, hoy).key, "vencido");
  assert.equal(U.estadoMensualidad("2026-12-20", 3, hoy).tono, "rojo");
  assert.equal(U.estadoMensualidad("2026-12-21", 3, hoy).key, "venceHoy");
  assert.equal(U.estadoMensualidad("2026-12-23", 3, hoy).key, "porVencer");
  assert.equal(U.estadoMensualidad("2026-12-23", 3, hoy).label, "Vence en 2 días");
  assert.equal(U.estadoMensualidad("2026-12-25", 3, hoy).key, "alDia");
  assert.equal(U.estadoMensualidad("2026-12-24", 3, hoy).key, "porVencer");
});

test("nuevoVencimiento extiende desde el vencimiento si está vigente", () => {
  assert.equal(U.nuevoVencimiento("2027-01-10", "2026-12-21", 1), "2027-02-10");
  assert.equal(U.nuevoVencimiento("2026-12-01", "2026-12-21", 1), "2027-01-21");
  assert.equal(U.nuevoVencimiento("2026-12-01", "2026-12-21", 2), "2027-02-21");
  assert.equal(U.nuevoVencimiento(null, "2026-12-21", 1), "2027-01-21");
});

test("formatFecha y nombreMes en español", () => {
  assert.equal(U.formatFecha("2026-12-21"), "21 dic 2026");
  assert.equal(U.formatFecha("2026-01-05"), "5 ene 2026");
  assert.equal(U.nombreMes("2026-12"), "Diciembre 2026");
});

test("formatMoney usa pesos colombianos por defecto", () => {
  assert.equal(U.formatMoney(50000), "$ 50.000");
  assert.equal(U.formatMoney(1234567), "$ 1.234.567");
  assert.equal(U.formatMoney(0), "$ 0");
  assert.equal(U.formatMoney(-2500), "-$ 2.500");
  assert.equal(U.formatMoney(50000.6), "$ 50.001");
  assert.equal(U.formatMoney("80000"), "$ 80.000");
});

test("calcularEdad cuenta años cumplidos", () => {
  assert.equal(U.calcularEdad("2008-05-14", "2026-05-13"), 17);
  assert.equal(U.calcularEdad("2008-05-14", "2026-05-14"), 18);
  assert.equal(U.calcularEdad("2008-05-14", "2026-12-21"), 18);
  assert.equal(U.calcularEdad("", "2026-12-21"), null);
  assert.equal(U.calcularEdad("2027-01-01", "2026-12-21"), null);
});

test("categoriaPorEdad adapta la categoría U- según la edad", () => {
  assert.equal(U.categoriaPorEdad(7), "U-9");
  assert.equal(U.categoriaPorEdad(8), "U-9");
  assert.equal(U.categoriaPorEdad(9), "U-11");
  assert.equal(U.categoriaPorEdad(10), "U-11");
  assert.equal(U.categoriaPorEdad(11), "U-13");
  assert.equal(U.categoriaPorEdad(14), "U-15");
  assert.equal(U.categoriaPorEdad(16), "U-17");
  assert.equal(U.categoriaPorEdad(18), "U-19");
  assert.equal(U.categoriaPorEdad(19), "");
  assert.equal(U.categoriaPorEdad(null), "");
});

test("categoriaPorNacimiento sale de la fecha de nacimiento", () => {
  assert.equal(U.categoriaPorNacimiento("2013-03-10", "2026-12-21"), "U-15");
  assert.equal(U.categoriaPorNacimiento("2011-08-01", "2026-12-21"), "U-17");
  assert.equal(U.categoriaPorNacimiento("", "2026-12-21"), "");
});

test("iniciales y normalizarTelefono", () => {
  assert.equal(U.iniciales("María Pérez"), "MP");
  assert.equal(U.iniciales("Valentina"), "V");
  assert.equal(U.normalizarTelefono("+58 412-123 4567"), "584121234567");
  assert.equal(U.normalizarTelefono(null), "");
});

test("resumen suma esperado, cobrado y estados", () => {
  const data = {
    atletas: [
      { id: "a", mensualidad: 20, vencimiento: "2026-12-30" },
      { id: "b", mensualidad: 10, vencimiento: "2026-12-22" },
      { id: "c", mensualidad: 15, vencimiento: "2026-12-19" },
      { id: "d", mensualidad: 5, vencimiento: "2026-12-15", activo: false },
    ],
    pagos: [
      { fecha: "2026-12-05", monto: 20 },
      { fecha: "2026-11-30", monto: 99 },
    ],
    ajustes: { diasAviso: 3 },
  };
  const r = U.resumen(data, "2026-12-21");
  assert.equal(r.activos, 3);
  assert.equal(r.alDia, 1);
  assert.equal(r.porVencer, 1);
  assert.equal(r.venceHoy, 0);
  assert.equal(r.vencido, 1);
  assert.equal(r.pendientes, 2);
  assert.equal(r.esperado, 45);
  assert.equal(r.cobrado, 20);
  assert.equal(r.porCobrar, 25);
  assert.equal(r.pagosMes, 1);
});

test("nuevoId es único", () => {
  const ids = new Set(Array.from({ length: 50 }, () => U.nuevoId("pago")));
  assert.equal(ids.size, 50);
  assert.ok([...ids].every((id) => id.startsWith("pago_")));
});
