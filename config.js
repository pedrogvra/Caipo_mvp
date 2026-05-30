/* ============================================================
   CONFIGURAÇÃO DO SUPABASE (para uso no NAVEGADOR)
   ------------------------------------------------------------
   IMPORTANTE:
   - Arquivos .env NÃO funcionam diretamente no navegador.
   - Para um app front-end puro (sem build), use a chave PÚBLICA (anon).
   - A chave "anon" é SEGURA para o front-end DESDE QUE você ative o
     RLS (Row Level Security) nas tabelas do Supabase.
   - NUNCA coloque a chave "service_role" aqui (ela é secreta e dá
     acesso total ao banco).
   ------------------------------------------------------------
   Preencha com os valores do seu projeto:
   Painel Supabase > Project Settings > API
   ============================================================ */

const SUPABASE_CONFIG = {
  url: "https://SEU-PROJETO.supabase.co",
  anonKey: "sua_chave_anon_publica_aqui"
};

// Disponibiliza globalmente para o app.js usar
window.SUPABASE_CONFIG = SUPABASE_CONFIG;
