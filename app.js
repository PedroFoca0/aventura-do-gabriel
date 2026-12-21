"use strict";
const BIOMES=["Planície das Vogais","Floresta das Letras","Caverna das Sílabas","Rio das Palavras","Montanha das Palavras","Castelo da Celebração"];
const PHASES=[
["Caça às Vogais","A E I O U",["Pinte as vogais","Trace as vogais","Ligue a vogal à palavra"]],
["Começa com A","A",["Pinte quem começa com A","Circule o A","Trace o A"]],
["E ou I?","E I",["Complete com E ou I","Pinte E e I","Trace E e I"]],
["Labirinto O e U","O U",["Siga só O e U","Complete com O ou U","Trace O e U"]],
["Caminhos Divertidos","A E I O U",["Siga os caminhos","Contorne as formas","Seu caminho"]],
["Letra B","B",["Pinte a sílaba inicial","Caça ao B","Trace o B"]],
["Sílabas com B","BA BE BI BO BU",["Complete com a sílaba","Leia as sílabas","Copie uma palavra"]],
["Letra M","M",["Leia e pinte o M","Caça ao M","Trace o M"]],
["Sílabas com M","MA ME MI MO MU",["Ligue a sílaba à palavra","Complete com a sílaba","Leia as sílabas"]],
["Contando de 1 a 5","1 2 3 4 5",["Conte e circule","Trace os números","Desenhe a quantidade"]],
["Letra P","P",["Pinte quem começa com P","Ligue palavra e palavra","Trace o P"]],
["Sílabas com P","PA PE PI PO PU",["Complete com a sílaba","Leia as sílabas","Copie e desenhe"]],
["Contornos e Recorte","formas",["Trace os contornos","Recorte nas linhas","Monte a cena"]],
["Letra T","T",["Circule todos os T","Caça ao T","Trace o T"]],
["Sílabas com T","TA TE TI TO TU",["Escolha a sílaba certa","Leia as sílabas","Copie uma palavra"]],
["Contando de 6 a 10","6 7 8 9 10",["Conte e circule","Complete a sequência","Trace os números"]],
["Letra L","L",["Leia e pinte o L","Caça ao L","Trace o L"]],
["Sílabas com L","LA LE LI LO LU",["Complete com a sílaba","Monte palavras","Leia as sílabas"]],
["Leia e Ligue","palavras",["Leia e ligue","Circule a palavra igual","Copie uma palavra"]],
["Ache as Diferenças","atenção",["Ache as diferenças","Pinte igual","Desenhe a cena"]],
["Letra S","S",["Leia e pinte o S","Caça ao S","Trace o S"]],
["Sílabas com S","SA SE SI SO SU",["Complete com a sílaba","Leia as sílabas","Copie uma palavra"]],
["Letra C","C",["Leia e pinte o C","Caça ao C","Trace o C"]],
["Complete as Palavras","CA CE CI CO CU",["Complete as palavras","Leia as palavras","Copie uma palavra"]],
["Mais, Menos ou Igual?","números",["Conte e compare","Circule o maior","Desenhe igual"]],
["Palavras que Rimam","rimas",["Ligue as rimas","Leia as palavras","Desenhe a rima"]],
["Trace as Letras","A B C M P T L S",["Trace as letras","Circule as letras","Escreva seu nome"]],
["Frases Curtinhas","frases",["Leia a frase","Complete a frase","Copie a frase"]],
["Bingo de Letras","letras",["Bingo de letras","Leia as letras","Pinte o bingo"]],
["Dia de Celebrar","GABRIEL",["Leia seu nome","Desenhe a aventura","Foto da celebração"]]
].map((p,i)=>({n:i+1,title:p[0],focus:p[1],tasks:p[2],biome:BIOMES[Math.floor(i/5)]}));

