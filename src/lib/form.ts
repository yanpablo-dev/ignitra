/** Estado devolvido pelas server actions dos formulários. */
export type ActionState = { ok?: boolean; error?: string; message?: string } | undefined;

export function fail(error: string): ActionState {
  return { error };
}

export function zodMessage(e: { issues: { message: string }[] }): ActionState {
  return { error: e.issues[0]?.message ?? "Dados inválidos." };
}
