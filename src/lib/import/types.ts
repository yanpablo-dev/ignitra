export interface ParsedTransaction {
  date: Date;
  description: string;
  amountCents: number;
  fitId?: string;
}

export interface ParseResult {
  transactions: ParsedTransaction[];
  /** Avisos de linhas ignoradas (ex.: "linha 7: valor inválido"). */
  warnings: string[];
}
