import React, { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { colors, radius } from "../theme";
import { useStore } from "../store";
import { Boton, Stepper } from "../components/ui";
import * as notificaciones from "../notifications";

export function AjustesScreen() {
  const { data, acciones } = useStore();
  const [monto, setMonto] = useState(String(data.ajustes.montoSugerido ?? ""));
  const [permiso, setPermiso] = useState(null);

  useEffect(() => {
    notificaciones.permisoActual().then(setPermiso);
  }, []);

  async function cambiarNotificaciones(valor) {
    if (!valor) {
      acciones.guardarAjustes({ notificaciones: false });
      return;
    }
    const concedido = await notificaciones.pedirPermiso();
    setPermiso(concedido);
    if (!concedido) {
      Alert.alert(
        "Permiso de notificaciones",
        "RUSSAPP necesita permiso para avisarte de los vencimientos. Puedes activarlo en los ajustes del teléfono."
      );
      return;
    }
    acciones.guardarAjustes({ notificaciones: true });
  }

  function guardarMonto() {
    const valor = Number(String(monto).replace(",", "."));
    if (Number.isFinite(valor) && valor >= 0) {
      acciones.guardarAjustes({ montoSugerido: valor });
    } else {
      setMonto(String(data.ajustes.montoSugerido ?? ""));
    }
  }

  function confirmarBorrado() {
    Alert.alert(
      "Borrar todos los datos",
      "Se eliminarán todos los atletas y pagos. Esta acción no se puede deshacer.",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Borrar todo", style: "destructive", onPress: () => acciones.borrarDatos() },
      ]
    );
  }

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} showsVerticalScrollIndicator={false}>
      <Text style={estilos.titulo}>Ajustes</Text>

      <View style={estilos.card}>
        <Text style={estilos.cardTitulo}>Recordatorios</Text>
        <View style={estilos.fila}>
          <View style={{ flex: 1 }}>
            <Text style={estilos.nombre}>Notificaciones</Text>
            <Text style={estilos.desc}>Avisos de vencimiento en el teléfono</Text>
          </View>
          <Switch
            value={data.ajustes.notificaciones !== false}
            onValueChange={cambiarNotificaciones}
            trackColor={{ false: "#CBD5E1", true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>
        <View style={estilos.divisor} />
        <View style={estilos.fila}>
          <View style={{ flex: 1 }}>
            <Text style={estilos.nombre}>Avisar antes</Text>
            <Text style={estilos.desc}>Días de anticipación antes del vencimiento</Text>
          </View>
          <Stepper
            valor={Number(data.ajustes.diasAviso) || 3}
            min={1}
            max={7}
            onCambiar={(valor) => acciones.guardarAjustes({ diasAviso: valor })}
            formatear={(valor) => `${valor} d`}
          />
        </View>
        {permiso === false ? (
          <Text style={estilos.avisoPermiso}>El permiso de notificaciones está apagado en el sistema.</Text>
        ) : null}
      </View>

      <View style={estilos.card}>
        <Text style={estilos.cardTitulo}>Valores por defecto</Text>
        <View style={estilos.fila}>
          <View style={{ flex: 1 }}>
            <Text style={estilos.nombre}>Mensualidad sugerida</Text>
            <Text style={estilos.desc}>Se usa al crear una atleta nueva</Text>
          </View>
          <View style={estilos.montoBox}>
            <Text style={estilos.montoPrefijo}>$</Text>
            <TextInput
              value={monto}
              onChangeText={setMonto}
              keyboardType="decimal-pad"
              style={estilos.montoInput}
              onEndEditing={guardarMonto}
            />
          </View>
        </View>
      </View>

      <View style={estilos.card}>
        <Text style={estilos.cardTitulo}>Datos</Text>
        <Text style={estilos.desc}>
          {data.atletas.length} atletas · {data.pagos.length} pagos registrados
        </Text>
        <Text style={estilos.desc}>Todo se guarda únicamente en este teléfono.</Text>
        <Boton
          titulo="Borrar todos los datos"
          variante="peligro"
          icono="trash-outline"
          onPress={confirmarBorrado}
          estilo={{ marginTop: 6 }}
        />
      </View>

      <View style={estilos.card}>
        <Text style={estilos.cardTitulo}>Acerca de</Text>
        <Text style={estilos.nombre}>RUSSAPP · versión 1.0.0</Text>
        <Text style={estilos.desc}>Gestión de atletas y mensualidades para entrenadores de voleibol.</Text>
      </View>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1 },
  contenido: { padding: 16, paddingBottom: 28, gap: 12 },
  titulo: { fontSize: 24, fontWeight: "900", color: colors.text, letterSpacing: -0.5 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 10,
  },
  cardTitulo: { fontSize: 15, fontWeight: "900", color: colors.text },
  fila: { flexDirection: "row", alignItems: "center", gap: 10 },
  nombre: { fontSize: 13.5, fontWeight: "800", color: colors.text },
  desc: { fontSize: 12, color: colors.muted, marginTop: 1, lineHeight: 17 },
  divisor: { height: 1, backgroundColor: colors.border },
  avisoPermiso: { fontSize: 11.5, color: colors.amber, fontWeight: "700" },
  montoBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    minWidth: 92,
  },
  montoPrefijo: { fontSize: 14, fontWeight: "800", color: colors.muted, marginRight: 4 },
  montoInput: { flex: 1, fontSize: 15, fontWeight: "800", color: colors.text, paddingVertical: 8 },
});
