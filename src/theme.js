// Paleta tomada del logo de RUSSAPP: azul marino profundo, azul cielo y blanco.
export const colors = {
  bg: "#F2F7FA",
  surface: "#FFFFFF",
  surfaceAlt: "#E6F0F6",
  text: "#0B2233",
  muted: "#5C7383",
  border: "rgba(15, 54, 87, 0.10)",
  primary: "#1E6B95",
  primarySoft: "#D9ECF6",
  primaryDeep: "#0F3657",
  onPrimary: "#FFFFFF",
  navy: "#0F3657",
  navySoft: "#1C4C6E",
  onNavy: "#F3FAFD",
  sky: "#84BCDC",
  green: "#15803D",
  greenSoft: "#DCFCE7",
  amber: "#B45309",
  amberSoft: "#FEF3C7",
  red: "#B91C1C",
  redSoft: "#FEE2E2",
  blue: "#427389",
  blueSoft: "#E1EDF3",
  violet: "#5B5BD6",
  violetSoft: "#E8E8FC",
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };

export const radius = { sm: 10, md: 14, lg: 18, xl: 24, pill: 999 };

export const sombra = {
  shadowColor: "#0F3657",
  shadowOpacity: 0.07,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};

export const tonos = {
  neutro: { fg: colors.muted, bg: colors.surfaceAlt },
  verde: { fg: colors.green, bg: colors.greenSoft },
  ambar: { fg: colors.amber, bg: colors.amberSoft },
  rojo: { fg: colors.red, bg: colors.redSoft },
  azul: { fg: colors.blue, bg: colors.blueSoft },
  naranja: { fg: colors.primaryDeep, bg: colors.primarySoft },
  violeta: { fg: colors.violet, bg: colors.violetSoft },
};
