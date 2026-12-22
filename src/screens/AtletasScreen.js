import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius, tonos } from "../theme";
import { useStore } from "../store";
import { Avatar, Boton, Insignia, Vacio } from "../components/ui";
import { estadoMensualidad, formatFecha, formatMoney, hoyISO } from "../utils";

const FILTROS = [
  { key: "todas", label: "Todas" },
  { key: "alDia", label: "Al día" },
  { key: "porVencer", label: "Por vencer" },
  { key: "deben", label: "Deben" },
];

export function AtletasScreen({ onAbrirAtleta, onNueva }) {
  const { data } = useStore();
  const hoy = hoyISO();
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState("todas");
  const [sedeFiltro, setSedeFiltro] = useState("todas");

  const conEstado = useMemo(
    () =>
      data.atletas
        .filter((a) => a.activo !== false)
        .map((atleta) => ({
          atleta,
          estado: estadoMensualidad(atleta.vencimiento, data.ajustes.diasAviso, hoy),
        }))
        .sort((a, b) => a.estado.dias - b.estado.dias || String(a.atleta.nombre).localeCompare(String(b.atleta.nombre), "es")),
    [data, hoy]
  );

  const conteos = useMemo(
    () => ({
      todas: conEstado.length,
      alDia: conEstado.filter((x) => x.estado.key === "alDia").length,
      porVencer: conEstado.filter((x) => x.estado.key === "porVencer" || x.estado.key === "venceHoy").length,
      deben: conEstado.filter((x) => x.estado.key === "vencido").length,
    }),
    [conEstado]
  );

  const sedes = useMemo(() => {
    const base = data.ajustes.sedes || [];
    const extra = [...new Set(data.atletas.map((a) => a.sede).filter((s) => s && !base.includes(s)))];
    return [...base, ...extra];
  }, [data.ajustes.sedes, data.atletas]);

  const porSede = useMemo(() => {
    const conteo = {};
    for (const { atleta } of conEstado) {
      const clave = atleta.sede || "";
      conteo[clave] = (conteo[clave] || 0) + 1;
    }
    return conteo;
  }, [conEstado]);

  const lista = useMemo(
    () =>
      conEstado.filter(({ atleta, estado }) => {
        const texto = `${atleta.nombre} ${atleta.categoria || ""}`.toLowerCase();
        if (busqueda.trim() && !texto.includes(busqueda.trim().toLowerCase())) return false;
        if (sedeFiltro !== "todas" && (atleta.sede || "") !== sedeFiltro) return false;
        if (filtro === "alDia") return estado.key === "alDia";
        if (filtro === "porVencer") return estado.key === "porVencer" || estado.key === "venceHoy";
        if (filtro === "deben") return estado.key === "vencido";
        return true;
      }),
    [conEstado, busqueda, filtro, sedeFiltro]
  );

  return (
    <ScrollView
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={estilos.header}>
        <Text style={estilos.titulo}>Atletas</Text>
        <Boton titulo="Nueva" icono="add" pequeno onPress={onNueva} />
      </View>

      <View style={estilos.buscador}>
        <Ionicons name="search" size={17} color={colors.muted} />
        <TextInput
          placeholder="Buscar por nombre o categoría..."
          placeholderTextColor={colors.muted}
          value={busqueda}
          onChangeText={setBusqueda}
          style={estilos.buscadorInput}
        />
        {busqueda.length > 0 ? (
          <Pressable onPress={() => setBusqueda("")} hitSlop={8}>
            <Ionicons name="close-circle" size={17} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      <View style={estilos.sedes}>
        {[
          { key: "todas", label: "Todas las sedes", total: conEstado.length },
          ...sedes.map((s) => ({ key: s, label: s, total: porSede[s] || 0 })),
        ].map((s) => {
          const activo = sedeFiltro === s.key;
          return (
            <Pressable
              key={s.key}
              onPress={() => setSedeFiltro(s.key)}
              style={[estilos.sede, activo && estilos.sedeActiva]}
            >
              <Ionicons name="location-outline" size={13} color={activo ? colors.primaryDeep : colors.muted} />
              <Text style={[estilos.sedeTexto, activo && estilos.sedeTextoActivo]}>
                {s.label} · {s.total}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={estilos.filtros}>
        {FILTROS.map((f) => {
          const activo = filtro === f.key;
          return (
            <Pressable key={f.key} onPress={() => setFiltro(f.key)} style={[estilos.filtro, activo && estilos.filtroActivo]}>
              <Text style={[estilos.filtroTexto, activo && estilos.filtroTextoActivo]}>
                {f.label}
                {conteos[f.key] ? ` · ${conteos[f.key]}` : ""}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {lista.length === 0 ? (
        data.atletas.length === 0 ? (
          <Vacio icono="people-outline" titulo="Aún no hay atletas" texto="Agrega a tu primera jugadora para llevar sus mensualidades y pagos.">
            <Boton titulo="Agregar atleta" icono="add" onPress={onNueva} estilo={{ marginTop: 8 }} />
          </Vacio>
        ) : (
          <Vacio icono="search-outline" titulo="Sin resultados" texto="Prueba con otro nombre o cambia el filtro." />
        )
      ) : (
        <View style={estilos.lista}>
          {lista.map(({ atleta, estado }) => (
            <Pressable
              key={atleta.id}
              onPress={() => onAbrirAtleta(atleta.id)}
              style={({ pressed }) => [estilos.card, pressed && { opacity: 0.75 }]}
            >
              <Avatar nombre={atleta.nombre} tamano={46} />
              <View style={{ flex: 1 }}>
                <Text style={estilos.nombre} numberOfLines={1}>
                  {atleta.nombre}
                </Text>
                <Text style={estilos.sub} numberOfLines={1}>
                  {[atleta.categoria, `${formatMoney(atleta.mensualidad)}/mes`].filter(Boolean).join(" · ")}
                </Text>
                <Text style={[estilos.vence, { color: tonos[estado.tono].fg }]} numberOfLines={1}>
                  {atleta.sede ? `${atleta.sede} · ` : ""}Vence {formatFecha(atleta.vencimiento)}
                </Text>
              </View>
              <View style={estilos.derecha}>
                <Insignia texto={estado.label} tono={estado.tono} />
                <Ionicons name="chevron-forward" size={16} color={colors.muted} />
              </View>
            </Pressable>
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
  buscador: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  buscadorInput: { flex: 1, fontSize: 13.5, color: colors.text, paddingVertical: 10 },
  sedes: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  sede: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sedeActiva: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  sedeTexto: { fontSize: 12, fontWeight: "800", color: colors.muted },
  sedeTextoActivo: { color: colors.primaryDeep },
  filtros: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  filtro: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filtroActivo: { backgroundColor: colors.navy, borderColor: colors.navy },
  filtroTexto: { fontSize: 12, fontWeight: "700", color: colors.muted },
  filtroTextoActivo: { color: colors.onNavy },
  lista: { gap: 8 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  nombre: { fontSize: 14, fontWeight: "800", color: colors.text },
  sub: { fontSize: 12, color: colors.muted, marginTop: 1 },
  vence: { fontSize: 11.5, fontWeight: "700", marginTop: 3 },
  derecha: { alignItems: "flex-end", gap: 6, maxWidth: 118 },
});
