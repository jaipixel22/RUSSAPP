export const colors = {
  bg: "#F4F5FA",
  surface: "#FFFFFF",
  surfaceAlt: "#EEF0F7",
  text: "#111827",
  muted: "#64748B",
  border: "rgba(17, 24, 39, 0.08)",
  primary: "#F25F37",
  primarySoft: "#FFE7DF",
  primaryDeep: "#C7462A",
  onPrimary: "#FFFFFF",
  navy: "#152238",
  navySoft: "#1F3556",
  onNavy: "#F8FAFC",
  green: "#15803D",
  greenSoft: "#DCFCE7",
  amber: "#B45309",
  amberSoft: "#FEF3C7",
  red: "#B91C1C",
  redSoft: "#FEE2E2",
  blue: "#1D4ED8",
  blueSoft: "#DBEAFE",
  violet: "#6D28D9",
  violetSoft: "#EDE9FE",
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };

export const radius = { sm: 10, md: 14, lg: 18, xl: 24, pill: 999 };

export const sombra = {
  shadowColor: "#0F172A",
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
