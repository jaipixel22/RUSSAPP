import React, { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "../theme";
import { diasDelMes, formatFecha, hoyISO, MESES_LARGOS, offsetLunes, parseFecha } from "../utils";

const DIAS_SEMANA = ["L", "M", "M", "J", "V", "S", "D"];

function dosDigitos(numero) {
  return String(numero).padStart(2, "0");
}

function iso(anio, mes, dia) {
  return `${anio}-${dosDigitos(mes)}-${dosDigitos(dia)}`;
}

function partes(fechaISO) {
  const ms = parseFecha(fechaISO);
  const fecha = ms == null ? new Date() : new Date(ms);
  return { anio: fecha.getUTCFullYear(), mes: fecha.getUTCMonth() + 1, dia: fecha.getUTCDate() };
}

function titulo(mes) {
  const nombre = MESES_LARGOS[Number(mes) - 1] || "";
  return `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)}`;
}

function moverMes(vista, delta) {
  const fecha = new Date(Date.UTC(vista.anio, vista.mes - 1 + delta, 1));
  return { anio: fecha.getUTCFullYear(), mes: fecha.getUTCMonth() + 1 };
}

function enRango(fecha, min, max) {
  if (min && fecha < min) return false;
  if (max && fecha > max) return false;
  return true;
}

/**
 * Campo de fecha con calendario táctil: se elige año, mes y día tocando.
 * Evita escribir fechas a mano y funciona igual en teléfono y tablet.
 */
export function SelectorFecha({
  etiqueta,
  valor,
  onChange,
  min,
  max,
  placeholder = "Elegir fecha",
  permitirLimpiar = false,
  ayuda,
}) {
  const hoy = hoyISO();
  const [abierto, setAbierto] = useState(false);
  const [modo, setModo] = useState("dias");
  const [vista, setVista] = useState(() => partes(valor || hoy));

  useEffect(() => {
    if (!abierto) return;
    setVista(partes(valor || hoy));
    setModo("dias");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto]);

  const dias = useMemo(() => {
    const total = diasDelMes(vista.anio, vista.mes);
    const celdas = Array(offsetLunes(vista.anio, vista.mes)).fill(null);
    for (let dia = 1; dia <= total; dia += 1) celdas.push(dia);
    while (celdas.length % 7 !== 0) celdas.push(null);
    return celdas;
  }, [vista.anio, vista.mes]);

  const decada = Math.floor(vista.anio / 12) * 12;
  const seleccionada = valor ? partes(valor) : null;

  function elegirDia(dia) {
    const fecha = iso(vista.anio, vista.mes, dia);
    if (!enRango(fecha, min, max)) return;
    onChange(fecha);
    setAbierto(false);
  }

  function flecha(delta) {
    if (modo === "dias") setVista((actual) => moverMes(actual, delta));
    else if (modo === "meses") setVista((actual) => ({ ...actual, anio: actual.anio + delta }));
    else setVista((actual) => ({ ...actual, anio: actual.anio + delta * 12 }));
  }

  const etiquetaCabecera =
    modo === "dias" ? `${titulo(vista.mes)} ${vista.anio}` : modo === "meses" ? String(vista.anio) : `${decada} – ${decada + 11}`;

  return (
    <View style={estilos.wrap}>
      {etiqueta ? <Text style={estilos.etiqueta}>{etiqueta}</Text> : null}

      <Pressable
        onPress={() => setAbierto((actual) => !actual)}
        style={[estilos.campo, abierto && estilos.campoAbierto]}
        accessibilityRole="button"
        accessibilityLabel={`${etiqueta || "Fecha"}: ${valor ? formatFecha(valor) : placeholder}`}
      >
        <Ionicons name="calendar-outline" size={17} color={abierto ? colors.primary : colors.muted} />
        <Text style={[estilos.campoTexto, !valor && estilos.placeholder]} numberOfLines={1}>
          {valor ? formatFecha(valor) : placeholder}
        </Text>
        {valor && permitirLimpiar ? (
          <Pressable
            onPress={() => {
              onChange("");
              setAbierto(false);
            }}
            hitSlop={10}
            accessibilityLabel="Quitar fecha"
          >
            <Ionicons name="close-circle" size={17} color={colors.muted} />
          </Pressable>
        ) : (
          <Ionicons name={abierto ? "chevron-up" : "chevron-down"} size={16} color={colors.muted} />
        )}
      </Pressable>

      {ayuda ? <Text style={estilos.ayuda}>{ayuda}</Text> : null}

      {abierto ? (
        <View style={estilos.calendario}>
          <View style={estilos.cabecera}>
            <Pressable onPress={() => flecha(-1)} hitSlop={8} style={estilos.flecha}>
              <Ionicons name="chevron-back" size={17} color={colors.text} />
            </Pressable>
            <Pressable
              onPress={() => setModo(modo === "dias" ? "meses" : modo === "meses" ? "anios" : "dias")}
              hitSlop={8}
            >
              <Text style={estilos.cabeceraTexto}>{etiquetaCabecera}</Text>
            </Pressable>
            <Pressable onPress={() => flecha(1)} hitSlop={8} style={estilos.flecha}>
              <Ionicons name="chevron-forward" size={17} color={colors.text} />
            </Pressable>
          </View>

          {modo === "dias" ? (
            <>
              <View style={estilos.semana}>
                {DIAS_SEMANA.map((dia, indice) => (
                  <Text key={`${dia}-${indice}`} style={estilos.semanaTexto}>
                    {dia}
                  </Text>
                ))}
              </View>
              <View style={estilos.grilla}>
                {dias.map((dia, indice) => {
                  if (!dia) return <View key={`vacio-${indice}`} style={estilos.celda} />;
                  const fecha = iso(vista.anio, vista.mes, dia);
                  const esHoy = fecha === hoy;
                  const esElegida =
                    !!seleccionada && seleccionada.anio === vista.anio && seleccionada.mes === vista.mes && seleccionada.dia === dia;
                  const habilitada = enRango(fecha, min, max);
                  return (
                    <Pressable
                      key={fecha}
                      onPress={() => elegirDia(dia)}
                      disabled={!habilitada}
                      style={[
                        estilos.celda,
                        esHoy && !esElegida && estilos.celdaHoy,
                        esElegida && estilos.celdaElegida,
                        !habilitada && estilos.celdaDeshabilitada,
                      ]}
                    >
                      <Text
                        style={[
                          estilos.celdaTexto,
                          esHoy && !esElegida && { color: colors.primary },
                          esElegida && estilos.celdaTextoElegida,
                          !habilitada && estilos.celdaTextoDeshabilitada,
                        ]}
                      >
                        {dia}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : modo === "meses" ? (
            <View style={estilos.grilla}>
              {MESES_LARGOS.map((nombre, indice) => {
                const mes = indice + 1;
                const activo = vista.mes === mes;
                return (
                  <Pressable
                    key={nombre}
                    onPress={() => {
                      setVista((actual) => ({ ...actual, mes }));
                      setModo("dias");
                    }}
                    style={[estilos.opcion, activo && estilos.opcionActiva]}
                  >
                    <Text style={[estilos.opcionTexto, activo && estilos.opcionTextoActiva]}>
                      {titulo(mes).slice(0, 3)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <View style={estilos.grilla}>
              {Array.from({ length: 12 }, (_, indice) => decada + indice).map((anio) => {
                const activo = vista.anio === anio;
                return (
                  <Pressable
                    key={anio}
                    onPress={() => {
                      setVista((actual) => ({ ...actual, anio }));
                      setModo("meses");
                    }}
                    style={[estilos.opcion, activo && estilos.opcionActiva]}
                  >
                    <Text style={[estilos.opcionTexto, activo && estilos.opcionTextoActiva]}>{anio}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          <View style={estilos.pie}>
            <Pressable
              onPress={() => {
                if (!enRango(hoy, min, max)) {
                  setVista(partes(hoy));
                  setModo("dias");
                  return;
                }
                onChange(hoy);
                setAbierto(false);
              }}
              hitSlop={6}
            >
              <Text style={estilos.pieAccion}>Hoy</Text>
            </Pressable>
            <Pressable onPress={() => setAbierto(false)} hitSlop={6}>
              <Text style={[estilos.pieAccion, { color: colors.muted }]}>Cerrar</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  wrap: { marginBottom: 14 },
  etiqueta: { fontSize: 12, fontWeight: "800", color: colors.text, marginBottom: 6 },
  campo: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 12,
  },
  campoAbierto: { borderColor: colors.primary, backgroundColor: colors.surface },
  campoTexto: { flex: 1, fontSize: 14, fontWeight: "600", color: colors.text },
  placeholder: { color: colors.muted, fontWeight: "500" },
  ayuda: { fontSize: 11.5, color: colors.muted, fontWeight: "600", marginTop: 5 },
  calendario: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    padding: 10,
  },
  cabecera: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  flecha: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  cabeceraTexto: { fontSize: 13.5, fontWeight: "900", color: colors.text },
  semana: { flexDirection: "row", marginBottom: 2 },
  semanaTexto: { flex: 1, textAlign: "center", fontSize: 10.5, fontWeight: "800", color: colors.muted },
  grilla: { flexDirection: "row", flexWrap: "wrap" },
  celda: {
    width: `${100 / 7}%`,
    aspectRatio: 1.35,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.sm,
  },
  celdaHoy: { borderWidth: 1.5, borderColor: colors.primary },
  celdaElegida: { backgroundColor: colors.primary },
  celdaDeshabilitada: { opacity: 0.35 },
  celdaTexto: { fontSize: 12.5, fontWeight: "700", color: colors.text },
  celdaTextoElegida: { color: colors.onPrimary, fontWeight: "900" },
  celdaTextoDeshabilitada: { color: colors.muted },
  opcion: {
    width: `${100 / 3}%`,
    paddingVertical: 11,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.sm,
  },
  opcionActiva: { backgroundColor: colors.primarySoft },
  opcionTexto: { fontSize: 12.5, fontWeight: "700", color: colors.text },
  opcionTextoActiva: { color: colors.primaryDeep, fontWeight: "900" },
  pie: { flexDirection: "row", justifyContent: "space-between", marginTop: 8, paddingHorizontal: 4 },
  pieAccion: { fontSize: 12.5, fontWeight: "800", color: colors.primary },
});
