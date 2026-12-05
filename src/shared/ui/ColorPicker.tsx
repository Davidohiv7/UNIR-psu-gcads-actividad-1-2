"use client";

import CheckIcon from "@mui/icons-material/Check";
import Box from "@mui/material/Box";
import FormHelperText from "@mui/material/FormHelperText";
import FormLabel from "@mui/material/FormLabel";
import { COLOR_OPTIONS } from "@/shared/theme/palette";

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  label?: string;
  error?: string;
}

const SWATCH_SIZE_PX = 32;

/** Selector de color limitado a la paleta del sistema de diseño. */
export function ColorPicker({ value, onChange, label = "Color", error }: ColorPickerProps) {
  return (
    <Box>
      <FormLabel component="legend" sx={{ mb: 1, display: "block" }}>
        {label}
      </FormLabel>
      <Box role="radiogroup" aria-label={label} sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {COLOR_OPTIONS.map((color) => {
          const isSelected = color === value.toLowerCase();
          return (
            <Box
              key={color}
              component="button"
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={color}
              onClick={() => onChange(color)}
              sx={{
                width: SWATCH_SIZE_PX,
                height: SWATCH_SIZE_PX,
                borderRadius: "50%",
                bgcolor: color,
                border: 2,
                borderColor: isSelected ? "text.primary" : "transparent",
                outlineOffset: 2,
                color: "common.white",
                cursor: "pointer",
                display: "grid",
                placeItems: "center",
                p: 0,
              }}
            >
              {isSelected && <CheckIcon fontSize="small" />}
            </Box>
          );
        })}
      </Box>
      {error && <FormHelperText error>{error}</FormHelperText>}
    </Box>
  );
}
