import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, BackHandler, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { StoreProvider, useStore } from "./src/store";
import { colors } from "./src/theme";
import { TabBar } from "./src/components/TabBar";
import { AtletaForm, PagoForm } from "./src/components/Forms";
import { HomeScreen } from "./src/screens/HomeScreen";
import { AtletasScreen } from "./src/screens/AtletasScreen";
import { AtletaDetalleScreen } from "./src/screens/AtletaDetalleScreen";
import { PagosScreen } from "./src/screens/PagosScreen";
import { AjustesScreen } from "./src/screens/AjustesScreen";
import * as notificaciones from "./src/notifications";
import { resumen } from "./src/utils";

notificaciones.configurar();

function Cargando() {
  return (
    <View style={estilos.cargando}>
      <View style={estilos.logo}>
        <Text style={{ fontSize: 30 }}>🏐</Text>
      </View>
      <Text style={estilos.marca}>RUSSAPP</Text>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

function Raiz() {
  const { data, acciones } = useStore();
  const [tab, setTab] = useState("inicio");
  const [detalleId, setDetalleId] = useState(null);
  const [formAtleta, setFormAtleta] = useState(null);
  const [formPago, setFormPago] = useState(null);

  useEffect(() => {
    if (!detalleId) return undefined;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setDetalleId(null);
      return true;
    });
    return () => sub.remove();
  }, [detalleId]);

  const pendientes = useMemo(() => (data ? resumen(data).pendientes : 0), [data]);

  if (!data) return <Cargando />;

  const detalle = detalleId ? data.atletas.find((a) => a.id === detalleId) : null;
  const abrirAtleta = (id) => setFormAtleta({ atletaId: id });
  const abrirPago = (id) => setFormPago({ atletaId: id || undefined });
  const atletaEditando = formAtleta?.atletaId ? data.atletas.find((a) => a.id === formAtleta.atletaId) : null;

  return (
    <View style={estilos.app}>
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        {detalle ? (
          <AtletaDetalleScreen
            atleta={detalle}
            onVolver={() => setDetalleId(null)}
            onEditar={() => abrirAtleta(detalle.id)}
            onPagar={() => abrirPago(detalle.id)}
            onEliminar={() => {
              acciones.eliminarAtleta(detalle.id);
              setDetalleId(null);
            }}
          />
        ) : (
          <>
            <View style={{ flex: 1 }}>
              {tab === "inicio" ? (
                <HomeScreen onAbrirAtleta={setDetalleId} onPagar={abrirPago} onNueva={() => abrirAtleta()} onIrA={setTab} />
              ) : null}
              {tab === "atletas" ? <AtletasScreen onAbrirAtleta={setDetalleId} onNueva={() => abrirAtleta()} /> : null}
              {tab === "pagos" ? <PagosScreen onPagar={abrirPago} onAbrirAtleta={setDetalleId} /> : null}
              {tab === "ajustes" ? <AjustesScreen /> : null}
            </View>
            <TabBar tab={tab} onChange={setTab} pendientes={pendientes} />
          </>
        )}
      </SafeAreaView>

      <AtletaForm visible={!!formAtleta} atleta={atletaEditando} onClose={() => setFormAtleta(null)} />
      <PagoForm visible={!!formPago} atletaId={formPago?.atletaId} onClose={() => setFormPago(null)} />
      <StatusBar style="dark" />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <Raiz />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

const estilos = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.bg },
  cargando: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: colors.bg },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  marca: { fontSize: 24, fontWeight: "900", color: colors.text, letterSpacing: 1 },
});
