import React, { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius, tonos } from "../theme";
import { useStore } from "../store";
import { Avatar, Boton, SeccionTitulo } from "../components/ui";
import { CobroCard } from "../components/CobroCard";
import { estadoMensualidad, formatFecha, hoyISO, resumen, saludo } from "../utils";

function Stat({ icono, tono, valor, label }) {
  const paleta = tonos[tono] || tonos.neutro;
  return (
    <View style={estilos.stat}>
      <View style={[estilos.statIcono, { backgroundColor: paleta.bg }]}>
        <Ionicons name={icono} size={16} color={paleta.fg} />
      </View>
      <Text style={estilos.statValor}>{valor}</Text>
      <Text style={estilos.statLabel}>{label}</Text>
    </View>
  );
}

export function HomeScreen({ onAbrirAtleta, onPagar, onNueva, onIrA }) {
  const { data } = useStore();
  const hoy = hoyISO();
  const r = useMemo(() => resumen(data, hoy), [data, hoy]);
  const avisos = useMemo(
    () =>
      data.atletas
        .filter((a) => a.activo !== false)
        .map((a) => ({ atleta: a, estado: estadoMensualidad(a.vencimiento, data.ajustes.diasAviso, hoy) }))
        .filter((x) => x.estado.key !== "alDia")
        .sort((a, b) => a.estado.dias - b.estado.dias),
    [data, hoy]
  );

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} showsVerticalScrollIndicator={false}>
      <View style={estilos.hero}>
        <View style={estilos.circuloA} />
        <View style={estilos.circuloB} />
        <View style={estilos.heroFila}>
          <View style={estilos.logo}>
            <Text style={{ fontSize: 22 }}>🏐</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={estilos.marca}>RUSSAPP</Text>
            <Text style={estilos.heroSub}>{saludo()}, entrenador</Text>
          </View>
        </View>
        <View style={estilos.heroPie}>
          <View style={estilos.heroChip}>
            <Ionicons name="calendar-outline" size={13} color="rgba(248,250,252,0.8)" />
            <Text style={estilos.heroChipTexto}>{formatFecha(hoy)}</Text>
          </View>
          <View style={estilos.heroChip}>
            <Ionicons name="people-outline" size={13} color="rgba(248,250,252,0.8)" />
            <Text style={estilos.heroChipTexto}>
              {r.activos} {r.activos === 1 ? "atleta" : "atletas"}
            </Text>
          </View>
        </View>
      </View>

      <View style={estilos.grid}>
        <Stat icono="people" tono="azul" valor={r.activos} label="Atletas" />
        <Stat icono="checkmark-circle" tono="verde" valor={r.alDia} label="Al día" />
        <Stat icono="time" tono="ambar" valor={r.porVencer + r.venceHoy} label="Por vencer" />
        <Stat icono="alert-circle" tono="rojo" valor={r.vencido} label="Deben" />
      </View>

      <CobroCard cobrado={r.cobrado} esperado={r.esperado} />

      <SeccionTitulo titulo="Avisos" accion={avisos.length > 0 ? "Ver todos" : null} onAccion={() => onIrA("pagos")} />

      {avisos.length === 0 ? (
        <View style={estilos.todoBien}>
          <Text style={{ fontSize: 24 }}>🎉</Text>
          <View style={{ flex: 1 }}>
            <Text style={estilos.todoBienTitulo}>Todo al día</Text>
            <Text style={estilos.muted}>Ninguna mensualidad está por vencer.</Text>
          </View>
        </View>
      ) : (
        <View style={estilos.lista}>
          {avisos.slice(0, 5).map(({ atleta, estado }) => (
            <View key={atleta.id} style={estilos.aviso}>
              <Pressable
                onPress={() => onAbrirAtleta(atleta.id)}
                style={({ pressed }) => [estilos.avisoInfo, pressed && { opacity: 0.75 }]}
              >
                <Avatar nombre={atleta.nombre} tamano={40} />
                <View style={{ flex: 1 }}>
                  <Text style={estilos.nombre} numberOfLines={1}>
                    {atleta.nombre}
                  </Text>
                  <Text style={[estilos.avisoSub, { color: tonos[estado.tono].fg }]} numberOfLines={1}>
                    {estado.label} · vence {formatFecha(atleta.vencimiento)}
                  </Text>
                </View>
              </Pressable>
              <Boton titulo="Cobrar" variante="suave" pequeno onPress={() => onPagar(atleta.id)} />
            </View>
          ))}
        </View>
      )}

      <SeccionTitulo titulo="Acciones rápidas" />
      <View style={estilos.acciones}>
        <Boton titulo="Nueva atleta" icono="add" onPress={onNueva} estilo={{ flex: 1 }} />
        <Boton titulo="Registrar pago" icono="cash-outline" variante="claro" onPress={() => onPagar()} estilo={{ flex: 1 }} />
      </View>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1 },
  contenido: { padding: 16, paddingBottom: 28, gap: 12 },
  hero: { backgroundColor: colors.navy, borderRadius: radius.xl, padding: 18, overflow: "hidden", gap: 16 },
  circuloA: { position: "absolute", width: 170, height: 170, borderRadius: 85, backgroundColor: "rgba(255,255,255,0.05)", top: -80, right: -40 },
  circuloB: { position: "absolute", width: 110, height: 110, borderRadius: 55, backgroundColor: "rgba(242,95,55,0.18)", bottom: -50, left: -20 },
  heroFila: { flexDirection: "row", alignItems: "center", gap: 12 },
  logo: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  marca: { color: "#FFFFFF", fontSize: 21, fontWeight: "900", letterSpacing: 0.5 },
  heroSub: { color: "rgba(248,250,252,0.7)", fontSize: 12.5, fontWeight: "600", marginTop: 1 },
  heroPie: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  heroChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  heroChipTexto: { color: "rgba(248,250,252,0.85)", fontSize: 11.5, fontWeight: "700" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  stat: {
    flexGrow: 1,
    flexBasis: "44%",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 2,
  },
  statIcono: { width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  statValor: { fontSize: 24, fontWeight: "900", color: colors.text },
  statLabel: { fontSize: 11.5, fontWeight: "700", color: colors.muted },
  todoBien: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  todoBienTitulo: { fontSize: 14, fontWeight: "800", color: colors.text },
  muted: { fontSize: 12.5, color: colors.muted, marginTop: 1 },
  lista: { gap: 8 },
  aviso: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
  },
  avisoInfo: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  nombre: { fontSize: 13.5, fontWeight: "800", color: colors.text },
  avisoSub: { fontSize: 11.5, fontWeight: "700", marginTop: 1 },
  acciones: { flexDirection: "row", gap: 10 },
});
