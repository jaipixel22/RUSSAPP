const test = require("node:test");
const assert = require("node:assert/strict");
const {
  AJUSTES_POR_DEFECTO,
  estadoVisible,
  iguales,
  mergeEstado,
  normalizarEstado,
} = require("../shared/syncCore");

function atleta(id, cambios = {}) {
  return {
    id,
    nombre: `Atleta ${id}`,
    telefono: "55555555",
    categoria: "Juvenil",
    mensualidad: 20,
    vencimiento: "2026-12-31",
    createdAt: "2026-01-01T00:00:00.000Z",
    ...cambios,
  };
}

function estado(partes = {}) {
  return { version: 1, atletas: [], pagos: [], ajustes: { ...AJUSTES_POR_DEFECTO }, ...partes };
}

test("los ajustes por defecto usan pesos colombianos y traen categorías y sedes", () => {
  const normal = normalizarEstado({ ajustes: {} });
  assert.equal(normal.ajustes.moneda, "COP");
  assert.deepEqual(normal.ajustes.categorias, ["U-9", "U-11", "U-13", "U-15", "U-17", "U-19"]);
  assert.deepEqual(normal.ajustes.sedes, ["Juan Pablo II", "Palmar Nuevo"]);
});

test("la lista vieja de categorías se migra sola a las U-", () => {
  const vieja = normalizarEstado({ ajustes: { categorias: ["Sub-12", "Sub-15", "Sub-17", "Sub-20", "Mayor"] } });
  assert.deepEqual(vieja.ajustes.categorias, ["U-9", "U-11", "U-13", "U-15", "U-17", "U-19"]);
  const propia = normalizarEstado({ ajustes: { categorias: ["Infantil", "Juvenil"] } });
  assert.deepEqual(propia.ajustes.categorias, ["Infantil", "Juvenil"]);
});

test("las listas de ajustes se limpian: sin vacíos ni duplicados", () => {
  const normal = normalizarEstado({ ajustes: { categorias: ["A", " A ", "", "B", 3], sedes: [] } });
  assert.deepEqual(normal.ajustes.categorias, ["A", "B", "3"]);
  assert.deepEqual(normal.ajustes.sedes, []);
});

test("normaliza updatedAt desde createdAt en datos viejos", () => {
  const normal = normalizarEstado(estado({ atletas: [atleta("a1")] }));
  assert.equal(normal.atletas[0].updatedAt, Date.parse("2026-01-01T00:00:00.000Z"));
  assert.equal(normal.ajustes.updatedAt, 0);
});

test("gana el registro con updatedAt más reciente", () => {
  const local = estado({ atletas: [atleta("a1", { nombre: "Local", updatedAt: 100 })] });
  const remoto = estado({ atletas: [atleta("a1", { nombre: "Remoto", updatedAt: 200 })] });
  const fusionado = mergeEstado(local, remoto);
  assert.equal(fusionado.atletas.length, 1);
  assert.equal(fusionado.atletas[0].nombre, "Remoto");
});

test("el merge es conmutativo con empates de timestamp", () => {
  const a = estado({ atletas: [atleta("a1", { nombre: "Zeta", updatedAt: 100 })] });
  const b = estado({ atletas: [atleta("a1", { nombre: "Alfa", updatedAt: 100 })] });
  assert.deepEqual(mergeEstado(a, b), mergeEstado(b, a));
  assert.equal(mergeEstado(a, b).atletas[0].nombre, "Zeta");
});

test("el merge es idempotente", () => {
  const a = estado({ atletas: [atleta("a1", { updatedAt: 100 })] });
  assert.deepEqual(mergeEstado(a, a), normalizarEstado(a));
  assert.ok(iguales(mergeEstado(a, a), a));
});