const cfg=window.GABRIEL_CONFIG||{};
const DEMO=new URLSearchParams(location.search).has("demo");
const configured=!!(cfg.SUPABASE_URL&&cfg.SUPABASE_ANON_KEY);
const sb=(!DEMO&&configured&&window.supabase)?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
const app=document.getElementById("app");
let state={user:null,completions:[],events:[],plays:[],pinHash:null,tab:"mapa",phase:null,pinOk:false,photoUrls:{},msg:""};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const doneCount=()=>state.completions.length;
const phaseDone=n=>state.completions.filter(c=>c.phase===n).length;
const currentPhase=()=>{for(let n=1;n<=30;n++)if(phaseDone(n)<3)return n;return 30};
const slips=()=>state.events.filter(e=>e.kind==="slip");
const repairedIds=()=>new Set(state.events.filter(e=>e.kind==="repair").map(e=>e.slip_id));
const pendingSlips=()=>slips().filter(s=>!repairedIds().has(s.id));
function totals(){
  let xp=doneCount()*10+state.plays.reduce((a,p)=>a+(p.xp_earned||0),0)-pendingSlips().length*10;
  let diamonds=PHASES.filter(p=>phaseDone(p.n)===3).length+state.plays.filter(p=>p.diamond_earned).length-pendingSlips().length;
  return{xp:Math.max(0,xp),diamonds:Math.max(0,diamonds)};
}
async function sha(t){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("gabriel:"+t));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}

// ---------- dados ----------
const demoStore={
  load(){try{return JSON.parse(localStorage.getItem("gabriel-demo"))||{completions:[],events:[],plays:[],pinHash:null}}catch{return{completions:[],events:[],plays:[],pinHash:null}}},
  save(d){localStorage.setItem("gabriel-demo",JSON.stringify(d))}
};
async function loadAll(){
  if(DEMO){Object.assign(state,demoStore.load());return}
  const [c,e,p,s]=await Promise.all([
    sb.from("completions").select("*").order("phase").order("task"),
    sb.from("events").select("*").order("created_at"),
    sb.from("game_plays").select("*").order("phase"),
    sb.from("app_settings").select("pin_hash").eq("id",1).single()
  ]);
  if(c.error)throw c.error; if(e.error)throw e.error; if(p.error)throw p.error;
  state.completions=c.data;state.events=e.data;state.plays=p.data;state.pinHash=s.data?.pin_hash||null;
  state.photoUrls={};
  for(const comp of state.completions){
    const {data}=await sb.storage.from("gabriel-fotos").createSignedUrl(comp.photo_path,3600);
    if(data?.signedUrl)state.photoUrls[comp.id]=data.signedUrl;
  }
}
function demoSave(){demoStore.save({completions:state.completions,events:state.events,plays:state.plays,pinHash:state.pinHash})}

