import Chip, { type ChipProps } from "@mui/material/Chip";

interface TagChipProps extends Omit<ChipProps, "label" | "color"> {
  name: string;
  color: string;
}

/** Etiqueta con su color: borde y punto de color, texto en el color normal para que se lea bien. */
export function TagChip({ name, color, sx, ...props }: TagChipProps) {
  return (
    <Chip
      label={name}
      size="small"
      variant="outlined"
      sx={[
        {
          borderColor: color,
          "&::before": {
            content: '""',
            width: 8,
            height: 8,
            borderRadius: "50%",
            bgcolor: color,
            ml: 1,
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...props}
    />
  );
}
