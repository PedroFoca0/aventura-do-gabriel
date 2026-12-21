-- Correção 2026-12-21: faltavam os grants da Data API.
-- Rodar inteiro no SQL Editor do projeto Gabriel (ref jykxpybjalocxsbtkuul).
-- Sem isto, salvar foto/progresso falha com 42501 "permission denied",
-- mesmo logado e com RLS correta. Só authenticated; anon sem acesso.
grant select, insert, update, delete on public.completions to authenticated;
grant select, insert, update, delete on public.events to authenticated;
grant select, insert, update, delete on public.game_plays to authenticated;
grant select, insert, update, delete on public.app_settings to authenticated;
grant usage, select on all sequences in schema public to authenticated;