test("una eliminación más nueva se propaga y no resucita con datos viejos", () => {
  const vivo = estado({ atletas: [atleta("a1", { updatedAt: 100 })] });
  const borrado = estado({ atletas: [atleta("a1", { deleted: true, updatedAt: 200 })] });

  const fusionado = mergeEstado(vivo, borrado);
  assert.equal(fusionado.atletas[0].deleted, true);

  // El teléfono que aún tenía la versión vieja no la revive al sincronizar.
  const otraVez = mergeEstado(fusionado, vivo);
  assert.equal(otraVez.atletas[0].deleted, true);
});

test("estadoVisible oculta atletas eliminadas y sus pagos", () => {
  const datos = estado({
    atletas: [
      atleta("a1", { updatedAt: 100 }),
      atleta("a2", { deleted: true, updatedAt: 100 }),
    ],
    pagos: [
      { id: "p1", atletaId: "a1", monto: 20, fecha: "2026-12-01", updatedAt: 100 },
      { id: "p2", atletaId: "a2", monto: 20, fecha: "2026-12-01", updatedAt: 100 },
    ],
  });
  const visible = estadoVisible(datos);
  assert.deepEqual(visible.atletas.map((a) => a.id), ["a1"]);
  assert.deepEqual(visible.pagos.map((p) => p.id), ["p1"]);
});

test("los ajustes también se fusionan por updatedAt", () => {
  const a = estado({ ajustes: { montoSugerido: 10, updatedAt: 100 } });
  const b = estado({ ajustes: { montoSugerido: 30, updatedAt: 300 } });
  assert.equal(mergeEstado(a, b).ajustes.montoSugerido, 30);
  assert.equal(mergeEstado(a, b).ajustes.diasAviso, AJUSTES_POR_DEFECTO.diasAviso);
});

test("dos pagos distintos se conservan y el duplicado queda con el más nuevo", () => {
  const a = estado({
    pagos: [
      { id: "p1", atletaId: "a1", monto: 20, updatedAt: 100 },
      { id: "p2", atletaId: "a1", monto: 5, updatedAt: 50 },
    ],
  });
  const b = estado({ pagos: [{ id: "p1", atletaId: "a1", monto: 25, updatedAt: 200 }] });
  const fusionado = mergeEstado(a, b);
  assert.equal(fusionado.pagos.length, 2);
  assert.equal(fusionado.pagos.find((p) => p.id === "p1").monto, 25);
});

test("descarta registros inválidos y duplicados internos", () => {
  const normal = normalizarEstado(
    estado({
      atletas: [
        null,
        { nombre: "Sin id" },
        atleta("a1", { updatedAt: 100 }),
        atleta("a1", { updatedAt: 300 }),
      ],
    })
  );
  assert.equal(normal.atletas.length, 1);
  assert.equal(normal.atletas[0].updatedAt, 300);
});

test("un respaldo exportado se restaura sin perder nada", () => {
  const original = estado({
    atletas: [atleta("a1", { updatedAt: 100 }), atleta("a2", { updatedAt: 200 })],
    pagos: [{ id: "p1", atletaId: "a1", monto: 20, updatedAt: 150 }],
    ajustes: { ...AJUSTES_POR_DEFECTO, montoSugerido: 60000, updatedAt: 300 },
  });
  const respaldo = estadoVisible(original);
  const restaurado = mergeEstado(estado(), JSON.parse(JSON.stringify(respaldo)));
  assert.equal(restaurado.atletas.length, 2);
  assert.equal(restaurado.pagos.length, 1);
  assert.equal(restaurado.ajustes.montoSugerido, 60000);
  assert.ok(iguales(restaurado, normalizarEstado(original)));
});

test("restaurar un respaldo no borra lo que ya existe en el teléfono", () => {
  const actual = estado({ atletas: [atleta("a1", { nombre: "Actual", updatedAt: 500 })] });
  const respaldo = estado({ atletas: [atleta("a1", { nombre: "Viejo", updatedAt: 100 }), atleta("a2", { updatedAt: 100 })] });
  const restaurado = mergeEstado(actual, respaldo);
  assert.equal(restaurado.atletas.length, 2);
  assert.equal(restaurado.atletas.find((a) => a.id === "a1").nombre, "Actual");
});
