import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius, tonos } from "../theme";
import { useStore } from "../store";
import { Avatar, Boton, Vacio } from "../components/ui";
import { CobroCard } from "../components/CobroCard";
import { estadoMensualidad, formatFecha, formatMoney, hoyISO, mesDe, nombreMes, resumen } from "../utils";

export function PagosScreen({ onPagar, onAbrirAtleta }) {
  const { data } = useStore();
  const hoy = hoyISO();
  const r = useMemo(() => resumen(data, hoy), [data, hoy]);
  const [vista, setVista] = useState("pendientes");

  const pendientes = useMemo(
    () =>
      data.atletas
        .filter((a) => a.activo !== false)
        .map((atleta) => ({
          atleta,
          estado: estadoMensualidad(atleta.vencimiento, data.ajustes.diasAviso, hoy),
        }))
        .filter((x) => x.estado.key !== "alDia")
        .sort((a, b) => a.estado.dias - b.estado.dias),
    [data, hoy]
  );

  const historial = useMemo(
    () =>
      data.pagos
        .slice()
        .sort(
          (a, b) =>
            String(b.fecha).localeCompare(String(a.fecha)) ||
            String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
        ),
    [data.pagos]
  );

  const grupos = useMemo(() => {
    const mapa = new Map();
    for (const pago of historial) {
      const mes = mesDe(pago.fecha);
      if (!mapa.has(mes)) mapa.set(mes, []);
      mapa.get(mes).push(pago);
    }
    return [...mapa.entries()].map(([mes, pagos]) => ({
      mes,
      pagos,
      total: pagos.reduce((suma, pago) => suma + (Number(pago.monto) || 0), 0),
    }));
  }, [historial]);

  const nombreDe = (id) => data.atletas.find((a) => a.id === id)?.nombre || "Atleta eliminada";

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} showsVerticalScrollIndicator={false}>
      <View style={estilos.header}>
        <Text style={estilos.titulo}>Pagos</Text>
        <Boton titulo="Registrar" icono="add" pequeno onPress={() => onPagar()} />
      </View>

      <CobroCard cobrado={r.cobrado} esperado={r.esperado} />

      <View style={estilos.segmento}>
        {[
          ["pendientes", `Pendientes (${pendientes.length})`],
          ["historial", `Historial (${historial.length})`],
        ].map(([key, label]) => {
          const activo = vista === key;
          return (
            <Pressable key={key} onPress={() => setVista(key)} style={[estilos.segBoton, activo && estilos.segActivo]}>
              <Text style={[estilos.segTexto, activo && estilos.segTextoActivo]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {vista === "pendientes" ? (
        pendientes.length === 0 ? (
          <Vacio icono="checkmark-done-outline" titulo="Nada pendiente" texto="Todas las mensualidades están al día." />
        ) : (
          <View style={{ gap: 8 }}>
            {pendientes.map(({ atleta, estado }) => (
              <View key={atleta.id} style={estilos.fila}>
                <Pressable onPress={() => onAbrirAtleta(atleta.id)} style={estilos.filaInfo}>
                  <Avatar nombre={atleta.nombre} tamano={42} />
                  <View style={{ flex: 1 }}>
                    <Text style={estilos.nombre} numberOfLines={1}>
                      {atleta.nombre}
                    </Text>
                    <Text style={[estilos.sub, { color: tonos[estado.tono].fg }]} numberOfLines={1}>
                      {estado.label} · vence {formatFecha(atleta.vencimiento)}
                    </Text>
                  </View>
                </Pressable>
                <View style={{ alignItems: "flex-end", gap: 4 }}>
                  <Text style={estilos.monto}>{formatMoney(atleta.mensualidad)}</Text>
                  <Pressable onPress={() => onPagar(atleta.id)} style={estilos.cobrar}>
                    <Text style={estilos.cobrarTexto}>Cobrar</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )
      ) : grupos.length === 0 ? (
        <Vacio icono="receipt-outline" titulo="Todavía no hay pagos" texto="Cuando registres el primer pago aparecerá aquí el historial." />
      ) : (
        <View style={{ gap: 14 }}>
          {grupos.map((grupo) => (
            <View key={grupo.mes} style={{ gap: 8 }}>
              <View style={estilos.mesHeader}>
                <Text style={estilos.mesTitulo}>{nombreMes(grupo.mes)}</Text>
                <Text style={estilos.mesTotal}>{formatMoney(grupo.total)}</Text>
              </View>
              <View style={estilos.grupo}>
                {grupo.pagos.map((pago, indice) => (
                  <Pressable
                    key={pago.id}
                    onPress={() => onAbrirAtleta(pago.atletaId)}
                    style={[estilos.pagoFila, indice < grupo.pagos.length - 1 && estilos.pagoFilaBorde]}
                  >
                    <View style={estilos.pagoIcono}>
                      <Ionicons name="cash-outline" size={15} color={colors.green} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={estilos.nombre} numberOfLines={1}>
                        {nombreDe(pago.atletaId)}
                      </Text>
                      <Text style={estilos.sub} numberOfLines={1}>
                        {formatFecha(pago.fecha)}
                        {Number(pago.meses) > 1 ? ` · ${pago.meses} meses` : ""}
                        {pago.nota ? ` · ${pago.nota}` : ""}
                      </Text>
                    </View>
                    <Text style={estilos.monto}>{formatMoney(pago.monto)}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1 },
  contenido: { padding: 16, paddingBottom: 28, gap: 12 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  titulo: { fontSize: 24, fontWeight: "900", color: colors.text, letterSpacing: -0.5 },
  segmento: { flexDirection: "row", backgroundColor: colors.surfaceAlt, padding: 4, borderRadius: radius.md, gap: 4 },
  segBoton: { flex: 1, alignItems: "center", paddingVertical: 9, borderRadius: radius.sm },
  segActivo: { backgroundColor: colors.surface },
  segTexto: { fontSize: 12.5, fontWeight: "700", color: colors.muted },
  segTextoActivo: { color: colors.text, fontWeight: "800" },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  filaInfo: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  nombre: { fontSize: 13.5, fontWeight: "800", color: colors.text },
  sub: { fontSize: 11.5, color: colors.muted, marginTop: 1 },
  monto: { fontSize: 13.5, fontWeight: "800", color: colors.text },
  cobrar: { backgroundColor: colors.primarySoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  cobrarTexto: { fontSize: 11, fontWeight: "800", color: colors.primaryDeep },
  mesHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 2 },
  mesTitulo: { fontSize: 13, fontWeight: "800", color: colors.text },
  mesTotal: { fontSize: 12.5, fontWeight: "800", color: colors.green },
  grupo: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  pagoFila: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12 },
  pagoFilaBorde: { borderBottomWidth: 1, borderBottomColor: colors.border },
  pagoIcono: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
});
