// Servidor de sincronización de RUSSAPP.
// Sin dependencias: Node puro + un archivo JSON por club.
// Cada teléfono manda su estado completo y recibe el estado fusionado, así que
// el servidor es solo un punto de encuentro: si se reinicia vacío, el próximo
// teléfono que sincronice lo repuebla con todo su historial.

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { mergeEstado } = require("../shared/syncCore");

const MAX_BYTES = 4 * 1024 * 1024;
const CODIGO_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{5,63}$/;

function cargarClubes(carpeta, clubes) {
  try {
    fs.mkdirSync(carpeta, { recursive: true });
    for (const archivo of fs.readdirSync(carpeta)) {
      if (!archivo.endsWith(".json")) continue;
      try {
        const estado = JSON.parse(fs.readFileSync(path.join(carpeta, archivo), "utf8"));
        clubes.set(archivo.slice(0, -".json".length), estado);
      } catch (error) {
        console.error("Archivo de club ilegible:", archivo, error.message);
      }
    }
  } catch (error) {
    console.error("No se pudo leer la carpeta de datos:", error.message);
  }
}

function escribirEstado(carpeta, codigo, estado) {
  try {
    fs.mkdirSync(carpeta, { recursive: true });
    const destino = path.join(carpeta, `${codigo}.json`);
    const temporal = `${destino}.tmp`;
    fs.writeFileSync(temporal, JSON.stringify(estado));
    fs.renameSync(temporal, destino);
  } catch (error) {
    console.error("No se pudo guardar el club", codigo, error.message);
  }
}

function cabeceras(res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Cache-Control", "no-store");
}

function responder(res, status, cuerpo) {
  cabeceras(res);
  res.writeHead(status);
  res.end(JSON.stringify(cuerpo));
}

/**
 * Crea el servidor HTTP sin escucharlo todavía.
 * @param {{ carpeta?: string }} opciones Carpeta donde persistir los clubes.
 */
function crearServidor({ carpeta } = {}) {
  const carpetaDatos = carpeta || path.join(__dirname, "data");
  const clubes = new Map();
  const pendientes = new Map();

  cargarClubes(carpetaDatos, clubes);

  function programarGuardado(codigo) {
    if (pendientes.has(codigo)) return;
    const temporizador = setTimeout(() => {
      pendientes.delete(codigo);
      const estado = clubes.get(codigo);
      if (estado) escribirEstado(carpetaDatos, codigo, estado);
    }, 400);
    if (temporizador.unref) temporizador.unref();
    pendientes.set(codigo, temporizador);
  }

  function volcarTodo() {
    for (const [codigo, temporizador] of pendientes) {
      clearTimeout(temporizador);
      const estado = clubes.get(codigo);
      if (estado) escribirEstado(carpetaDatos, codigo, estado);
    }
    pendientes.clear();
  }

  const servidor = http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");

    if (req.method === "OPTIONS") {
      cabeceras(res);
      res.writeHead(204);
      res.end();
      return;
    }

    if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/api/health")) {
      responder(res, 200, { ok: true, app: "russapp-sync", clubes: clubes.size });
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/sync") {
      const partes = [];
      let total = 0;
      let respondido = false;
      req.on("data", (parte) => {
        total += parte.length;
        if (total > MAX_BYTES) {
          respondido = true;
          responder(res, 413, { error: "Datos demasiado grandes" });
          req.destroy();
          return;
        }
        partes.push(parte);
      });
      req.on("end", () => {
        if (respondido) return;
        let cuerpo;
        try {
          cuerpo = JSON.parse(Buffer.concat(partes).toString("utf8"));
        } catch (error) {
          responder(res, 400, { error: "JSON inválido" });
          return;
        }
        const codigo = String((cuerpo && cuerpo.codigo) || "").trim();
        if (!CODIGO_RE.test(codigo)) {
          responder(res, 400, { error: "Código de equipo inválido (6 a 64 letras, números, - o _)" });
          return;
        }
        const fusionado = mergeEstado(clubes.get(codigo) || {}, cuerpo && cuerpo.estado);
        clubes.set(codigo, fusionado);
        programarGuardado(codigo);
        responder(res, 200, fusionado);
      });
      req.on("error", () => {
        if (!respondido) responder(res, 400, { error: "Error leyendo la petición" });
      });
      return;
    }

    responder(res, 404, { error: "No encontrado" });
  });

  servidor.volcar = volcarTodo;
  return servidor;
}

module.exports = { crearServidor };
