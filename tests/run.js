const fs=require("fs"),assert=require("assert"),crypto=require("crypto");
const app=fs.readFileSync(__dirname+"/../app.js","utf8");
const css=fs.readFileSync(__dirname+"/../styles.css","utf8");
const html=fs.readFileSync(__dirname+"/../index.html","utf8");
const schema=fs.readFileSync(__dirname+"/../supabase/schema.sql","utf8");
const config=fs.readFileSync(__dirname+"/../config.js","utf8");

// 30 fases x 3 tarefas, biomas exatos
const phases=[...app.matchAll(/\["[^"]+","[^"]*",\[("[^"]+",?){3}\]\]/g)];
assert.strictEqual(phases.length,30,"30 fases com 3 tarefas");
for(const b of ["Planície das Vogais","Floresta das Letras","Caverna das Sílabas",
  "Rio das Palavras","Montanha das Palavras","Castelo da Celebração"])
  assert(app.includes(b),"bioma "+b);

// segredo: 80%/72 só na aba Pais
const parents=app.slice(app.indexOf("function viewParents"),app.indexOf("function viewGame"));
assert(parents.includes("80%")&&parents.includes("72"));
const outside=app.replace(parents,"");
assert(!outside.includes("80%"),"80% fora da aba Pais");
assert(!/\b72\b/.test(outside),"72 fora da aba Pais");
assert(app.includes("100%"),"meta exibida 100%");

// regras
assert(app.includes("pendingSlips().length*10"),"escorregão -10 XP");
assert(app.includes("game.xp+=2"),"+2 XP acerto de primeira");
assert(app.includes("game.score>=7"),"diamante com 7+");
assert(app.includes("phaseDone(p.n)===3"),"jogo só após 3 tarefas");
assert(app.includes('capture="environment"'),"foto pela câmera");
assert(app.includes("ArrowLeft")&&app.includes("ArrowRight")&&app.includes('"1","2","3"'),"teclado físico");
assert(app.includes("createSignedUrl"),"foto por URL assinada");
assert(app.includes("Gabriel está aqui!"),"marcador da fase atual");
assert(app.includes("Férias com o Gabriel"),"trajetória");
assert(app.includes("tesoura sem ponta"),"alerta tesoura fase 13");

// tema do Space aprovado
assert(css.includes("#fff6df"),"fundo creme");
assert(css.includes("#2e2142"),"HUD roxo");
assert(css.includes("Baloo 2")&&css.includes("Nunito"),"fontes");
assert(css.includes("width:84px;height:84px"),"blocos 84px");
for(const t of ["tex-grass","tex-wood","tex-stone","tex-sand","tex-snow","tex-obsidian"])
  assert(css.includes(t)&&app.includes(t),"textura "+t);
for(const a of ["@keyframes bob","@keyframes pop-in","@keyframes hop","@keyframes trip"])
  assert(css.includes(a),"animação "+a);
assert(app.includes("ZIGZAG=[0,26,38,26,0,-26,-38,-26]"),"zigue-zague");

// login no tema, sem revelar segredo
assert(app.includes("Acesso da família"),"tela de login");
assert(app.includes("skyHero"),"login/mapa com céu, sol, nuvens, avatar");
assert(!app.includes("signUp"),"sem cadastro público no cliente");

// foto: folha com câmera/galeria/prévia, trocar, desfazer, acompanhante
assert(app.includes("sheetCamera")&&app.includes("sheetGallery")&&app.includes("Prévia da foto"));
assert(app.includes("Trocar foto")&&app.includes("Desfazer conclusão")&&app.includes("Quem acompanhou?"));
assert(app.includes('storage.from("gabriel-fotos").remove'),"apaga objeto ao desfazer/trocar");

// escorregões: registrar, reparar, desfazer, histórico
assert(app.includes("Desfazer registro errado")&&app.includes("Missões de reparo pendentes"));
assert(app.includes("Observação"),"observação do escorregão");

// PIN: criação com confirmação, trava ao sair, bloqueio temporário
assert(app.includes("mesmos 4 números de novo")&&app.includes("gabriel-pin-lock"));
assert(app.includes("state.pinOk=false"),"trava fecha ao sair");

// jogo: histórico, trancado X/3
assert(app.includes("Suas corridas"));
assert(app.includes("/3</strong>"),"estado trancado com progresso");

// jogo lateral estilo dinossauro: pula com a letra certa, biomas mudam ao avançar
assert(app.includes("pula com a letra certa")&&app.includes("pule com o <span"),"pula clicando na letra certa");
assert(app.includes("GAME_BIOME_STEPS=[0,0,1,1,2,2,3,3,4,5]"),"bioma muda conforme avança");
for(const b of ["cacto","tronco","creeper","pedra","neve","bau"])
  assert(app.includes(`obstacle:"${b}"`),"obstáculo do bioma "+b);
assert(app.includes("drawGabriel")&&app.includes("drawObstacle")&&app.includes("gameCanvas"),"canvas 2D lateral");
assert(app.includes("game.coins")&&app.includes("drawCoin"),"moeda sobre o obstáculo");
assert(app.includes("devicePixelRatio"),"nitidez com teto");
assert(!app.includes("THREE")&&!html.includes("three"),"sem 3D");
assert(css.includes(".gamebar")&&css.includes("#gameCanvas"),"barra de progresso + canvas");

// trajetória: certificado e contadores de escorregões
assert(app.includes("Certificado da Aventura")&&app.includes("reparados"));

// fundo de cenário em cada capítulo do mapa
assert(app.includes("function biomeBg")&&app.includes("biomeBg(bi)"),"cenário por capítulo");
assert(css.includes(".biome-bg")&&css.includes(".biome>*:not(.biome-bg)"),"fundo atrás da trilha");

// cache-busting: index referencia hash do conteúdo atual
const hash=f=>crypto.createHash("sha256").update(fs.readFileSync(__dirname+"/../"+f)).digest("hex").slice(0,10);
for(const f of ["styles.css","app.js","config.js"])
  assert(html.includes(`${f}?v=${hash(f)}`),`cache-busting ${f}`);

// foto: redução antes do upload e erro com causa real
assert(app.includes("shrinkPhoto")&&app.includes("1600"),"reduz foto grande antes de enviar");
assert(app.includes("saveErrorText")&&app.includes("42501"),"erro mostra a causa");
assert(!app.includes("Confira a internet"),"sem culpar a internet sem prova");

// segurança no schema
assert(schema.includes("enable row level security"));
for(const t of ["completions","events","game_plays","app_settings"])
  assert(schema.includes(`grant select, insert, update, delete on public.${t} to authenticated`),`grant ${t}`);
assert(schema.includes("grant usage, select on all sequences"),"grant sequences");
assert(schema.includes("to authenticated"));
assert(!schema.includes("to anon"));
assert(schema.includes("'gabriel-fotos','gabriel-fotos', false"),"bucket privado");
assert(!/service_role|secret/i.test(config.replace(/NUNCA.*\n/,"")),"sem segredo no config");
console.log("OK — todos os testes passaram");

// fácil para os pais: fluxo óbvio, passos numerados, botões grandes
for(const t of ["Começar a missão de hoje","O que fazer agora","Agora é esta tarefa",
  "Tirar foto e concluir esta tarefa","Jogar agora","Senha errada ou e-mail errado",
  "Salvando a foto","Área só dos adultos","O que é?","Como recupera?",
  "Como funciona, passo a passo","gabriel-bemvindo","showPass"])
  assert(app.includes(t),"texto fácil: "+t);
for(const c of [".steps li",".bigbtn",".nextstep",".welcome","min-height:52px","min-height:64px","@keyframes celebrate"])
  assert(css.includes(c),"css fácil: "+c);

// login: campo de senha largo, botão Ver pequeno ao lado (não espremer o input)
assert(css.includes(".login-card .showpass{width:auto"),"botão Ver sem width:100% do login-card");
assert(css.includes(".passrow input{flex:1 1 auto;min-width:0;width:auto}"),"input de senha ocupa a linha");
assert(app.includes('autocomplete="email"')&&app.includes('autocomplete="current-password"'),"autocomplete login");
