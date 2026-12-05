"use client";

import { createTheme } from "@mui/material/styles";
import { accessibleColors, brandColors, neutral, primaryScale, secondaryScale } from "./palette";

const HEADING_FONT = '"Roboto Slab Variable", Georgia, serif';
const BODY_FONT = '"Open Sans Variable", system-ui, -apple-system, "Segoe UI", sans-serif';
const BORDER_RADIUS_PX = 8;
const WHITE = "#ffffff";

const headingStyle = { fontFamily: HEADING_FONT, fontWeight: 600 } as const;

export const theme = createTheme({
  palette: {
    primary: {
      light: brandColors.primary,
      main: accessibleColors.primary,
      dark: primaryScale[800],
      contrastText: WHITE,
    },
    secondary: {
      light: brandColors.secondary,
      main: accessibleColors.secondary,
      dark: secondaryScale[800],
      contrastText: WHITE,
    },
    text: {
      secondary: neutral,
    },
    background: {
      default: primaryScale[50],
      paper: WHITE,
    },
  },
  typography: {
    fontFamily: BODY_FONT,
    h1: headingStyle,
    h2: headingStyle,
    h3: headingStyle,
    h4: headingStyle,
    h5: headingStyle,
    h6: headingStyle,
    button: { textTransform: "none", fontWeight: 600 },
  },
  shape: {
    borderRadius: BORDER_RADIUS_PX,
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
    },
  },
});