// ---------- telas ----------
function render(){
  if(!DEMO&&!configured){app.innerHTML=`<div class="wrap"><section class="hero"><div class="blocks">🟩🟫⬛</div><h1>A Aventura do Gabriel</h1><p>Site em preparação. Volte em breve!</p></section></div>`;return}
  if(!state.user){renderLogin();return}
  const t=totals(),done=doneCount();
  let body="";
  if(state.tab==="mapa")body=viewMap();
  else if(state.tab==="fase")body=viewPhase(state.phase||currentPhase());
  else if(state.tab==="jogo")body=viewGame();
  else if(state.tab==="trajetoria")body=viewTrajectory();
  else if(state.tab==="escorregoes")body=state.pinOk?viewSlips():viewPin("escorregoes");
  else if(state.tab==="pais")body=state.pinOk?viewParents():viewPin("pais");
  const hearts="❤️".repeat(5);
  app.innerHTML=`<header class="hudbar"><span class="hearts">${hearts}</span><span class="lvl">Nível ${Math.floor(t.xp/100)+1}</span><span class="xptxt">${t.xp} XP</span><span class="xpbar"><i style="width:${t.xp%100}%"></i></span><span class="dia">💎 ${t.diamonds}</span><span class="star">⭐ ${done}/90</span></header>
  <div class="wrap ${state.tab==="jogo"?"wide":""}">
    ${state.tab==="mapa"?`<section class="hero"><div class="sun"></div><div class="cloud c1"></div><div class="cloud c2"></div>
    <p class="hero-sub">Júlio, Adriana e</p><h1>A Aventura do Gabriel</h1>
    <p>30 fases de letrinhas nas férias — uma missão curtinha por dia, sempre juntos.</p>
    <div class="avatar" aria-hidden="true"><i class="hair"></i><i class="face"></i><i class="shirt"></i><i class="pants"></i></div>
    <div class="hud"><span class="pill">📅 ${PHASES.filter(p=>phaseDone(p.n)===3).length}/30 dias</span><span class="pill">⭐ ${done}/90 tarefas</span><span class="pill">📸 ${done} fotos</span></div>
    <div class="grass"></div></section>`:""}
    ${state.msg?`<p class="ok toast">${esc(state.msg)}</p>`:""}
    ${body}
    ${state.tab==="mapa"?`<p class="muted center">Sem pressa e sem nota: pular um dia não estraga nada. É só continuar de onde pararam, no ritmo do Gabriel.</p>`:""}
    </div>
    <nav class="tabs">${[["mapa","🗺️ Mapa"],["jogo","🏃 Jogo"+(PHASES.some(p=>phaseDone(p.n)===3&&!state.plays.some(pl=>pl.phase===p.n))?' <em class="badge">!</em>':' 🔒')],["trajetoria","📸 Trajetória"],["escorregoes","🪨 Escorregões 🔒"],["pais","👨‍👩‍👦 Pais 🔒"]].map(([k,l])=>`<button class="${state.tab===k||(k==="mapa"&&state.tab==="fase")?"on":""}" data-tab="${k}">${l}</button>`).join("")}</nav>`;
  app.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{state.tab=b.dataset.tab;state.msg="";if(!["pais","escorregoes"].includes(state.tab))state.pinOk=false;render()});
  bind();
}
function renderLogin(){
  app.innerHTML=`<div class="wrap"><section class="hero login"><div class="blocks">🟩🟫💎</div><h1>A Aventura do Gabriel</h1>
  <p>Área da família. Entre com o login dos pais.</p>
  <form id="loginForm"><label>E-mail</label><input name="email" type="email" required autocomplete="username">
  <label>Senha</label><input name="password" type="password" required autocomplete="current-password">
  <p class="err" id="loginErr"></p><button style="width:100%">${DEMO?"Entrar (demonstração local)":"Entrar"}</button></form></section></div>`;
  document.getElementById("loginForm").onsubmit=async ev=>{
    ev.preventDefault();const f=new FormData(ev.target);
    try{
      if(DEMO){state.user={email:f.get("email")}}
      else{const {data,error}=await sb.auth.signInWithPassword({email:f.get("email"),password:f.get("password")});if(error)throw error;state.user=data.user}
      await loadAll();render();
    }catch(e){document.getElementById("loginErr").textContent="Não consegui entrar. Confira e-mail e senha."}
  };
}
function viewMap(){
  const cur=currentPhase(),done=doneCount();
  const unlocked=PHASES.filter(p=>phaseDone(p.n)===3&&!state.plays.some(pl=>pl.phase===p.n));
  return `<button class="mission" data-phase="${cur}">▶ Missão de hoje · Fase ${cur} de 30<br><strong>${esc(PHASES[cur-1].title)}</strong><small>${phaseDone(cur)}/3 tarefas feitas · 10 a 15 minutinhos</small></button>
  <p class="center">Façam a atividade na folha ou falando, fora da tela. Depois voltem aqui, tirem a foto juntos e marquem a tarefa!</p>
  <button class="${unlocked.length?"gamebtn":"gamebtn locked"}" data-goto="jogo">${unlocked.length?"🏃 Jogo liberado!":"🔒 Corrida das Letras — Complete as 3 tarefas do dia com foto para liberar uma rodada do jogo."}</button>
  <section class="card present"><h2>🎁 Presente ao completar 100%!</h2>
  <p>Se o Gabriel completar 100% da aventura — todas as 90 tarefas — ele ganha um presente!</p>
  <div class="bar"><i style="width:${done/90*100}%"></i><span class="giftmark">🎁</span></div>
  <p class="muted">0 tarefas <span style="float:right">100% · 90 tarefas</span></p>
  <p><strong>${done===90?"Presente desbloqueado! Hora de entregar o presente!":`Faltam ${90-done} tarefas para completar 100% (${done}/90)`}</strong> <span class="pill">${Math.round(done/90*100)}%</span></p></section>
  ${BIOMES.map((b,bi)=>`<section class="biome b${bi}"><h3>${esc(b)}</h3><div class="trail">${PHASES.slice(bi*5,bi*5+5).map((p,i)=>{
    const d=phaseDone(p.n),cls=d===3?"done":p.n===cur?"current":d>0?"partial":"locked";
    const comp=state.completions.find(c=>c.phase===p.n);
    const url=comp&&d===3?(DEMO?comp.photo_path:state.photoUrls[comp.id]):"";
    return `<div class="node ${i%2?"right":"left"}"><button class="phase ${cls}" data-phase="${p.n}" ${url?`style="background-image:url(${esc(url)})"`:""}><span class="pnum">${d===3?"💎":p.n===cur?"🧒":d>0?d+"/3":"🔒"}</span></button>
    <div class="plabel"><strong>Fase ${p.n}</strong><small>${esc(p.title)}</small>${p.n===cur?'<em class="here">Gabriel está aqui!</em>':""}</div></div>`}).join("")}</div></section>`).join("")}`;
}
function viewPhase(n){
  const p=PHASES[n-1];
  return `<section class="card"><button data-back>← Voltar ao mapa</button><div class="phasehead"><p>FASE ${n} DE 30 · ${esc(p.focus)}</p><h2>${esc(p.title)}</h2></div><p>🧒 Um adulto lê em voz alta, o Gabriel faz na folha ou falando, e depois vocês tiram a foto juntos para marcar.</p><div class="segs">${[0,1,2].map(i=>`<i class="${phaseDone(n)>i?"on":""}"></i>`).join("")}</div><p class="muted">${phaseDone(n)}/3</p>${n===13?'<p class="warn">✂️ Recorte só com tesoura sem ponta e um adulto ao lado.</p>':""}
  ${p.tasks.map((task,i)=>{
    const comp=state.completions.find(c=>c.phase===n&&c.task===i+1);
    const url=comp?(DEMO?comp.photo_path:state.photoUrls[comp.id]):"";
    return `<div class="task"><div style="flex:1"><strong>${i+1}. ${esc(task)}</strong>
    ${comp?`<p class="ok">✅ Feita com ${esc(comp.accompanied_by)} em ${new Date(comp.created_at).toLocaleDateString("pt-BR")}</p>`
    :`<p>Faça a tarefa no papel e tirem uma <strong>foto juntos</strong> para concluir.</p>
      <label>Quem fez junto? <select id="who-${i}"><option>Júlio</option><option>Adriana</option><option>Júlio e Adriana</option></select></label>
      <p><input type="file" id="photo-${i}" accept="image/*" capture="environment"></p>
      <button data-complete="${i}">📸 Tirar foto juntos e concluir</button>`}
    </div>${url?`<img src="${esc(url)}" alt="Foto da tarefa ${i+1} da fase ${n}">`:""}</div>`}).join("")}
  ${phaseDone(n)===3?`<p class="ok banner">Fase completa! Vocês ganharam 1 diamante. 💎</p><button class="gamebtn" data-goto="jogo">🏃 Jogar a Corrida das Letras</button>`:""}
  </section>`;
}
function viewTrajectory(){
  const photos=[...state.completions].sort((a,b)=>a.phase-b.phase||a.task-b.task);
  return `<section class="card"><h2>📸 Férias com o Gabriel</h2>
  <div class="hud"><span class="pill">📅 ${PHASES.filter(p=>phaseDone(p.n)===3).length} dias</span><span class="pill">⭐ ${doneCount()} tarefas</span><span class="pill">📸 ${photos.length} fotos</span><span class="pill">💎 ${totals().diamonds}</span><span class="pill">✨ ${totals().xp} XP</span></div>
  <h3>🏆 Conquistas</h3><ul>${[["Primeira foto",doneCount()>=1],["7 dias",PHASES.filter(p=>phaseDone(p.n)===3).length>=7],["Metade: 15 dias",PHASES.filter(p=>phaseDone(p.n)===3).length>=15],["45 tarefas",doneCount()>=45],["Reta final: 75 tarefas",doneCount()>=75],["100%: presente",doneCount()>=90],["30 dias completos",PHASES.filter(p=>phaseDone(p.n)===3).length>=30]].map(([n,ok])=>`<li>${ok?"✅":"🔒"} ${n}</li>`).join("")}</ul>
  ${doneCount()===90?`<p class="ok">🏆 Aventura completa: 100%! Presente desbloqueado!</p>`:""}
  <div class="grid">${photos.map(c=>{const url=DEMO?c.photo_path:state.photoUrls[c.id];
    return `<figure>${url?`<img src="${esc(url)}" alt="Fase ${c.phase}">`:""}<figcaption>Fase ${c.phase} · Tarefa ${c.task}<br><small>com ${esc(c.accompanied_by)} · ${new Date(c.created_at).toLocaleDateString("pt-BR")}</small></figcaption></figure>`}).join("")||"<p>A trajetória começa na primeira foto!</p>"}</div>
  <h3>🪨 Escorregões e reparos</h3>
  ${state.events.length?`<ul>${state.events.map(e=>`<li>${e.kind==="slip"?"🪨 Escorregão":"🔧 Reparo"} — ${esc(e.description)} <small>(${esc(e.registered_by)}, ${new Date(e.created_at).toLocaleDateString("pt-BR")})</small></li>`).join("")}</ul>`:"<p>Nenhum escorregão registrado.</p>"}
  </section>`;
}
function viewPin(next){
  const creating=!state.pinHash;
  return `<section class="card" style="max-width:460px;margin:20px auto;text-align:center">
  <h2>🔒 Área dos adultos</h2>
  <p>${creating?"Primeira abertura: Júlio e Adriana, criem um PIN de 4 números.":"Digite o PIN de 4 números."}</p>
  <div class="dots" id="pinDots">○○○○</div><p class="err" id="pinErr"></p>
  <div class="pinpad">${[1,2,3,4,5,6,7,8,9,"",0,"⌫"].map(d=>d===""?"<span></span>":`<button data-pin="${d}">${d}</button>`).join("")}</div>
  </section>`;
}
function viewSlips(){
  const pend=pendingSlips();
  return `<section class="card"><h2>🪨 Escorregões</h2>
  <p>Registrar um escorregão tira <strong>10 XP e 1 diamante</strong>, sem apagar tarefas nem fotos. A missão de reparo devolve tudo.</p>
  <form id="slipForm"><label>Quem registra? <select name="who"><option>Júlio</option><option>Adriana</option></select></label>
  <p><input name="desc" required placeholder="Categoria ou o que aconteceu? (ex.: Tela fora do combinado)"></p><button>Registrar escorregão</button></form>
  <h3>Missões de reparo pendentes</h3>
  ${pend.length?pend.map(s=>`<div class="task"><div style="flex:1"><strong>${esc(s.description)}</strong><p class="muted">${esc(s.registered_by)} · ${new Date(s.created_at).toLocaleDateString("pt-BR")}</p></div><button data-repair="${s.id}">🔧 Reparar</button></div>`).join(""):"<p>Nenhuma pendente. 🎉</p>"}
  <h3>Histórico</h3><ul>${state.events.map(e=>`<li>${e.kind==="slip"?"🪨":"🔧"} ${esc(e.description)} <small>${new Date(e.created_at).toLocaleDateString("pt-BR")}</small></li>`).join("")||"<li>Sem registros.</li>"}</ul></section>`;
}
function viewParents(){
  const done=doneCount(),goal=72; // segredo: só nesta aba (protegida por login + PIN)
  return `<section class="card"><h2>👨‍👩‍👦 Área dos pais</h2>
  <h3>🎁 Presente (segredo dos pais)</h3>
  <p>Para o Gabriel, a meta exibida é <strong>100% (90 tarefas)</strong>. O presente já fica garantido com <strong>80% — ${goal} tarefas</strong>.</p>
  <div class="bar"><i style="width:${Math.min(100,done/goal*100)}%"></i></div>
  <p>${done>=goal?"✅ Presente garantido! Vocês decidem quando entregar.":`Faltam ${goal-done} tarefas para garantir o presente (${done}/${goal}).`}</p>
  <h3>Como funciona</h3><p>Horário tranquilo, ler em voz alta, folha por 10–15 minutos, foto vale +10 XP, três tarefas = 1 diamante. Sem nota, sem comparação e sem pressa; não promete leitura em 30 dias nem substitui a escola. As fotos ficam só neste app, com login. Cuidado com a tesoura na Fase 13.</p><h3>Jogo 3D</h3><p>Libera após as 3 tarefas do dia com foto, 1 rodada por dia completo. Computador: setas/A/D, espaço/Enter, 1/2/3. Celular: tocar na tecla. Acerto de primeira +2 XP, 7+ acertos +1 diamante, errar só tropeça. O jogo não conta para o presente.</p><h3>Resumo</h3><p>${done}/90 tarefas · ${state.plays.length} rodadas jogadas · ${pendingSlips().length} escorregões pendentes</p>
  <h3>PIN</h3><button id="changePin">Trocar o PIN</button>
  <h3>Sessão</h3><button id="logout">Sair</button></section>`;
}
function viewGame(){
  const unlocked=PHASES.filter(p=>phaseDone(p.n)===3&&!state.plays.some(pl=>pl.phase===p.n));
  const next=unlocked[0];
  if(!next)return `<section class="card"><h2>🏃 Corrida das Letras</h2>
    <p>🔒 O jogo libera depois de completar as <strong>3 tarefas do dia com foto</strong>. Uma rodada curtinha por dia completo.</p>
    <p class="muted">Progresso da Fase ${currentPhase()}: ${phaseDone(currentPhase())}/3</p>
    ${state.plays.length?`<h3>Suas corridas</h3><ul>${state.plays.map(p=>`<li>Fase ${p.phase}: ${p.score}/10 · +${p.xp_earned} XP${p.diamond_earned?" · +1 💎":""}</li>`).join("")}</ul>`:""}</section>`;
  return `<section class="card"><h2>🏃 Corrida das Letras — Fase ${next.n}</h2>
  <p>Corra sobre as teclas-bloco e pise na letra pedida! No computador: <strong>setas ou A/D</strong> trocam de fileira, <strong>espaço/Enter</strong> pisa, <strong>1/2/3</strong> pisam direto.</p>
  <div class="prompt" id="gamePrompt">Pronto?</div><div id="game3d"></div>
  <div class="keys" id="gameKeys"></div>
  <p style="text-align:center"><button id="startGame">▶ Começar a corrida</button></p>
  <p class="muted" style="text-align:center">10 teclas · acerto de primeira +2 XP · 7+ acertos +1 💎 · errar só tropeça</p></section>`;
}

