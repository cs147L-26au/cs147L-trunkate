export const colors = {
  background: "#F8F4EE",
  surface: "#FFFFFF",
  primary: "#4B3FAE",
  primarySoft: "#8B7FD6",
  lavender: "#DAD4F6",
  lavenderDeep: "#A99BEA",
  heading: "#2A2160",
  text: "#1C1A2E",
  muted: "#6B6878",
  border: "#ECE6DC",
  // Darker green and gold so checks, progress and "missed" marks meet WCAG contrast
  // (green 5.2:1 on white for text; gold 3.7:1 for icons and outlines).
  green: "#277A56",
  greenSoft: "#E3F1EA", // tint for "partly done" and success banners
  gold: "#B07A16",
  goldSoft: "#FBEFD9", // tint for "moved" and warnings
  danger: "#C2413A",
  dangerSoft: "#FBE8E6", // tint for overdue callouts
};

// Corner rounding, used everywhere so shapes match:
// lg = panels (cards, grouped lists, banners, sheets), md = controls (buttons, inputs,
// icon tiles), pill = anything round (circles, pills, dots, progress bars).
export const radius = {
  md: 16,
  lg: 24,
  pill: 999,
};

export const shadow = {
  shadowColor: "#2A2160",
  shadowOpacity: 0.06,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};

// Font weights (system font), kept on the light side. Use these instead of numbers.
export const weight = {
  light: "300", // body text, hints, details, inputs
  regular: "400", // labels, captions
  medium: "500", // emphasis
  semibold: "600", // card titles, buttons
  bold: "700", // page headings
} as const;
