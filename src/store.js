import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { hoyISO, nuevoId, nuevoVencimiento } from "./utils";
import { AJUSTES_POR_DEFECTO, estadoVisible, iguales, mergeEstado, normalizarEstado } from "../shared/syncCore";
import * as notificaciones from "./notifications";

const CLAVE = "russapp:datos:v1";
const CLAVE_SYNC = "russapp:sync:v1";
const INTERVALO_SYNC_MS = 10000;
const ESPERA_TRAS_CAMBIO_MS = 1500;

export const datosIniciales = normalizarEstado({
  version: 1,
  atletas: [],
  pagos: [],
  ajustes: AJUSTES_POR_DEFECTO,
});

const syncInicial = { url: "", codigo: "", activo: true };

async function cargarDatos() {
  try {
    const crudo = await AsyncStorage.getItem(CLAVE);
    if (!crudo) return datosIniciales;
    return normalizarEstado(JSON.parse(crudo));
  } catch (error) {
    return datosIniciales;
  }
}

async function cargarSync() {
  try {
    const crudo = await AsyncStorage.getItem(CLAVE_SYNC);
    return crudo ? { ...syncInicial, ...JSON.parse(crudo) } : syncInicial;
  } catch (error) {
    return syncInicial;
  }
}

async function guardarDatos(data) {
  try {
    await AsyncStorage.setItem(CLAVE, JSON.stringify(data));
  } catch (error) {
    // Sin almacenamiento disponible seguimos en memoria.
  }
}

function guardarSync(config) {
  AsyncStorage.setItem(CLAVE_SYNC, JSON.stringify(config)).catch(() => {});
}

function urlSync(url) {
  return String(url || "").trim().replace(/\/+$/, "");
}

