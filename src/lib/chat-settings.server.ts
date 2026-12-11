// Server-only: lê a chave global que liga/desliga o atendimento do site.
// Sem linha em store_settings, o padrão é ATIVO para preservar o comportamento
// atual da loja. Em erro de leitura, também falha aberto para não derrubar o
// atendimento por causa de uma instabilidade temporária do banco.
export async function isChatEnabled(): Promise<boolean> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("store_settings")
      .select("value")
      .eq("key", "chat_enabled")
      .maybeSingle();
    if (error) {
      console.error("isChatEnabled:", error);
      return true;
    }
    return data?.value !== false;
  } catch (error) {
    console.error("isChatEnabled:", error);
    return true;
  }
}
