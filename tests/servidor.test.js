const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { crearServidor } = require("../server/app");

function escuchar(servidor) {
  return new Promise((resolver) => servidor.listen(0, "127.0.0.1", resolver));
}

function cerrar(servidor) {
  return new Promise((resolver) => servidor.close(resolver));
}

async function sincronizar(url, codigo, estado) {
  const respuesta = await fetch(`${url}/api/sync`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ codigo, estado }),
  });
  return { status: respuesta.status, cuerpo: await respuesta.json() };
}

test("dos teléfonos sincronizan a través del servidor y el estado persiste", async (t) => {
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), "russapp-sync-"));
  const servidor = crearServidor({ carpeta });
  await escuchar(servidor);
  const url = `http://127.0.0.1:${servidor.address().port}`;
  t.after(() => cerrar(servidor));

  const codigo = "equipo-prueba-2026";

  // Teléfono A (entrenador) registra una atleta.
  const estadioA = {
    version: 1,
    atletas: [{ id: "a1", nombre: "María", mensualidad: 20, updatedAt: 100 }],
    pagos: [],
    ajustes: { diasAviso: 3, montoSugerido: 20, notificaciones: true, updatedAt: 100 },
  };
  const primera = await sincronizar(url, codigo, estadioA);
  assert.equal(primera.status, 200);
  assert.equal(primera.cuerpo.atletas.length, 1);

  // Teléfono B (recepción) arranca vacío y recibe los datos de A.
  const telefonoB = { version: 1, atletas: [], pagos: [], ajustes: {} };
  const segunda = await sincronizar(url, codigo, telefonoB);
  assert.equal(segunda.cuerpo.atletas.length, 1);
  assert.equal(segunda.cuerpo.atletas[0].nombre, "María");

  // B anota un pago; A lo recibe en la siguiente sincronización.
  const pago = { id: "p1", atletaId: "a1", monto: 20, fecha: "2026-12-01", updatedAt: 200 };
  const estadoB = { ...segunda.cuerpo, pagos: [pago] };
  await sincronizar(url, codigo, estadoB);
  const tercera = await sincronizar(url, codigo, estadioA);
  assert.equal(tercera.cuerpo.pagos.length, 1);
  assert.equal(tercera.cuerpo.pagos[0].id, "p1");

  // Persistencia: se vuelca a disco y un servidor nuevo lo recupera.
  servidor.volcar();
  await cerrar(servidor);
  const servidor2 = crearServidor({ carpeta });
  await escuchar(servidor2);
  t.after(() => cerrar(servidor2));
  const url2 = `http://127.0.0.1:${servidor2.address().port}`;
  const cuarta = await sincronizar(url2, codigo, { version: 1, atletas: [], pagos: [], ajustes: {} });
  assert.equal(cuarta.cuerpo.atletas.length, 1);
  assert.equal(cuarta.cuerpo.pagos.length, 1);
});

test("rechaza códigos inválidos y responde el health check", async (t) => {
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), "russapp-sync-"));
  const servidor = crearServidor({ carpeta });
  await escuchar(servidor);
  const url = `http://127.0.0.1:${servidor.address().port}`;
  t.after(() => cerrar(servidor));

  const salud = await fetch(`${url}/api/health`);
  assert.equal(salud.status, 200);
  assert.equal((await salud.json()).ok, true);

  const malo = await sincronizar(url, "ab", { version: 1, atletas: [], pagos: [], ajustes: {} });
  assert.equal(malo.status, 400);

  const sinCuerpo = await fetch(`${url}/api/sync`, { method: "POST", body: "no-json" });
  assert.equal(sinCuerpo.status, 400);
});
