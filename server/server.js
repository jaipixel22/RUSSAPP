#!/usr/bin/env node
// Arranque del servidor de sincronización de RUSSAPP.
// Uso local:  node server/server.js
// Variables:  PORT (por defecto 8787) y DATA_DIR (por defecto server/data).

const { crearServidor } = require("./app");

const puerto = Number(process.env.PORT) || 8787;
const servidor = crearServidor({ carpeta: process.env.DATA_DIR });

servidor.listen(puerto, "0.0.0.0", () => {
  console.log(`RUSSAPP sync escuchando en http://0.0.0.0:${puerto}`);
});

for (const senal of ["SIGTERM", "SIGINT"]) {
  process.on(senal, () => {
    servidor.volcar();
    process.exit(0);
  });
}
