import { schemeTableau10 } from "d3-scale-chromatic";

export interface CategoryMeta {
  label: string;
  color: [number, number, number];
  hex: string;
}

function hexToRgb(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16)
  ];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255)
  ];
}

function rgbToHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function pickCategoryColor(index: number): {
  color: [number, number, number];
  hex: string;
} {
  if (index < schemeTableau10.length) {
    const hex = schemeTableau10[index];
    return { color: hexToRgb(hex), hex };
  }
  const hue = (index * 137.508) % 360;
  const color = hslToRgb(hue, 0.56, 0.48);
  return { color, hex: rgbToHex(color) };
}

export function buildCategoryMeta(
  categories: string[],
  labels: Record<string, string>
): Record<string, CategoryMeta> {
  const sorted = [...categories].sort();
  const meta: Record<string, CategoryMeta> = {};

  for (let i = 0; i < sorted.length; i++) {
    const cat = sorted[i];
    const { color, hex } = pickCategoryColor(i);
    meta[cat] = {
      label: labels[cat] || cat,
      color,
      hex
    };
  }

  return meta;
}