// ---------- ações ----------
function bind(){
  app.querySelectorAll("[data-goto]").forEach(b=>b.onclick=()=>{state.tab=b.dataset.goto;render()});
  app.querySelectorAll("[data-phase]").forEach(b=>b.onclick=()=>{state.phase=+b.dataset.phase;state.tab="fase";render()});
  const back=app.querySelector("[data-back]");if(back)back.onclick=()=>{state.tab="mapa";render()};
  app.querySelectorAll("[data-complete]").forEach(b=>b.onclick=()=>completeTask(+b.dataset.complete,b));
  app.querySelectorAll("[data-repair]").forEach(b=>b.onclick=()=>repair(+b.dataset.repair));
  const slip=document.getElementById("slipForm");
  if(slip)slip.onsubmit=async ev=>{ev.preventDefault();const f=new FormData(slip);await addEvent("slip",f.get("desc"),f.get("who"),null)};
  const logout=document.getElementById("logout");
  if(logout)logout.onclick=async()=>{if(sb)await sb.auth.signOut();state.user=null;state.pinOk=false;render()};
  const cp=document.getElementById("changePin");
  if(cp)cp.onclick=async()=>{await setPin(null);state.pinOk=false;render()};
  bindPin();bindGame();
}
async function completeTask(i,btn){
  const n=state.phase||currentPhase();
  const file=document.getElementById("photo-"+i).files[0];
  const who=document.getElementById("who-"+i).value;
  if(!file){alert("Tirem a foto juntos primeiro! 📸");return}
  btn.disabled=true;btn.textContent="Salvando…";
  try{
    if(DEMO){
      const url=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(file)});
      state.completions.push({id:Date.now(),phase:n,task:i+1,photo_path:url,accompanied_by:who,created_at:new Date().toISOString()});
      demoSave();
    }else{
      const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg";
      const path=`fase-${n}/tarefa-${i+1}-${Date.now()}.${ext}`;
      const up=await sb.storage.from("gabriel-fotos").upload(path,file,{contentType:file.type||"image/jpeg"});
      if(up.error)throw up.error;
      const ins=await sb.from("completions").insert({phase:n,task:i+1,photo_path:path,accompanied_by:who});
      if(ins.error)throw ins.error;
      await loadAll();
    }
    state.msg=phaseDone(n)===3?"Fase completa! Jogo liberado na aba Jogo 🏃":"Tarefa concluída! ⭐ +10 XP";
    render();
  }catch(e){btn.disabled=false;btn.textContent="📸 Tirar foto juntos e concluir";alert("Não consegui salvar. Tente de novo.")}
}
async function addEvent(kind,desc,who,slipId){
  if(DEMO){state.events.push({id:Date.now(),kind,description:desc,registered_by:who,slip_id:slipId,created_at:new Date().toISOString()});demoSave()}
  else{const {error}=await sb.from("events").insert({kind,description:desc,registered_by:who,slip_id:slipId});if(error){alert("Não consegui salvar.");return}await loadAll()}
  render();
}
async function repair(id){
  const s=state.events.find(e=>e.id===id);
  await addEvent("repair","Reparo: "+(s?.description||""),s?.registered_by||"Júlio",id);
}
async function setPin(hash){
  state.pinHash=hash;
  if(DEMO){demoSave();return}
  await sb.from("app_settings").update({pin_hash:hash}).eq("id",1);
}
function bindPin(){
  const dots=document.getElementById("pinDots");if(!dots)return;
  let entered="",first=null;
  const creating=!state.pinHash;
  app.querySelectorAll("[data-pin]").forEach(b=>b.onclick=async()=>{
    const d=b.dataset.pin;
    if(d==="⌫")entered=entered.slice(0,-1);else if(entered.length<4)entered+=d;
    dots.textContent="●".repeat(entered.length)+"○".repeat(4-entered.length);
    if(entered.length<4)return;
    const err=document.getElementById("pinErr");
    if(creating&&first===null){first=entered;entered="";dots.textContent="○○○○";err.textContent="Confirme o PIN digitando de novo.";err.className="muted";return}
    if(creating&&entered!==first){first=null;entered="";dots.textContent="○○○○";err.textContent="Os PINs não bateram. Comece de novo.";err.className="err";return}
    const h=await sha(entered);
    if(creating){await setPin(h);state.pinOk=true;state.msg="PIN criado! Guarde bem. 🔒";render()}
    else if(h===state.pinHash){state.pinOk=true;render()}
    else{entered="";dots.textContent="○○○○";err.textContent="PIN errado. Tente de novo.";err.className="err"}
  });
}

