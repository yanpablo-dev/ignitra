import { parseCsv } from "./csv";
import { parseOfx } from "./ofx";
import type { ParseResult } from "./types";

export type ImportFormat = "OFX" | "CSV";

export function detectFormat(fileName: string, content: string): ImportFormat {
  if (/\.(ofx|qfx)$/i.test(fileName) || /<OFX>/i.test(content)) return "OFX";
  return "CSV";
}

export function parseStatement(fileName: string, content: string): ParseResult & { format: ImportFormat } {
  const format = detectFormat(fileName, content);
  const result = format === "OFX" ? parseOfx(content) : parseCsv(content);
  return { ...result, format };
}

export * from "./types";
