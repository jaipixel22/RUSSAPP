import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { hoyISO, nuevoId, nuevoVencimiento } from "./utils";
import * as notificaciones from "./notifications";

const CLAVE = "russapp:datos:v1";

export const datosIniciales = {
  version: 1,
  atletas: [],
  pagos: [],
  ajustes: { diasAviso: 3, montoSugerido: 20, notificaciones: true },
};

function normalizar(data) {
  const base = datosIniciales;
  const valor = data && typeof data === "object" ? data : {};
  return {
    version: 1,
    atletas: Array.isArray(valor.atletas) ? valor.atletas : [],
    pagos: Array.isArray(valor.pagos) ? valor.pagos : [],
    ajustes: { ...base.ajustes, ...(valor.ajustes || {}) },
  };
}

async function cargar() {
  try {
    const crudo = await AsyncStorage.getItem(CLAVE);
    if (!crudo) return datosIniciales;
    return normalizar(JSON.parse(crudo));
  } catch (error) {
    return datosIniciales;
  }
}

async function guardar(data) {
  try {
    await AsyncStorage.setItem(CLAVE, JSON.stringify(data));
  } catch (error) {
    // Sin almacenamiento disponible seguimos en memoria.
  }
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    let vivo = true;
    cargar().then((datos) => {
      if (vivo) setData(datos);
    });
    return () => {
      vivo = false;
    };
  }, []);

  const actualizar = useCallback((fn) => {
    setData((anterior) => {
      if (!anterior) return anterior;
      const siguiente = fn(anterior);
      if (siguiente === anterior) return anterior;
      guardar(siguiente);
      return siguiente;
    });
  }, []);

  const acciones = useMemo(
    () => ({
      agregarAtleta(datos) {
        const atleta = {
          id: nuevoId("atleta"),
          nombre: "",
          telefono: "",
          categoria: "",
          mensualidad: 0,
          vencimiento: hoyISO(),
          notas: "",
          activo: true,
          createdAt: new Date().toISOString(),
          ...datos,
        };
        actualizar((d) => ({ ...d, atletas: [atleta, ...d.atletas] }));
        return atleta;
      },
      editarAtleta(id, cambios) {
        actualizar((d) => ({
          ...d,
          atletas: d.atletas.map((atleta) => (atleta.id === id ? { ...atleta, ...cambios } : atleta)),
        }));
      },
      eliminarAtleta(id) {
        actualizar((d) => ({
          ...d,
          atletas: d.atletas.filter((atleta) => atleta.id !== id),
          pagos: d.pagos.filter((pago) => p.atletaId !== id),
        }));
      },
      registrarPago({ atletaId, monto, meses = 1, nota = "", fecha = hoyISO() }) {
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
            createdAt: new Date().toISOString(),
          };
          return {
            ...d,
            atletas: d.atletas.map((a) => (a.id === atletaId ? { ...a, vencimiento, ultimoPago: fecha } : a)),
            pagos: [pago, ...d.pagos],
          };
        });
      },
      guardarAjustes(cambios) {
        actualizar((d) => ({ ...d, ajustes: { ...d.ajustes, ...cambios } }));
      },
      borrarDatos() {
        actualizar((d) => ({ ...d, atletas: [], pagos: [] }));
      },
    }),
    [actualizar]
  );

  // Cada cambio en atletas, pagos o ajustes recalcula los recordatorios programados.
  useEffect(() => {
    if (!data) return;
    notificaciones.sincronizar(data, { enabled: data.ajustes.notificaciones !== false }).catch(() => {});
  }, [data]);

  const valor = useMemo(() => ({ data, acciones }), [data, acciones]);

  return <StoreContext.Provider value={valor}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const contexto = useContext(StoreContext);
  if (!contexto) throw new Error("useStore debe usarse dentro de StoreProvider");
  return contexto;
}