// ---------- jogo 3D ----------
let game=null;
function bindGame(){
  const start=document.getElementById("startGame");if(!start)return;
  const phase=PHASES.find(p=>phaseDone(p.n)===3&&!state.plays.some(pl=>pl.phase===p.n));
  const pool=[...new Set((phase.focus+" A E I O U B M P T L S C G").split(/\s+/).filter(x=>/^[A-Z0-9]{1,2}$/.test(x)))];
  game={phase:phase.n,pool,step:0,score:0,xp:0,lane:1,tried:false,options:[],target:"",running:false};
  init3D();
  start.onclick=()=>{start.disabled=true;game.running=true;nextStep()};
  document.onkeydown=ev=>{
    if(state.tab!=="jogo"||!game?.running)return;
    if(ev.key==="ArrowLeft"||ev.key.toLowerCase()==="a")moveLane(-1);
    else if(ev.key==="ArrowRight"||ev.key.toLowerCase()==="d")moveLane(1);
    else if(ev.key===" "||ev.key==="Enter"){ev.preventDefault();stepOn(game.lane)}
    else if(["1","2","3"].includes(ev.key)){game.lane=+ev.key-1;stepOn(game.lane)}
  };
}
function nextStep(){
  if(game.step>=10)return finishGame();
  game.tried=false;
  game.target=game.pool[Math.floor(Math.random()*game.pool.length)];
  const others=game.pool.filter(x=>x!==game.target).sort(()=>Math.random()-.5).slice(0,2);
  game.options=[game.target,...others].sort(()=>Math.random()-.5);
  document.getElementById("gamePrompt").textContent=`Pise no ${game.target}! (${game.step+1}/10)`;
  const keys=document.getElementById("gameKeys");
  keys.innerHTML=game.options.map((o,i)=>`<button data-key="${i}">${esc(o)}</button>`).join("");
  keys.querySelectorAll("[data-key]").forEach(b=>b.onclick=()=>{game.lane=+b.dataset.key;stepOn(game.lane)});
  drawKeys3D();
}
function moveLane(d){game.lane=Math.max(0,Math.min(2,game.lane+d));positionPlayer()}
async function stepOn(lane){
  if(!game.running)return;
  const prompt=document.getElementById("gamePrompt");
  if(game.options[lane]===game.target){
    if(!game.tried){game.score++;game.xp+=2}
    prompt.textContent="Isso! 🎉";flashKey(lane,true);game.step++;
    game.running=false;setTimeout(()=>{game.running=true;nextStep()},650);
  }else{
    game.tried=true;prompt.textContent="Ops, tropeçou! Tenta de novo 🪨";flashKey(lane,false);
  }
}
async function finishGame(){
  game.running=false;
  const diamond=game.score>=7;
  document.getElementById("gamePrompt").textContent=`Corrida terminada: ${game.score}/10 · +${game.xp} XP${diamond?" · +1 💎":""} 🎉`;
  document.getElementById("gameKeys").innerHTML="";
  if(DEMO){state.plays.push({id:Date.now(),phase:game.phase,score:game.score,xp_earned:game.xp,diamond_earned:diamond,created_at:new Date().toISOString()});demoSave()}
  else{await sb.from("game_plays").insert({phase:game.phase,score:game.score,xp_earned:game.xp,diamond_earned:diamond});await loadAll()}
  setTimeout(()=>{state.msg="Rodada registrada! Volte amanhã para a próxima fase.";render()},1600);
}
let three=null;
function init3D(){
  const el=document.getElementById("game3d");if(!el||!window.THREE)return;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x87ceeb);
  const camera=new THREE.PerspectiveCamera(60,el.clientWidth/el.clientHeight,.1,100);
  camera.position.set(0,6,9);camera.lookAt(0,1,-6);
  const renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setSize(el.clientWidth,el.clientHeight);el.appendChild(renderer.domElement);
  scene.add(new THREE.AmbientLight(0xffffff,.9));
  const sun=new THREE.DirectionalLight(0xffffff,.7);sun.position.set(5,10,5);scene.add(sun);
  // pista de blocos
  for(let z=0;z<16;z++)for(let x=-2;x<=2;x++){
    const m=new THREE.Mesh(new THREE.BoxGeometry(1.9,.5,1.9),
      new THREE.MeshLambertMaterial({color:(x+z)%2?0x5da244:0x6db353}));
    m.position.set(x*2,-.25,4-z*2);scene.add(m);
  }
  // árvores e nuvens
  for(const [x,z] of [[-6,-4],[6,-8],[-6,-14],[6,-18]]){
    const trunk=new THREE.Mesh(new THREE.BoxGeometry(.6,2,.6),new THREE.MeshLambertMaterial({color:0x7a5230}));
    trunk.position.set(x,1,z);scene.add(trunk);
    const leaves=new THREE.Mesh(new THREE.BoxGeometry(2,2,2),new THREE.MeshLambertMaterial({color:0x3e7d32}));
    leaves.position.set(x,3,z);scene.add(leaves);
  }
  for(const [x,y,z] of [[-5,8,-12],[4,9,-20],[0,10,-6]]){
    const cloud=new THREE.Mesh(new THREE.BoxGeometry(4,.7,2),new THREE.MeshLambertMaterial({color:0xffffff}));
    cloud.position.set(x,y,z);scene.add(cloud);
  }
  // Gabriel em blocos
  const player=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(.9,1.1,.5),new THREE.MeshLambertMaterial({color:0x2a9db8}));body.position.y=1.15;
  const head=new THREE.Mesh(new THREE.BoxGeometry(.8,.8,.8),new THREE.MeshLambertMaterial({color:0xf2c48d}));head.position.y=2.1;
  const hair=new THREE.Mesh(new THREE.BoxGeometry(.85,.25,.85),new THREE.MeshLambertMaterial({color:0x4a3220}));hair.position.y=2.55;
  player.add(body,head,hair);player.position.set(0,0,3);scene.add(player);
  three={scene,camera,renderer,player,keyMeshes:[]};
  positionPlayer();
  (function animate(){requestAnimationFrame(animate);
    if(three.player)three.player.position.y=Math.abs(Math.sin(Date.now()/180))*.18;
    renderer.render(scene,camera)})();
}
function keyTexture(label,color){
  const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d");
  x.fillStyle=color;x.fillRect(0,0,256,256);x.strokeStyle="#2d4a22";x.lineWidth=14;x.strokeRect(7,7,242,242);
  x.fillStyle="#1c2b1a";x.font="900 120px system-ui";x.textAlign="center";x.textBaseline="middle";x.fillText(label,128,136);
  return new THREE.CanvasTexture(c);
}
function drawKeys3D(){
  if(!three)return;
  three.keyMeshes.forEach(m=>three.scene.remove(m));three.keyMeshes=[];
  game.options.forEach((label,i)=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(1.9,.6,1.9),
      new THREE.MeshLambertMaterial({map:keyTexture(label,"#fff6c9")}));
    mesh.position.set((i-1)*2,.3,-3);three.scene.add(mesh);three.keyMeshes.push(mesh);
  });
  positionPlayer();
}
function flashKey(lane,good){
  const m=three?.keyMeshes[lane];if(!m)return;
  m.material=new THREE.MeshLambertMaterial({map:keyTexture(game.options[lane],good?"#9be15d":"#f2a0a0")});
}
function positionPlayer(){if(three?.player&&game)three.player.position.x=(game.lane-1)*2}

// ---------- início ----------
(async()=>{
  if(sb){
    const {data}=await sb.auth.getSession();
    if(data.session){state.user=data.session.user;try{await loadAll()}catch(e){}}
  }
  render();
})();
