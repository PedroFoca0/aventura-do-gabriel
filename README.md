# A Aventura do Gabriel — site com login dos pais

Site estático (GitHub Pages) + Supabase privado (Auth + tabelas com RLS + bucket privado de fotos).
Sem login, o visitante só vê a tela de entrar. Fotos só abrem autenticado, por URL assinada.

## Para publicar (Pedro)
1. Criar no GitHub o repositório público **aventura-do-gabriel** e selecionar ele para o Muse
   (o GitHub App do Muse não cria repositório — erro 403, como nas vezes anteriores).
2. Criar no Supabase um projeto novo (ex.: **Gabriel**, região São Paulo), definindo a senha do
   banco direto na tela — nunca mandar senha no chat.
3. No Supabase, abrir **SQL Editor**, colar todo o `supabase/schema.sql` e rodar.
4. Em **Authentication > Providers > Email**, desligar o cadastro público
   ("Allow new users to sign up").
5. Em **Authentication > Users**, criar o usuário dos pais (e-mail + senha definidos na tela).
   Pode ser um login compartilhado para Júlio e Adriana, ou um para cada.
6. Passar para o Muse só a **Project URL** e a **chave publishable/anon**
   (Project Settings > API) para preencher o `config.js` e publicar no GitHub Pages.
   Nunca passar service_role/secret key nem senha do banco.
7. Abrir o site, entrar com o login dos pais e criar o PIN de 4 números na primeira
   abertura de Pais/Escorregões. Quem abrir primeiro cria o PIN — combinem antes.

## Regras
- 30 fases, 3 tarefas por dia; tarefa só conclui com foto juntos.
- Fotos e progresso formam a trajetória final "Férias com o Gabriel".
- Escorregão: -10 XP e -1 diamante, sem apagar tarefas/fotos; reparo devolve.
- Presente: para o Gabriel a meta exibida é 100%; o marco real só aparece na aba Pais (PIN).
- Jogo Corrida das Letras 3D: libera após as 3 tarefas do dia, 1 rodada por dia completo,
  +2 XP por acerto de primeira, +1 diamante com 7+ acertos. Teclado: setas/A/D, espaço/Enter, 1/2/3.

## Teste local
`node tests/run.js` e abrir `index.html?demo=1` (demonstração local, dados só no navegador).
Sem `?demo=1` e sem config preenchido, o site mostra apenas "em preparação".