async function pedirSync(config, estado) {
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), 10000);
  try {
    const respuesta = await fetch(`${urlSync(config.url)}/api/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ codigo: String(config.codigo || "").trim(), estado }),
      signal: controlador.signal,
    });
    if (!respuesta.ok) {
      let detalle = "";
      try {
        detalle = (await respuesta.json()).error || "";
      } catch (error) {
        detalle = "";
      }
      throw new Error(detalle || `El servidor respondió ${respuesta.status}`);
    }
    return await respuesta.json();
  } finally {
    clearTimeout(temporizador);
  }
}

function configurada(config) {
  return !!config && !!urlSync(config.url) && !!String(config.codigo || "").trim() && config.activo !== false;
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [data, setData] = useState(null);
  const [syncConfig, setSyncConfig] = useState(null);
  const [syncEstado, setSyncEstado] = useState({ estado: "inactivo", ultimaSync: null, error: null });
  const dataRef = useRef(null);
  const configRef = useRef(null);
  const sincronizando = useRef(false);

  useEffect(() => {
    let vivo = true;
    Promise.all([cargarDatos(), cargarSync()]).then(([datos, config]) => {
      if (!vivo) return;
      dataRef.current = datos;
      configRef.current = config;
      setData(datos);
      setSyncConfig(config);
    });
    return () => {
      vivo = false;
    };
  }, []);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    configRef.current = syncConfig;
  }, [syncConfig]);

  const actualizar = useCallback((fn) => {
    setData((anterior) => {
      if (!anterior) return anterior;
      const siguiente = fn(anterior);
      if (siguiente === anterior) return anterior;
      guardarDatos(siguiente);
      return siguiente;
    });
  }, []);

  const sincronizarAhora = useCallback(async (configOverride) => {
    const actual = dataRef.current;
    const config = configOverride ? { ...syncInicial, ...configOverride } : configRef.current;
    if (!actual || !configurada(config) || sincronizando.current) return;
    sincronizando.current = true;
    setSyncEstado((anterior) => ({ ...anterior, estado: "sincronizando" }));
    try {
      const remoto = await pedirSync(config, actual);
      // Se vuelve a fusionar con lo local por si hubo cambios mientras viajaba la petición.
      const fusionado = mergeEstado(dataRef.current, remoto);
      if (!iguales(fusionado, dataRef.current)) {
        dataRef.current = fusionado;
        setData(fusionado);
        guardarDatos(fusionado);
      }
      setSyncEstado({ estado: "ok", ultimaSync: Date.now(), error: null });
    } catch (error) {
      const mensaje = error && error.name === "AbortError" ? "El servidor tardó demasiado en responder" : String(error.message || error);
      setSyncEstado((anterior) => ({ estado: "error", ultimaSync: anterior.ultimaSync || null, error: mensaje }));
    } finally {
      sincronizando.current = false;
    }
  }, []);

  // Empuja cambios poco después de cada edición (con un pequeño debounce).
  useEffect(() => {
    if (!data || !configurada(syncConfig)) return undefined;
    const temporizador = setTimeout(() => sincronizarAhora(), ESPERA_TRAS_CAMBIO_MS);
    return () => clearTimeout(temporizador);
  }, [data, syncConfig, sincronizarAhora]);

  // Y jala cambios de los otros teléfonos cada pocos segundos.
  useEffect(() => {
    if (!configurada(syncConfig)) return undefined;
    sincronizarAhora();
    const intervalo = setInterval(() => sincronizarAhora(), INTERVALO_SYNC_MS);
    return () => clearInterval(intervalo);
  }, [syncConfig, sincronizarAhora]);

  const guardarConfigSync = useCallback((cambios) => {
    setSyncConfig((anterior) => {
      const siguiente = { ...syncInicial, ...anterior, ...cambios, url: urlSync(cambios.url ?? anterior?.url) };
      guardarSync(siguiente);
      return siguiente;
    });
  }, []);

  const acciones = useMemo(
    () => ({
      agregarAtleta(datos) {
        const ahora = Date.now();
        const atleta = {
          id: nuevoId("atleta"),
          nombre: "",
          telefono: "",
          categoria: "",
          mensualidad: 0,
          vencimiento: hoyISO(),
          notas: "",
          activo: true,
          createdAt: new Date(ahora).toISOString(),
          ...datos,
          updatedAt: ahora,
        };
        actualizar((d) => ({ ...d, atletas: [atleta, ...d.atletas] }));
        return atleta;
      },
      editarAtleta(id, cambios) {
        const ahora = Date.now();
        actualizar((d) => ({
          ...d,
          atletas: d.atletas.map((atleta) =>
            atleta.id === id ? { ...atleta, ...cambios, updatedAt: ahora } : atleta
          ),
        }));
      },
      eliminarAtleta(id) {
        const ahora = Date.now();
        actualizar((d) => ({
          ...d,
          atletas: d.atletas.map((atleta) =>
            atleta.id === id ? { ...atleta, deleted: true, updatedAt: ahora } : atleta
          ),
          pagos: d.pagos.map((pago) =>
            pago.atletaId === id ? { ...pago, deleted: true, updatedAt: ahora } : pago
          ),
        }));
      },
      registrarPago({ atletaId, monto, meses = 1, nota = "", fecha = hoyISO() }) {
        const ahora = Date.now();
        actualizar((d) => {
          const atleta = d.atletas.find((a) => a.id === atletaId);
          if (!atleta) return d;
          const vencimiento = nuevoVencimiento(atleta.vencimiento, fecha, meses);
          const pago = {
            id: nuevoId("pago"),
            atletaId,
            monto: Number(monto) || 0,
            meses: Number(meses) || 1,
            fecha,
            nota: String(nota || "").trim(),
            createdAt: new Date(ahora).toISOString(),
            updatedAt: ahora,
          };
          return {
            ...d,
            atletas: d.atletas.map((a) =>
              a.id === atletaId ? { ...a, vencimiento, ultimoPago: fecha, updatedAt: ahora } : a
            ),
            pagos: [pago, ...d.pagos],
          };
        });
      },
      importarRespaldo(estado) {
        actualizar((d) => mergeEstado(d, estado));
      },
      guardarAjustes(cambios) {
        const ahora = Date.now();
        actualizar((d) => ({ ...d, ajustes: { ...d.ajustes, ...cambios, updatedAt: ahora } }));
      },
      borrarDatos() {
        const ahora = Date.now();
        actualizar((d) => ({
          ...d,
          atletas: d.atletas.map((atleta) => ({ ...atleta, deleted: true, updatedAt: ahora })),
          pagos: d.pagos.map((pago) => ({ ...pago, deleted: true, updatedAt: ahora })),
        }));
      },
    }),
    [actualizar]
  );

  const visible = useMemo(() => (data ? estadoVisible(data) : null), [data]);

  // Cada cambio en atletas, pagos o ajustes recalcula los recordatorios programados.
  useEffect(() => {
    if (!visible) return;
    notificaciones.sincronizar(visible, { enabled: visible.ajustes.notificaciones !== false }).catch(() => {});
  }, [visible]);

  const valor = useMemo(
    () => ({
      data: visible,
      acciones,
      sync: {
        config: syncConfig,
        estado: syncEstado,
        sincronizarAhora,
        guardarConfig: guardarConfigSync,
      },
    }),
    [visible, acciones, syncConfig, syncEstado, sincronizarAhora, guardarConfigSync]
  );

  return <StoreContext.Provider value={valor}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const contexto = useContext(StoreContext);
  if (!contexto) throw new Error("useStore debe usarse dentro de StoreProvider");
  return contexto;
}
