"use strict";
const BIOMES=["Planície das Vogais","Floresta das Letras","Caverna das Sílabas","Rio das Palavras","Montanha das Palavras","Castelo da Celebração"];
const BIOME_TEX=["tex-grass","tex-wood","tex-stone","tex-sand","tex-snow","tex-obsidian"];
const BIOME_ICON=["🌱","🌲","⛏️","🏖️","🏔️","🏰"];
const ZIGZAG=[0,26,38,26,0,-26,-38,-26];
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
].map((p,i)=>({n:i+1,title:p[0],focus:p[1],tasks:p[2],biome:BIOMES[Math.floor(i/5)],biomeIdx:Math.floor(i/5)}));

const cfg=window.GABRIEL_CONFIG||{};
const DEMO=new URLSearchParams(location.search).has("demo");
const configured=!!(cfg.SUPABASE_URL&&cfg.SUPABASE_ANON_KEY);
const sb=(!DEMO&&configured&&window.supabase)?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null;
const app=document.getElementById("app");
let state={user:null,completions:[],events:[],plays:[],pinHash:null,tab:"mapa",phase:null,
  pinOk:false,creatingPin:false,photoUrls:{},msg:"",sheet:null};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const doneCount=()=>state.completions.length;
const phaseDone=n=>state.completions.filter(c=>c.phase===n).length;
const daysDone=()=>PHASES.filter(p=>phaseDone(p.n)===3).length;
const currentPhase=()=>{for(let n=1;n<=30;n++)if(phaseDone(n)<3)return n;return 30};
const slips=()=>state.events.filter(e=>e.kind==="slip");
const repairedIds=()=>new Set(state.events.filter(e=>e.kind==="repair").map(e=>e.slip_id));
const pendingSlips=()=>slips().filter(s=>!repairedIds().has(s.id));
const unlockedPhases=()=>PHASES.filter(p=>phaseDone(p.n)===3&&!state.plays.some(pl=>pl.phase===p.n));
const fmtDate=d=>new Date(d).toLocaleDateString("pt-BR");
function totals(){
  let xp=doneCount()*10+state.plays.reduce((a,p)=>a+(p.xp_earned||0),0)-pendingSlips().length*10;
  let diamonds=daysDone()+state.plays.filter(p=>p.diamond_earned).length-pendingSlips().length;
  return{xp:Math.max(0,xp),diamonds:Math.max(0,diamonds)};
}
async function sha(t){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("gabriel:"+t));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
function instruction(p,task){
  return `Adulto, leia em voz alta: “${task}”. O foco da fase é ${p.focus}. `+
  `O Gabriel faz na folha impressa ou falando, no ritmo dele — ajude só se ele pedir. `+
  `Quando terminar, tirem uma foto juntos para concluir.`;
}

// ---------- dados ----------
const demoStore={
  load(){try{return JSON.parse(localStorage.getItem("gabriel-demo"))||{completions:[],events:[],plays:[],pinHash:null}}catch{return{completions:[],events:[],plays:[],pinHash:null}}},
  save(d){localStorage.setItem("gabriel-demo",JSON.stringify(d))}
};
function demoSave(){demoStore.save({completions:state.completions,events:state.events,plays:state.plays,pinHash:state.pinHash})}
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
  await Promise.all(state.completions.map(async comp=>{
    const {data}=await sb.storage.from("gabriel-fotos").createSignedUrl(comp.photo_path,3600);
    if(data?.signedUrl)state.photoUrls[comp.id]=data.signedUrl;
  }));
}
const photoUrl=comp=>comp?(DEMO?comp.photo_path:state.photoUrls[comp.id]||""):"";

// ---------- moldura ----------
function skyHero(extra){
  return `<section class="hero pop"><div class="sun"></div><div class="cloud c1"></div><div class="cloud c2"></div><div class="cloud c3"></div>
  <p class="hero-sub">Júlio, Adriana e</p><h1>A Aventura do Gabriel</h1>${extra}
  <div class="avatar" aria-hidden="true"><i class="hair"></i><i class="face"></i><i class="shirt"></i><i class="pants"></i><i class="shoes"></i></div>
  <div class="grass"></div></section>`;
}
function render(){
  if(!DEMO&&!configured){app.innerHTML=`<div class="loginwrap">${skyHero(`<p class="lead">Site em preparação. Volte em breve!</p>`)}</div>`;return}
  if(!state.user){renderLogin();return}
  const t=totals(),done=doneCount();
  let body="";
  if(state.tab==="mapa")body=viewMap();
  else if(state.tab==="fase")body=viewPhase(state.phase||currentPhase());
  else if(state.tab==="jogo")body=viewGame();
  else if(state.tab==="trajetoria")body=viewTrajectory();
  else if(state.tab==="escorregoes")body=state.pinOk?viewSlips():viewPin();
  else if(state.tab==="pais")body=(state.pinOk&&!state.creatingPin)?viewParents():viewPin();
  const gameReady=unlockedPhases().length>0;
  app.innerHTML=`<header class="hudbar"><span class="hearts" aria-label="5 corações">❤️❤️❤️❤️❤️</span>
  <span class="lvl">Nível ${Math.floor(t.xp/100)+1}</span><span class="xptxt">${t.xp} XP</span>
  <span class="xpbar"><i style="width:${t.xp%100}%"></i></span>
  <span class="dia">💎 ${t.diamonds}</span><span class="star">⭐ ${done}/90</span></header>
  <div class="wrap ${state.tab==="jogo"?"wide":""}">
    ${state.tab==="mapa"?skyHero(`<p class="lead">30 fases de letrinhas nas férias — uma missão curtinha por dia, sempre juntos.</p>
    <div class="hud"><span class="pill">📅 ${daysDone()}/30 dias</span><span class="pill">⭐ ${done}/90 tarefas</span><span class="pill">📸 ${done} fotos</span></div>`):""}
    ${state.msg?`<p class="ok toast">${esc(state.msg)}</p>`:""}
    ${body}
    ${state.tab==="mapa"?`<p class="muted center">Sem pressa e sem nota: pular um dia não estraga nada. É só continuar de onde pararam, no ritmo do Gabriel.</p>`:""}
    </div>
    <nav class="tabs">${[["mapa","🗺️ Mapa"],["jogo","🏃 Jogo"+(gameReady?' <em class="badge">!</em>':' 🔒')],
      ["trajetoria","📸 Trajetória"],["escorregoes","🪨 Escorregões 🔒"],["pais","👨‍👩‍👦 Pais 🔒"]]
      .map(([k,l])=>`<button class="${state.tab===k||(k==="mapa"&&state.tab==="fase")?"on":""}" data-tab="${k}">${l}</button>`).join("")}</nav>
    ${state.sheet?viewSheet():""}`;
  app.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>goTab(b.dataset.tab));
  bind();
}
function goTab(tab){
  state.tab=tab;state.msg="";state.sheet=null;
  if(!["pais","escorregoes"].includes(tab)){state.pinOk=false;state.creatingPin=false}
  render();window.scrollTo(0,0);
}
function renderLogin(){
  app.innerHTML=`<div class="loginwrap">
  ${skyHero(`<p class="lead">30 fases de letrinhas nas férias, sempre juntos.</p>`)}
  <section class="login-card pop"><h2>🔐 Acesso da família</h2>
  <p class="muted center">Entre com o login dos pais para ver o mapa, as fotos e o progresso. Sem login, nada aparece.</p>
  <form id="loginForm"><label for="loginEmail">E-mail</label>
  <input id="loginEmail" name="email" type="email" required autocomplete="username" placeholder="e-mail dos pais">
  <label for="loginPass">Senha</label>
  <input id="loginPass" name="password" type="password" required autocomplete="current-password" placeholder="senha dos pais">
  <p class="err" id="loginErr" role="alert"></p>
  <button id="loginBtn">${DEMO?"Entrar (demonstração local)":"Entrar na aventura ▶"}</button></form></section></div>`;
  document.getElementById("loginForm").onsubmit=async ev=>{
    ev.preventDefault();const f=new FormData(ev.target);
    const btn=document.getElementById("loginBtn");btn.disabled=true;btn.textContent="Entrando…";
    try{
      if(DEMO){state.user={email:f.get("email")}}
      else{const {data,error}=await sb.auth.signInWithPassword({email:String(f.get("email")).trim(),password:f.get("password")});
        if(error){const err=new Error("auth");err.cause=error;throw err}
        state.user=data.user}
      await loadAll();state.tab="mapa";render();
    }catch(e){btn.disabled=false;btn.textContent="Entrar na aventura ▶";
      console.error("Erro no login:",e.cause||e);
      document.getElementById("loginErr").textContent=e.message==="auth"
        ?"Não consegui entrar: e-mail ou senha não conferem. Confira e tente de novo."
        :"Você entrou, mas não consegui carregar o progresso: "+saveErrorText(e)}
  };
}

// ---------- mapa ----------
function viewMap(){
  const cur=currentPhase(),done=doneCount(),unlocked=unlockedPhases();
  const allDone=done===90;
  return `<button class="mission pop" data-phase="${cur}">▶ Missão de hoje · Fase ${cur} de 30 — ${esc(PHASES[cur-1].title)}
  <small>${allDone?"Aventura completa! 🎉":`${phaseDone(cur)}/3 tarefas feitas · 10 a 15 minutinhos, juntos`}</small></button>
  <p class="center">Façam a atividade na folha ou falando, fora da tela. Depois voltem aqui, tirem a foto juntos e marquem a tarefa!</p>
  <button class="${unlocked.length?"gamebtn":"gamebtn locked"}" data-goto="jogo">${unlocked.length?
    `🏃 Jogo liberado! Corrida das Letras da Fase ${unlocked[0].n}`:
    `🔒 Corrida das Letras — complete as 3 tarefas do dia com foto para liberar uma rodada (${phaseDone(cur)}/3)`}</button>
  <section class="card present pop"><h2>🎁 Presente ao completar 100%!</h2>
  <p>Se o Gabriel completar 100% da aventura — todas as 90 tarefas — ele ganha um presente!</p>
  <div class="bar"><i style="width:${done/90*100}%"></i><span class="giftmark">🎁</span></div>
  <p class="muted">0 tarefas <span style="float:right">100% · 90 tarefas</span></p>
  <p><strong>${allDone?"Presente desbloqueado! Hora de entregar o presente! 🎉":`Faltam ${90-done} tarefas para completar 100% (${done}/90)`}</strong>
  <span class="pill">${Math.round(done/90*100)}%</span></p></section>
  ${BIOMES.map((b,bi)=>`<section class="biome b${bi}"><h3><span class="chip ${BIOME_TEX[bi]}"></span>${BIOME_ICON[bi]} ${esc(b)}</h3>
  <div class="trail">${PHASES.slice(bi*5,bi*5+5).map(p=>{
    const d=phaseDone(p.n),cls=d===3?"done":p.n===cur?"current":d>0?"partial":"locked";
    const comp=state.completions.find(c=>c.phase===p.n);
    const url=d===3?photoUrl(comp):"";
    const face=d===3?(url?"":"💎"):p.n===cur?"🧒":d>0?d+"/3":"🔒";
    return `<div class="node"><div class="spot" style="--off:${ZIGZAG[(p.n-1)%8]}">
    <button class="phase ${cls} ${url?"":BIOME_TEX[bi]}" data-phase="${p.n}" aria-label="Fase ${p.n}: ${esc(p.title)}"
      ${url?`style="background-image:url(&quot;${esc(url)}&quot;)"`:""}>${face}${d===3?'<span class="dbadge">💎</span>':""}</button>
    <div class="plabel"><strong>Fase ${p.n}</strong><small>${esc(p.title)}</small>
    ${p.n===cur&&!allDone?'<em class="here">Gabriel está aqui!</em>':""}</div></div></div>`}).join("")}</div></section>`).join("")}`;
}

// ---------- fase ----------
function viewPhase(n){
  const p=PHASES[n-1],d=phaseDone(n);
  return `<section class="card pop"><button class="ghost" data-back>← Voltar ao mapa</button>
  <div class="phasehead ${BIOME_TEX[p.biomeIdx]}"><p>FASE ${n} DE 30 · ${esc(p.biome.toUpperCase())} · FOCO: ${esc(p.focus)}</p>
  <h2>${esc(p.title)}</h2></div>
  <p>🧒 Um adulto lê em voz alta, o Gabriel faz na folha ou falando, e depois vocês tiram a <strong>foto juntos</strong> para marcar cada tarefa.</p>
  <div class="segs">${[0,1,2].map(i=>`<i class="${d>i?"on":""}"></i>`).join("")}</div>
  <p class="muted"><strong>${d}/3</strong> tarefas desta fase</p>
  ${n===13?'<p class="warn">✂️ Atenção: recorte só com tesoura sem ponta e um adulto ao lado o tempo todo.</p>':""}
  ${p.tasks.map((task,i)=>{
    const comp=state.completions.find(c=>c.phase===n&&c.task===i+1);
    const url=photoUrl(comp);
    if(comp)return `<div class="task done"><div style="flex:1;min-width:0">
      <h3>${i+1}. ${esc(task)} ✅</h3>
      <p class="ok">Feita com ${esc(comp.accompanied_by)} em ${fmtDate(comp.created_at)} · +10 XP ⭐</p>
      <div class="actions"><label>Quem acompanhou?
        <select data-who="${comp.id}">${["Júlio","Adriana","Júlio e Adriana"].map(w=>
          `<option ${w===comp.accompanied_by?"selected":""}>${w}</option>`).join("")}</select></label></div>
      <div class="actions"><button class="ghost" data-replace="${i}">📸 Trocar foto</button>
      <button class="danger" data-undo="${comp.id}">↩️ Desfazer conclusão</button></div>
      </div>${url?`<img class="photo" src="${esc(url)}" alt="Foto juntos da tarefa ${i+1} da fase ${n}">`:""}</div>`;
    return `<div class="task"><div style="flex:1;min-width:0"><h3>${i+1}. ${esc(task)}</h3>
      <p class="instr">📖 ${esc(instruction(p,task))}</p>
      <button class="bigphoto" data-photo="${i}">📸 Tirar foto juntos e concluir</button>
      </div></div>`;
  }).join("")}
  ${d===3?`<p class="ok banner">🎉 Fase completa! Vocês ganharam 1 diamante 💎</p>
  <button class="gamebtn" data-goto="jogo">🏃 Jogar a Corrida das Letras</button>`:""}
  </section>`;
}

// ---------- folha de foto ----------
function viewSheet(){
  const s=state.sheet,p=PHASES[s.phase-1];
  return `<div class="sheetback" id="sheetBack"><section class="sheet" role="dialog" aria-label="Foto da tarefa">
  <h2>📸 ${s.mode==="replace"?"Trocar a foto":"Foto juntos!"}</h2>
  <p>Fase ${s.phase} · Tarefa ${s.task+1}: <strong>${esc(p.tasks[s.task])}</strong><br>
  <span class="muted">A foto é obrigatória e fica só no app da família, com login.</span></p>
  ${s.preview?`<img class="preview" src="${esc(s.preview)}" alt="Prévia da foto escolhida">`:""}
  <div class="row">
    <button id="sheetCamera">📷 Câmera</button>
    <button class="purple" id="sheetGallery">🖼️ Galeria</button>
  </div>
  <input type="file" id="sheetFileCamera" accept="image/*" capture="environment" hidden>
  <input type="file" id="sheetFileGallery" accept="image/*" hidden>
  <label>Quem fez junto?
    <select id="sheetWho">${["Júlio","Adriana","Júlio e Adriana"].map(w=>
      `<option ${w===s.who?"selected":""}>${w}</option>`).join("")}</select></label>
  <p class="err" id="sheetErr"></p>
  <div class="row"><button class="ghost" id="sheetCancel">Cancelar</button>
  <button class="gold" id="sheetConfirm" ${s.file?"":"disabled"}>${s.mode==="replace"?"Salvar nova foto":"Concluir com esta foto ⭐"}</button></div>
  </section></div>`;
}
function openSheet(phase,task,mode){
  const comp=state.completions.find(c=>c.phase===phase&&c.task===task+1);
  state.sheet={phase,task,mode,file:null,preview:"",who:comp?.accompanied_by||"Júlio e Adriana",compId:comp?.id||null};
  render();
}

// ---------- trajetória ----------
function viewTrajectory(){
  const photos=[...state.completions].sort((a,b)=>a.phase-b.phase||a.task-b.task);
  const pend=pendingSlips().length,rep=repairedIds().size;
  const ach=[["📸 Primeira foto",doneCount()>=1],["📅 7 dias completos",daysDone()>=7],
    ["🏔️ Metade do caminho: 15 dias",daysDone()>=15],["⭐ 45 tarefas",doneCount()>=45],
    ["🔥 Reta final: 75 tarefas",doneCount()>=75],["🏰 30 dias completos",daysDone()>=30],
    ["🎁 100%: presente",doneCount()>=90]];
  return `<section class="card pop"><h2>📸 Férias com o Gabriel</h2>
  <div class="hud" style="justify-content:flex-start">
    <span class="pill">📅 ${daysDone()} dias</span><span class="pill">⭐ ${doneCount()} tarefas</span>
    <span class="pill">📸 ${photos.length} fotos</span><span class="pill">💎 ${totals().diamonds} diamantes</span>
    <span class="pill">✨ ${totals().xp} XP</span></div>
  <h3>🏆 Conquistas</h3>
  <ul class="ach">${ach.map(([n,ok])=>`<li class="${ok?"on":""}">${ok?"✅":"🔒"} ${n}</li>`).join("")}</ul>
  ${doneCount()===90?`<div class="card cert"><div class="seal">🏆</div><h2>Certificado da Aventura</h2>
    <p><strong>Gabriel</strong> completou 100% da aventura: 30 fases, 90 tarefas e ${photos.length} fotos,
    sempre junto de Júlio e Adriana. Presente desbloqueado! 🎁</p>
    <p class="muted">Resumo final: ${totals().xp} XP · ${totals().diamonds} diamantes · ${state.plays.length} corridas jogadas ·
    ${slips().length} escorregões, ${rep} reparados.</p></div>`:""}
  <h3>🖼️ Fotos da aventura, fase a fase</h3>
  <div class="grid">${photos.map(c=>{const url=photoUrl(c);
    return `<figure>${url?`<img src="${esc(url)}" alt="Foto da fase ${c.phase}, tarefa ${c.task}">`:""}
    <figcaption>Fase ${c.phase} · ${esc(PHASES[c.phase-1].title)}<br>
    <small>Tarefa ${c.task} · com ${esc(c.accompanied_by)} · ${fmtDate(c.created_at)}</small></figcaption></figure>`}).join("")
    ||"<p>A trajetória começa na primeira foto! 📸</p>"}</div>
  <h3>🪨 Escorregões e reparos</h3>
  <div class="hud" style="justify-content:flex-start">
    <span class="pill">🪨 ${slips().length} escorregões</span>
    <span class="pill">🔧 ${rep} reparados</span>
    <span class="pill">⏳ ${pend} pendentes</span></div>
  ${state.events.length?`<ul class="timeline">${[...state.events].map(e=>
    `<li>${e.kind==="slip"?"🪨 <strong>Escorregão</strong>":"🔧 <strong>Reparo</strong>"} — ${esc(e.description)}
    <br><small class="muted">${esc(e.registered_by)} · ${fmtDate(e.created_at)}</small></li>`).join("")}</ul>`
    :"<p>Nenhum escorregão registrado. 🎉</p>"}
  </section>`;
}

// ---------- PIN ----------
const pinLockKey="gabriel-pin-lock";
function pinLock(){try{return JSON.parse(localStorage.getItem(pinLockKey))||{fails:0,until:0}}catch{return{fails:0,until:0}}}
function viewPin(){
  const creating=!state.pinHash||state.creatingPin;
  const lock=pinLock(),wait=Math.max(0,Math.ceil((lock.until-Date.now())/1000));
  return `<section class="card pinwrap pop"><h2>🔒 Área dos adultos</h2>
  <p>${creating?(state.pinHash?"Crie o novo PIN de 4 números.":"Primeira abertura: Júlio e Adriana, criem um PIN de 4 números. Sem PIN padrão — quem abrir primeiro cria."):
    "Digite o PIN de 4 números para abrir esta área."}</p>
  <div class="dots" id="pinDots">○○○○</div>
  <p class="err" id="pinErr">${wait?`Muitas tentativas. Aguarde ${wait}s e tente de novo.`:""}</p>
  <div class="pinpad">${[1,2,3,4,5,6,7,8,9,"",0,"⌫"].map(d=>d===""?"<span></span>":
    `<button data-pin="${d}" ${wait?"disabled":""}>${d}</button>`).join("")}</div>
  <p class="muted">A trava fecha ao sair para Mapa, Jogo ou Trajetória.</p></section>`;
}
function bindPin(){
  const dots=document.getElementById("pinDots");if(!dots)return;
  let entered="",first=null;
  const creating=!state.pinHash||state.creatingPin;
  const err=document.getElementById("pinErr");
  const show=()=>dots.textContent="●".repeat(entered.length)+"○".repeat(4-entered.length);
  app.querySelectorAll("[data-pin]").forEach(b=>b.onclick=async()=>{
    const lock=pinLock();
    if(lock.until>Date.now()){err.textContent=`Muitas tentativas. Aguarde ${Math.ceil((lock.until-Date.now())/1000)}s.`;return}
    const d=b.dataset.pin;
    if(d==="⌫")entered=entered.slice(0,-1);else if(entered.length<4)entered+=d;
    show();if(entered.length<4)return;
    if(creating&&first===null){first=entered;entered="";show();
      err.textContent="Confirme o PIN digitando de novo.";err.className="muted";return}
    if(creating&&entered!==first){first=null;entered="";show();dots.classList.add("shake");
      err.textContent="Os PINs não bateram. Comece de novo.";err.className="err";return}
    const h=await sha(entered);
    if(creating){
      const wasChange=!!state.pinHash;
      await setPin(h);state.creatingPin=false;state.pinOk=true;
      localStorage.removeItem(pinLockKey);
      state.msg=wasChange?"PIN trocado! 🔒":"PIN criado! Guarde bem. 🔒";render();
    }else if(h===state.pinHash){
      localStorage.removeItem(pinLockKey);state.pinOk=true;render();
    }else{
      entered="";show();dots.classList.add("shake");
      const fails=(lock.fails||0)+1;
      if(fails>=5){localStorage.setItem(pinLockKey,JSON.stringify({fails:0,until:Date.now()+60000}));
        err.textContent="PIN errado 5 vezes. Trava de 60 segundos — aguarde e tente de novo.";render()}
      else{localStorage.setItem(pinLockKey,JSON.stringify({fails,until:0}));
        err.textContent=`PIN errado. Tente de novo (${fails}/5).`;err.className="err"}
    }
  });
}
async function setPin(hash){
  state.pinHash=hash;
  if(DEMO){demoSave();return}
  const {error}=await sb.from("app_settings").update({pin_hash:hash}).eq("id",1);
  if(error)throw error;
}

// ---------- escorregões ----------
function viewSlips(){
  const pend=pendingSlips();
  return `<section class="card pop"><h2>🪨 Escorregões</h2>
  <p>Registrar um escorregão tira <strong>10 XP e 1 diamante</strong>, sem apagar tarefas nem fotos.
  A missão de reparo devolve tudo. 💪</p>
  <form id="slipForm">
  <p><label>Quem registra? <select name="who"><option>Júlio</option><option>Adriana</option></select></label></p>
  <p><label>O que aconteceu? <select name="cat">
    <option>Tela fora do combinado</option><option>Não quis fazer a tarefa</option>
    <option>Briga ou birra</option><option>Esqueceu o combinado</option><option>Outro</option></select></label></p>
  <p><input name="desc" placeholder="Detalhe curtinho (opcional)"></p>
  <p><textarea name="obs" rows="2" placeholder="Observação para lembrar depois (opcional)"></textarea></p>
  <button class="danger">🪨 Registrar escorregão (−10 XP, −1 💎)</button></form>
  <h3>🔧 Missões de reparo pendentes (${pend.length})</h3>
  ${pend.length?pend.map(s=>`<div class="task"><div style="flex:1;min-width:0">
    <strong>${esc(s.description)}</strong>
    <p class="muted">Registrado por ${esc(s.registered_by)} · ${fmtDate(s.created_at)}</p>
    <div class="actions"><label>Reparou com
      <select id="repairWho-${s.id}"><option>Júlio</option><option>Adriana</option></select></label>
    <button data-repair="${s.id}">🔧 Reparar e devolver</button></div>
    </div></div>`).join(""):"<p>Nenhuma pendente. 🎉</p>"}
  <h3>📜 Histórico completo</h3>
  ${state.events.length?`<ul class="timeline">${[...state.events].reverse().map(e=>
    `<li>${e.kind==="slip"?"🪨 <strong>Escorregão</strong>":"🔧 <strong>Reparo</strong>"} — ${esc(e.description)}
    <br><small class="muted">${esc(e.registered_by)} · ${fmtDate(e.created_at)}</small>
    ${e.kind==="slip"?`<br><button class="ghost" data-undoslip="${e.id}">↩️ Desfazer registro errado</button>`:""}</li>`).join("")}</ul>`
    :"<p>Sem registros.</p>"}
  </section>`;
}

// ---------- pais ----------
function viewParents(){
  const done=doneCount(),goal=72; // segredo: só nesta aba (protegida por login + PIN)
  return `<section class="card pop"><h2>👨‍👩‍👦 Área dos pais</h2>
  <h3>🎁 Presente (segredo dos pais)</h3>
  <p>Para o Gabriel, a meta exibida é <strong>100% (90 tarefas)</strong>. O presente já fica garantido com <strong>80% — ${goal} tarefas</strong>. Ele não sabe disso: nas telas dele só aparece 100%.</p>
  <div class="bar"><i style="width:${Math.min(100,done/goal*100)}%"></i><span class="giftmark">🎁</span></div>
  <p>${done>=goal?"✅ Presente garantido! Vocês decidem quando entregar.":`Faltam ${goal-done} tarefas para garantir o presente (${done}/${goal}).`}</p>
  <h3>📖 Como funciona</h3>
  <p>Horário tranquilo, um adulto lê em voz alta, folha por 10–15 minutos, foto juntos vale +10 XP e três tarefas valem 1 diamante. Sem nota, sem comparação e sem pressa; pular um dia não estraga nada. Não promete leitura em 30 dias nem substitui a escola. As fotos ficam só neste app, com login dos pais. Cuidado com a tesoura na Fase 13 (sem ponta, adulto ao lado).</p>
  <h3>🏃 Jogo 3D — Corrida das Letras</h3>
  <p>Libera após as 3 tarefas do dia com foto, 1 rodada por dia completo. Computador: setas ou A/D trocam de fileira, espaço/Enter pisa, 1/2/3 pisam direto. Celular: tocar na tecla gigante. Acerto de primeira +2 XP, 7+ acertos +1 diamante, errar só tropeça. O jogo não conta para o presente.</p>
  <h3>📊 Resumo</h3>
  <div class="hud" style="justify-content:flex-start">
    <span class="pill">📅 ${daysDone()}/30 dias</span><span class="pill">⭐ ${done}/90 tarefas</span>
    <span class="pill">📸 ${done} fotos</span><span class="pill">💎 ${totals().diamonds}</span>
    <span class="pill">✨ ${totals().xp} XP</span><span class="pill">🏃 ${state.plays.length} corridas</span>
    <span class="pill">🪨 ${pendingSlips().length} escorregões pendentes</span></div>
  <h3>🔒 PIN e sessão</h3>
  <div class="actions"><button class="purple" id="changePin">Trocar o PIN</button>
  <button class="ghost" id="logout">Sair da conta</button></div>
  <p class="muted">A trava do PIN fecha ao sair para Mapa, Jogo ou Trajetória. Errar o PIN 5 vezes trava por 60 segundos neste aparelho.</p>
  </section>`;
}

// ---------- jogo ----------
function viewGame(){
  const unlocked=unlockedPhases(),next=unlocked[0],cur=currentPhase();
  const history=state.plays.length?`<h3>🏁 Suas corridas</h3><ul class="plain">${state.plays.map(p=>
    `<li>Fase ${p.phase}: <strong>${p.score}/10</strong> · +${p.xp_earned} XP${p.diamond_earned?" · +1 💎":""} · ${fmtDate(p.created_at)}</li>`).join("")}</ul>`:"";
  if(!next)return `<section class="card pop"><h2>🏃 Corrida das Letras 3D</h2>
    <div class="lockedgame"><div class="big">🔒🏃</div>
    <p>O jogo libera depois de completar as <strong>3 tarefas do dia com foto</strong>. Uma rodada curtinha por dia completo.</p>
    <div class="segs" style="max-width:340px;margin:12px auto">${[0,1,2].map(i=>`<i class="${phaseDone(cur)>i?"on":""}"></i>`).join("")}</div>
    <p><strong>Progresso da Fase ${cur} (${esc(PHASES[cur-1].title)}): ${phaseDone(cur)}/3</strong></p>
    <button data-phase="${cur}">▶ Ir para a missão de hoje</button></div>${history}</section>`;
  return `<section class="card pop"><h2>🏃 Corrida das Letras 3D — Fase ${next.n}: ${esc(next.title)}</h2>
  <p class="center">O Gabriel corre sem parar nos 3 trilhos! <strong>Deslize para o lado</strong> para trocar de trilho,
  <strong>deslize para cima ou toque</strong> na tecla pedida para pisar. No computador: <strong>setas ou A/D</strong> trocam de trilho,
  <strong>espaço/Enter</strong> pisa, <strong>1/2/3</strong> pisam direto. Colete as <strong>moedas 🪙</strong> no caminho!</p>
  <div class="prompt" id="gamePrompt">Pronto para correr?</div>
  <div class="gamebar"><i id="gameBarFill"></i></div>
  <p class="scorehud" id="gameScore">Tecla 1 de 10 · Acertos de primeira: 0 · +0 XP · 🪙 0</p>
  <p class="dots10" id="gameDots">${"○".repeat(10)}</p>
  <div id="game3d"></div>
  <div class="keys" id="gameKeys"></div>
  <p class="center"><button id="startGame" class="gold" style="font-size:20px;padding:14px 26px">▶ Começar a corrida</button></p>
  <p class="muted center">10 teclas · acerto de primeira +2 XP · 7+ acertos +1 💎 · errar só tropeça, sem perder nada</p>
  ${history}</section>`;
}

// ---------- ações ----------
function bind(){
  app.querySelectorAll("[data-goto]").forEach(b=>b.onclick=()=>goTab(b.dataset.goto));
  app.querySelectorAll("[data-phase]").forEach(b=>b.onclick=()=>{
    state.phase=+b.dataset.phase;state.tab="fase";state.msg="";state.pinOk=false;render();window.scrollTo(0,0)});
  const back=app.querySelector("[data-back]");if(back)back.onclick=()=>goTab("mapa");
  app.querySelectorAll("[data-photo]").forEach(b=>b.onclick=()=>openSheet(state.phase||currentPhase(),+b.dataset.photo,"complete"));
  app.querySelectorAll("[data-replace]").forEach(b=>b.onclick=()=>openSheet(state.phase||currentPhase(),+b.dataset.replace,"replace"));
  app.querySelectorAll("[data-undo]").forEach(b=>b.onclick=()=>undoCompletion(+b.dataset.undo));
  app.querySelectorAll("[data-who]").forEach(sel=>sel.onchange=()=>changeWho(+sel.dataset.who,sel.value));
  app.querySelectorAll("[data-repair]").forEach(b=>b.onclick=()=>repair(+b.dataset.repair));
  app.querySelectorAll("[data-undoslip]").forEach(b=>b.onclick=()=>undoSlip(+b.dataset.undoslip));
  const slip=document.getElementById("slipForm");
  if(slip)slip.onsubmit=async ev=>{ev.preventDefault();const f=new FormData(slip);
    const parts=[f.get("cat"),f.get("desc")].filter(x=>x&&String(x).trim()).join(" — ");
    const obs=String(f.get("obs")||"").trim();
    await addEvent("slip",obs?`${parts} (obs.: ${obs})`:parts,f.get("who"),null);
    state.msg="Escorregão registrado: −10 XP e −1 💎. A missão de reparo devolve tudo.";render()};
  const logout=document.getElementById("logout");
  if(logout)logout.onclick=async()=>{if(sb)await sb.auth.signOut();
    state.user=null;state.pinOk=false;state.completions=[];state.events=[];state.plays=[];state.photoUrls={};render()};
  const cp=document.getElementById("changePin");
  if(cp)cp.onclick=()=>{state.creatingPin=true;render()};
  bindSheet();bindPin();bindGame();
}
function bindSheet(){
  const s=state.sheet;if(!s)return;
  const back=document.getElementById("sheetBack");
  const close=()=>{state.sheet=null;render()};
  document.getElementById("sheetCancel").onclick=close;
  back.onclick=ev=>{if(ev.target===back)close()};
  const cam=document.getElementById("sheetFileCamera"),gal=document.getElementById("sheetFileGallery");
  document.getElementById("sheetCamera").onclick=()=>cam.click();
  document.getElementById("sheetGallery").onclick=()=>gal.click();
  const pick=input=>{const file=input.files[0];if(!file)return;
    s.file=file;
    const fr=new FileReader();fr.onload=()=>{s.preview=fr.result;render()};fr.readAsDataURL(file)};
  cam.onchange=()=>pick(cam);gal.onchange=()=>pick(gal);
  document.getElementById("sheetConfirm").onclick=ev=>confirmSheet(ev.target);
}
async function shrinkPhoto(file){
  // Foto de iPhone pode vir enorme ou em HEIC: reduz para no máximo
  // 1600px e converte para JPEG antes de enviar.
  try{
    const bmp=await createImageBitmap(file,{imageOrientation:"from-image"});
    const scale=Math.min(1,1600/Math.max(bmp.width,bmp.height));
    const canvas=document.createElement("canvas");
    canvas.width=Math.round(bmp.width*scale);canvas.height=Math.round(bmp.height*scale);
    canvas.getContext("2d").drawImage(bmp,0,0,canvas.width,canvas.height);
    const blob=await new Promise(r=>canvas.toBlob(r,"image/jpeg",0.82));
    if(blob)return blob;
  }catch(e){console.warn("Não consegui reduzir a foto, enviando original.",e)}
  return file;
}
async function uploadPhoto(file,phase,task){
  const blob=await shrinkPhoto(file);
  const path=`fase-${phase}/tarefa-${task+1}-${Date.now()}.jpg`;
  const up=await sb.storage.from("gabriel-fotos").upload(path,blob,{contentType:"image/jpeg"});
  if(up.error)throw up.error;
  return path;
}
function saveErrorText(e){
  console.error("Erro ao salvar:",e);
  const code=String(e?.code||e?.statusCode||""),msg=String(e?.message||e||"");
  if(code==="42501"||/permission denied/i.test(msg))
    return "Não consegui salvar: o banco recusou por permissão. Avise o Pedro para rodar a correção de permissões no Supabase.";
  if(code==="23505"||/duplicate|unique/i.test(msg))
    return "Esta tarefa já estava concluída. Feche e abra a aba para ver o progresso atualizado.";
  if(/jwt|token|session/i.test(msg))
    return "A sessão venceu. Saia e entre de novo com o login dos pais, depois tente outra vez.";
  if(/payload|too large|exceeded/i.test(msg))
    return "A foto ficou grande demais para enviar. Tire outra foto e tente de novo.";
  if(/row-level security|unauthorized|403/i.test(msg))
    return "Não consegui salvar: acesso recusado para esta conta. Confira se entrou com o login dos pais.";
  return "Não consegui salvar a foto ("+(msg||"erro desconhecido")+"). Tente de novo; se repetir, mande um print desta mensagem.";
}
async function confirmSheet(btn){
  const s=state.sheet;if(!s||!s.file)return;
  const who=document.getElementById("sheetWho").value;
  btn.disabled=true;btn.textContent="Salvando…";
  try{
    if(DEMO){
      if(s.mode==="replace"){
        const comp=state.completions.find(c=>c.id===s.compId);
        if(comp){comp.photo_path=s.preview;comp.accompanied_by=who}
      }else{
        state.completions.push({id:Date.now(),phase:s.phase,task:s.task+1,photo_path:s.preview,
          accompanied_by:who,created_at:new Date().toISOString()});
      }
      demoSave();
    }else if(s.mode==="replace"){
      const comp=state.completions.find(c=>c.id===s.compId);
      const newPath=await uploadPhoto(s.file,s.phase,s.task);
      const upd=await sb.from("completions").update({photo_path:newPath,accompanied_by:who}).eq("id",s.compId);
      if(upd.error){await sb.storage.from("gabriel-fotos").remove([newPath]);throw upd.error}
      if(comp&&comp.photo_path!==newPath)await sb.storage.from("gabriel-fotos").remove([comp.photo_path]);
      await loadAll();
    }else{
      const path=await uploadPhoto(s.file,s.phase,s.task);
      const ins=await sb.from("completions").insert({phase:s.phase,task:s.task+1,photo_path:path,accompanied_by:who});
      if(ins.error){await sb.storage.from("gabriel-fotos").remove([path]);throw ins.error}
      await loadAll();
    }
    const wasReplace=s.mode==="replace",phase=s.phase;
    state.sheet=null;
    state.msg=wasReplace?"Foto trocada! 📸":
      phaseDone(phase)===3?"Fase completa! Jogo liberado na aba Jogo 🏃":"Tarefa concluída! ⭐ +10 XP";
    render();
  }catch(e){
    btn.disabled=false;btn.textContent=s.mode==="replace"?"Salvar nova foto":"Concluir com esta foto ⭐";
    document.getElementById("sheetErr").textContent=saveErrorText(e);
  }
}
async function undoCompletion(id){
  const comp=state.completions.find(c=>c.id===id);if(!comp)return;
  if(!confirm(`Desfazer a conclusão da tarefa ${comp.task} da fase ${comp.phase}? A foto será apagada.`))return;
  try{
    if(DEMO){state.completions=state.completions.filter(c=>c.id!==id);demoSave()}
    else{
      const del=await sb.from("completions").delete().eq("id",id);
      if(del.error)throw del.error;
      await sb.storage.from("gabriel-fotos").remove([comp.photo_path]);
      await loadAll();
    }
    state.msg="Conclusão desfeita. Vocês podem refazer a tarefa quando quiserem.";
    render();
  }catch(e){alert("Não consegui desfazer. Tente de novo.")}
}
async function changeWho(id,who){
  try{
    if(DEMO){const c=state.completions.find(x=>x.id===id);if(c)c.accompanied_by=who;demoSave()}
    else{const {error}=await sb.from("completions").update({accompanied_by:who}).eq("id",id);
      if(error)throw error;await loadAll()}
    state.msg=`Acompanhante atualizado: ${who}.`;render();
  }catch(e){alert("Não consegui trocar o acompanhante.");render()}
}
async function addEvent(kind,desc,who,slipId){
  if(DEMO){state.events.push({id:Date.now(),kind,description:desc,registered_by:who,slip_id:slipId,created_at:new Date().toISOString()});demoSave()}
  else{const {error}=await sb.from("events").insert({kind,description:desc,registered_by:who,slip_id:slipId});
    if(error){alert("Não consegui salvar.");return false}await loadAll()}
  return true;
}
async function repair(id){
  const s=state.events.find(e=>e.id===id);
  const who=document.getElementById("repairWho-"+id)?.value||s?.registered_by||"Júlio";
  if(await addEvent("repair","Reparo: "+(s?.description||""),who,id)){
    state.msg="Reparo feito! +10 XP e +1 💎 de volta. 🎉";render()}
}
async function undoSlip(id){
  const s=state.events.find(e=>e.id===id);if(!s)return;
  const rep=state.events.find(e=>e.kind==="repair"&&e.slip_id===id);
  const msg=rep?"Este escorregão já foi reparado. Apagar o registro errado junto com o reparo dele?"
               :"Apagar este registro de escorregão? O XP e o diamante voltam.";
  if(!confirm(msg))return;
  try{
    if(DEMO){state.events=state.events.filter(e=>e.id!==id&&e.id!==rep?.id);demoSave()}
    else{
      if(rep){const d1=await sb.from("events").delete().eq("id",rep.id);if(d1.error)throw d1.error}
      const d2=await sb.from("events").delete().eq("id",id);if(d2.error)throw d2.error;
      await loadAll();
    }
    state.msg="Registro apagado.";render();
  }catch(e){alert("Não consegui apagar o registro.")}
}

// ---------- jogo 3D ----------
let game=null,three=null;
const LANE_X=[-2.25,0,2.25];
const LANE_COLORS=["#ffb3c1","#ffe08a","#a5ddf5"];
const LANE_DARK=[0xd96a82,0xd9a441,0x4f9fc4];
function bindGame(){
  const start=document.getElementById("startGame");if(!start)return;
  const phase=unlockedPhases()[0];if(!phase)return;
  const pool=[...new Set((phase.focus+" A E I O U B M P T L S C G").split(/\s+/).filter(x=>/^[A-Z0-9]{1,2}$/.test(x)))];
  game={phase:phase.n,pool,step:0,score:0,xp:0,lane:1,tried:false,options:[],target:"",
    running:false,locked:false,saved:false,results:[],coins:0};
  init3D();
  start.onclick=()=>{start.disabled=true;start.textContent="Correndo… 🏃";game.running=true;nextStep()};
  document.onkeydown=ev=>{
    if(state.tab!=="jogo"||!game?.running||game.locked)return;
    const k=ev.key.toLowerCase();
    if(ev.key==="ArrowLeft"||k==="a"){ev.preventDefault();moveLane(-1)}
    else if(ev.key==="ArrowRight"||k==="d"){ev.preventDefault();moveLane(1)}
    else if(ev.key===" "||ev.key==="Enter"){ev.preventDefault();stepOn(game.lane)}
    else if(["1","2","3"].includes(ev.key)){game.lane=+ev.key-1;moveLane(0);stepOn(game.lane)}
  };
}
function gameHud(){
  const sc=document.getElementById("gameScore"),dt=document.getElementById("gameDots"),
    bar=document.getElementById("gameBarFill");
  if(sc)sc.textContent=`Tecla ${Math.min(game.step+1,10)} de 10 · Acertos de primeira: ${game.score} · +${game.xp} XP · 🪙 ${game.coins}`;
  if(dt)dt.textContent=game.results.map(r=>r?"⭐":"○").join("")+"○".repeat(Math.max(0,10-game.results.length));
  if(bar)bar.style.width=(game.results.length*10)+"%";
}
function nextStep(){
  if(game.step>=10)return finishGame();
  game.tried=false;game.locked=false;
  game.target=game.pool[Math.floor(Math.random()*game.pool.length)];
  const others=game.pool.filter(x=>x!==game.target).sort(()=>Math.random()-.5).slice(0,2);
  game.options=[game.target,...others].sort(()=>Math.random()-.5);
  document.getElementById("gamePrompt").innerHTML=
    `Pise no <span class="target">${esc(game.target)}</span>!`;
  const keys=document.getElementById("gameKeys");
  keys.innerHTML=game.options.map((o,i)=>`<button data-key="${i}" class="lane${i}${i===game.lane?" sel":""}">${esc(o)}</button>`).join("");
  keys.querySelectorAll("[data-key]").forEach(b=>b.onclick=()=>{game.lane=+b.dataset.key;moveLane(0);stepOn(game.lane)});
  drawKeys3D();gameHud();
}
function moveLane(d){
  game.lane=Math.max(0,Math.min(2,game.lane+d));positionPlayer();
  document.querySelectorAll("#gameKeys [data-key]").forEach((b,i)=>b.classList.toggle("sel",i===game.lane));
}
function stepOn(lane){
  if(!game.running||game.locked)return;
  const prompt=document.getElementById("gamePrompt");
  const btn=document.querySelector(`#gameKeys [data-key="${lane}"]`);
  positionPlayer();
  if(game.options[lane]===game.target){
    game.locked=true;
    const first=!game.tried;
    if(first){game.score++;game.xp+=2}
    game.results.push(first);
    prompt.innerHTML=first?`Isso! Acerto de primeira! 🎉 <span class="target">+2 XP</span>`:"Isso! Você conseguiu! 🎉";
    if(btn)btn.classList.add("good");
    flashKey(lane,true);hopPlayer();burstParticles(lane);game.step++;gameHud();
    setTimeout(()=>{if(game)nextStep()},850);
  }else{
    game.tried=true;
    prompt.innerHTML=`Ops, tropeçou! Pise no <span class="target">${esc(game.target)}</span> 🪨`;
    if(btn){btn.classList.remove("bad");void btn.offsetWidth;btn.classList.add("bad")}
    flashKey(lane,false);tripPlayer();
  }
}
async function finishGame(){
  if(game.saved)return;game.saved=true;game.running=false;game.locked=true;
  const diamond=game.score>=7;
  document.getElementById("gamePrompt").textContent=
    `Corrida terminada: ${game.score}/10 · +${game.xp} XP${diamond?" · +1 💎":""} 🎉`;
  document.getElementById("gameKeys").innerHTML="";
  gameHud();partyPlayer();confetti();burstParticles(1,true);
  try{
    if(DEMO){state.plays.push({id:Date.now(),phase:game.phase,score:game.score,xp_earned:game.xp,
      diamond_earned:diamond,created_at:new Date().toISOString()});demoSave()}
    else{const {error}=await sb.from("game_plays").insert({phase:game.phase,score:game.score,
      xp_earned:game.xp,diamond_earned:diamond});if(error)throw error;await loadAll()}
  }catch(e){/* rodada já jogada nesta fase: não duplica */}
  setTimeout(()=>{state.msg="Rodada registrada! Volte na próxima fase para correr de novo.";render()},2400);
}
function confetti(){
  const el=document.getElementById("game3d");if(!el)return;
  const colors=["#58b368","#ffb703","#7b2ff7","#17b6cf","#e4572e","#ffd166"];
  const box=document.createElement("div");box.className="confetti";
  box.innerHTML=Array.from({length:42},(_,i)=>
    `<i style="left:${(i*37)%100}%;background:${colors[i%6]};animation-delay:${(i%10)*0.09}s"></i>`).join("");
  el.appendChild(box);setTimeout(()=>box.remove(),3200);
}
function init3D(){
  const el=document.getElementById("game3d");if(!el||!window.THREE)return;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x8fd8f2);
  scene.fog=new THREE.Fog(0x8fd8f2,30,58);
  const camera=new THREE.PerspectiveCamera(58,1,.1,120);
  const renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  el.appendChild(renderer.domElement);
  const fit=()=>{
    const w=el.clientWidth||320,h=el.clientHeight||420,aspect=w/h;
    renderer.setSize(w,h);camera.aspect=aspect;
    // celular em pé: câmera mais longe e aberta, Gabriel inteiro e teclas sem corte
    if(aspect<0.85){camera.fov=70;camera.position.set(0,7.6,13.6)}
    else if(aspect<1.25){camera.fov=62;camera.position.set(0,6.9,12.2)}
    else{camera.fov=54;camera.position.set(0,6.1,11.4)}
    camera.lookAt(0,1.15,-4.5);camera.updateProjectionMatrix();if(three)three.baseFov=camera.fov;
  };
  fit();
  scene.add(new THREE.AmbientLight(0xffffff,1.0));
  const sunLight=new THREE.DirectionalLight(0xffffff,.8);sunLight.position.set(6,12,6);scene.add(sunLight);
  const mat=color=>new THREE.MeshLambertMaterial({color});
  const movers=[]; // objetos do cenário que correm para trás e reciclam
  const block=(parent,w,h,d,color,x,y,z,mover)=>{
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));
    m.position.set(x,y,z);parent.add(m);
    if(mover)movers.push({obj:m,span:mover});
    return m};
  // chão lateral fixo (grama escura) + pista de blocos em movimento
  const ground=new THREE.Mesh(new THREE.BoxGeometry(60,.4,90),mat(0x4e8f3a));
  ground.position.set(0,-.55,-22);scene.add(ground);
  const ROWS=24,ROW=2.2,SPAN=ROWS*ROW;
  for(let r=0;r<ROWS;r++){
    const z=7-r*ROW;
    for(let x=-1;x<=1;x++)
      block(scene,2.14,.5,2.14,(x+r)%2?0x63b04b:0x74c257,x*2.25,-.25,z,SPAN);
    block(scene,1.6,.5,2.14,0x9a6b40,-4.35,-.25,z,SPAN);
    block(scene,1.6,.5,2.14,0x9a6b40,4.35,-.25,z,SPAN);
  }
  // árvores variadas, flores, tochas, baú e diamante nas laterais
  const tree=(x,z,s)=>{
    const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);scene.add(g);
    block(g,.55,2.1,.55,0x7a5230,0,1.05,0);
    block(g,2.1,1.7,2.1,0x2f7a33,0,2.9,0);
    block(g,1.5,1.1,1.5,0x3f9e4d,0,4.1,0);
    block(g,.5,.5,.5,0xe4572e,.8,2.5,.9);block(g,.5,.5,.5,0xffb703,-.8,3.3,.9);
    movers.push({obj:g,span:SPAN});return g};
  const deco=(x,z,kind)=>{
    const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
    if(kind==="flor"){block(g,.14,.7,.14,0x2f7a33,0,.35,0);block(g,.55,.55,.55,0xff5d8f,0,.95,0)}
    else if(kind==="tocha"){block(g,.22,1.1,.22,0x7a5230,0,.55,0);block(g,.42,.42,.42,0xffb703,0,1.3,0)}
    else if(kind==="bau"){block(g,1,.75,1,0xb07a3f,0,.38,0);block(g,1.05,.3,1.05,0x8a5a2b,0,.9,0);block(g,.3,.35,.12,0xffd166,0,.75,.55)}
    else{const d=block(g,.65,.65,.65,0x5ee7f2,0,1,0);d.rotation.set(.6,.6,0);g.userData.spin=d}
    movers.push({obj:g,span:SPAN});return g};
  const kinds=["flor","tocha","bau","diamante"];
  for(let i=0;i<12;i++){
    const z=4-i*4.4,side=i%2?1:-1;
    tree(side*(6.6+(i%3)*.9),z,.9+(i%3)*.22);
    deco(-side*5.6,z-2.2,kinds[i%4]);
  }
  // nuvens em bloco e sol quadrado
  const clouds=[];
  for(const [x,y,z] of [[-6,9.5,-14],[5.5,10.5,-22],[0,11,-8],[-3.5,10,-30],[7,9,-34]]){
    const g=new THREE.Group();g.position.set(x,y,z);scene.add(g);
    block(g,4.6,.75,2.1,0xffffff,0,0,0);block(g,2.6,.75,2.1,0xffffff,-.7,.7,0);
    block(g,1.8,.75,2.1,0xf2f8ff,1.4,.7,0);clouds.push(g)}
  block(scene,2.7,2.7,.6,0xffc93c,8.6,9.6,-36);
  block(scene,3.3,3.3,.3,0xffe08a,8.6,9.6,-36.4);
  // arco de chegada colorido (vem vindo e recicla longe)
  const arch=new THREE.Group();arch.position.set(0,0,-34);scene.add(arch);
  for(let i=0;i<5;i++){
    block(arch,1,1,1,i%2?0xffd166:0x7b2ff7,-4.6,.5+i,0);
    block(arch,1,1,1,i%2?0x7b2ff7:0xffd166,4.6,.5+i,0)}
  for(let i=0;i<10;i++)
    block(arch,1,1,1,[0xe4572e,0xffb703,0x58b368,0x17b6cf,0x7b2ff7][i%5],-4.5+i,5.5,0);
  movers.push({obj:arch,span:SPAN,slow:.92});
  // Gabriel em blocos, de costas, menor e centralizado na pista
  const player=new THREE.Group();
  const part=(parent,w,h,d,color,x,y,z)=>{
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));
    m.position.set(x,y,z);parent.add(m);return m};
  const legL=new THREE.Group();legL.position.set(-.23,.88,0);player.add(legL);
  part(legL,.34,.82,.4,0x1d3557,0,-.41,0);part(legL,.36,.18,.58,0xe4572e,0,-.8,-.06);
  const legR=new THREE.Group();legR.position.set(.23,.88,0);player.add(legR);
  part(legR,.34,.82,.4,0x1d3557,0,-.41,0);part(legR,.36,.18,.58,0xe4572e,0,-.8,-.06);
  part(player,.95,1.05,.52,0x17b6cf,0,1.4,0);
  part(player,.97,.22,.54,0x0e7d94,0,.95,0);
  const armL=new THREE.Group();armL.position.set(-.63,1.85,0);player.add(armL);
  part(armL,.3,.92,.36,0x1299b0,0,-.42,0);part(armL,.3,.24,.36,0xf2c48d,0,-.95,0);
  const armR=new THREE.Group();armR.position.set(.63,1.85,0);player.add(armR);
  part(armR,.3,.92,.36,0x1299b0,0,-.42,0);part(armR,.3,.24,.36,0xf2c48d,0,-.95,0);
  part(player,.82,.82,.82,0xf2c48d,0,2.34,0);
  part(player,.88,.32,.88,0x4a3220,0,2.84,0);
  part(player,.88,.62,.2,0x4a3220,0,2.55,.36);
  player.scale.setScalar(.88);player.position.set(0,0,2.6);scene.add(player);
  // placa brilhante sob a fileira atual
  const plate=new THREE.Mesh(new THREE.BoxGeometry(2.45,.14,2.45),
    new THREE.MeshLambertMaterial({color:0xffd166,emissive:0xa87400}));
  plate.position.set(0,.07,-2.7);scene.add(plate);
  // moedas douradas nos trilhos para coletar correndo (visual, sem mudar XP)
  const coins=[];
  for(let i=0;i<26;i++){
    const lane=i%3;
    const m=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.12,20),
      new THREE.MeshLambertMaterial({color:0xffc93c,emissive:0x8a5a00}));
    m.rotation.x=Math.PI/2;
    m.position.set(LANE_X[lane],1.05,-6-Math.floor(i/3)*5.2-(lane*1.4));
    scene.add(m);coins.push({m,lane,taken:false});
  }
  // partículas de festa (pool reutilizável)
  const particles=[];
  for(let i=0;i<70;i++){
    const m=new THREE.Mesh(new THREE.BoxGeometry(.16,.16,.16),
      mat([0x58b368,0xffb703,0x7b2ff7,0x17b6cf,0xe4572e,0xffd166][i%6]));
    m.visible=false;scene.add(m);
    particles.push({m,vx:0,vy:0,vz:0,life:0})}
  three={scene,camera,renderer,player,legL,legR,armL,armR,plate,particles,coins,baseFov:camera.fov,
    keyMeshes:[],hopAt:0,tripAt:0,partyAt:0,laneX:0,fit};
  positionPlayer();
  // tocar/clicar direto na tecla 3D também pisa
  const ray=new THREE.Raycaster(),ptr=new THREE.Vector2();
  let swipeX=null,swipeY=null;
  renderer.domElement.addEventListener("pointerdown",ev=>{swipeX=ev.clientX;swipeY=ev.clientY});
  renderer.domElement.addEventListener("pointerup",ev=>{
    if(!game?.running||game.locked)return;
    const dx=ev.clientX-(swipeX??ev.clientX),dy=ev.clientY-(swipeY??ev.clientY);
    swipeX=swipeY=null;
    // deslizar para o lado troca de trilho, igual runner de celular
    if(Math.abs(dx)>36&&Math.abs(dx)>Math.abs(dy)){moveLane(dx>0?1:-1);return}
    if(dy<-42){stepOn(game.lane);return} // deslizar para cima = pisar/pular na tecla
    const r=renderer.domElement.getBoundingClientRect();
    ptr.x=((ev.clientX-r.left)/r.width)*2-1;ptr.y=-((ev.clientY-r.top)/r.height)*2+1;
    ray.setFromCamera(ptr,camera);
    const hit=ray.intersectObjects(three.keyMeshes)[0];
    if(hit){const lane=three.keyMeshes.indexOf(hit.object);game.lane=lane;moveLane(0);stepOn(lane)}
  });
  let last=performance.now();
  (function animate(){
    if(!document.body.contains(renderer.domElement))return;
    requestAnimationFrame(animate);
    const nowMs=performance.now(),dt=Math.min(.05,(nowMs-last)/1000);last=nowMs;
    const now=Date.now(),t=nowMs/150;
    const running=game&&game.running&&!game.locked;
    const speed=game&&game.running?(running?5.2+game.step*.35:1.6):1.1;
    for(const mv of movers){
      mv.obj.position.z+=speed*dt*(mv.slow||1);
      if(mv.obj.position.z>9)mv.obj.position.z-=mv.span;
      if(mv.obj.userData.spin){mv.obj.userData.spin.rotation.y+=dt*3;
        mv.obj.userData.spin.position.y=1+Math.sin(nowMs/300)*.18}
    }
    clouds.forEach((c,i)=>{c.position.x+=dt*(.25+i*.05);if(c.position.x>13)c.position.x=-13});
    const swing=running?Math.sin(t)*.75:Math.sin(t)*.16;
    three.legL.rotation.x=swing;three.legR.rotation.x=-swing;
    three.armL.rotation.x=-swing;three.armR.rotation.x=swing;
    let y=Math.abs(Math.sin(t))*(running?.3:.1),rotX=running?.12:0,rotY=0;
    const hop=(now-three.hopAt)/700;
    if(hop>=0&&hop<1)y+=Math.sin(hop*Math.PI)*1.25;
    const trip=(now-three.tripAt)/520;
    if(trip>=0&&trip<1)rotX+=Math.sin(trip*Math.PI*2)*.3;
    const party=(now-three.partyAt)/1700;
    if(party>=0&&party<1){rotY=party*Math.PI*4;y+=Math.abs(Math.sin(party*Math.PI*4))*.75}
    three.laneX+=(LANE_X[game?game.lane:1]-three.laneX)*Math.min(1,dt*10);
    three.player.position.x=three.laneX;three.player.position.y=y;
    three.player.rotation.x=rotX;three.player.rotation.y=rotY;
    three.plate.position.x=three.laneX;
    three.plate.material.emissiveIntensity=.65+Math.sin(nowMs/220)*.35;
    for(const m of three.keyMeshes){
      const u=m.userData,age=(now-u.bornAt)/380;
      const pop=age<1?.55+.45*(1-Math.pow(1-age,3)):1;
      let ky=.58*pop,shake=0;
      const press=(now-u.pressAt)/600;
      if(press>=0&&press<1)ky-=Math.sin(press*Math.PI)*.34;
      const sh=(now-u.shakeAt)/450;
      if(sh>=0&&sh<1)shake=Math.sin(sh*Math.PI*6)*.14*(1-sh);
      m.scale.set(pop,pop,pop);m.position.y=ky;
      m.position.x=LANE_X[u.lane]+shake+(u.lane===game?.lane?0:0);
    }
    // moedas vêm na direção do Gabriel; coletou ao passar no trilho dele
    for(const c of three.coins){
      c.m.position.z+=speed*dt;c.m.rotation.z+=dt*5;
      c.m.position.y=1.05+Math.sin(nowMs/260+c.m.position.z)*.12;
      if(!c.taken&&game?.running&&c.lane===game.lane&&Math.abs(c.m.position.z-2.6)<.8){
        c.taken=true;c.m.visible=false;game.coins++;gameHud();
      }
      if(c.m.position.z>8){c.m.position.z-=46;c.taken=false;c.m.visible=true;
        c.lane=Math.floor(Math.random()*3);c.m.position.x=LANE_X[c.lane]}
    }
    // sensação de velocidade: campo de visão abre um pouquinho correndo
    const targetFov=(three.baseFov||58)+(running?4+game.step*.25:0);
    if(Math.abs(camera.fov-targetFov)>.05){camera.fov+=(targetFov-camera.fov)*Math.min(1,dt*4);camera.updateProjectionMatrix()}
    for(const p of three.particles){
      if(p.life<=0)continue;
      p.life-=dt;p.vy-=9.5*dt;
      p.m.position.x+=p.vx*dt;p.m.position.y+=p.vy*dt;p.m.position.z+=p.vz*dt;
      p.m.rotation.x+=dt*7;p.m.rotation.y+=dt*9;
      p.m.visible=p.life>0&&p.m.position.y>-.2;
    }
    renderer.render(scene,camera);
  })();
}
window.addEventListener("resize",()=>{if(three?.fit&&document.getElementById("game3d"))three.fit()});
function keyTexture(label,color){
  const c=document.createElement("canvas");c.width=c.height=512;const x=c.getContext("2d");
  x.fillStyle=color;x.fillRect(0,0,512,512);
  x.fillStyle="#ffffff55";x.fillRect(28,28,456,120);
  x.fillStyle="#00000010";
  for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2)x.fillRect(i*128,j*128,128,128);
  x.strokeStyle="#33241a";x.lineWidth=30;x.strokeRect(16,16,480,480);
  x.fillStyle="#33241a";x.textAlign="center";x.textBaseline="middle";
  x.font=`900 ${label.length>1?250:330}px 'Baloo 2',system-ui,sans-serif`;
  x.fillText(label,256,282);
  const tex=new THREE.CanvasTexture(c);
  tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
  return tex;
}
function drawKeys3D(){
  if(!three)return;
  three.keyMeshes.forEach(m=>{three.scene.remove(m);
    m.material.forEach(mt=>{mt.map?.dispose();mt.dispose()});m.geometry.dispose()});
  three.keyMeshes=[];
  game.options.forEach((label,i)=>{
    const side=new THREE.MeshLambertMaterial({color:LANE_DARK[i]});
    const top=new THREE.MeshLambertMaterial({map:keyTexture(label,LANE_COLORS[i])});
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(2.05,1.15,2.05),
      [side,side,top,side,side,side]); // letra só no topo, sem duplicar na lateral
    mesh.position.set(LANE_X[i],.58,-2.7);
    mesh.userData={lane:i,bornAt:Date.now()+i*90,pressAt:0,shakeAt:0};
    three.scene.add(mesh);three.keyMeshes.push(mesh);
  });
  positionPlayer();
}
function flashKey(lane,good){
  const m=three?.keyMeshes[lane];if(!m)return;
  m.material[2]=new THREE.MeshLambertMaterial(
    {map:keyTexture(game.options[lane],good?"#9be15d":"#f2a0a0")});
  if(good)m.userData.pressAt=Date.now();else m.userData.shakeAt=Date.now();
}
function burstParticles(lane,big){
  if(!three)return;
  let n=big?64:30;
  for(const p of three.particles){
    if(n<=0)break;if(p.life>0)continue;n--;
    p.m.position.set(LANE_X[lane]+(Math.random()-.5)*1.4,1.5,-2.7+(Math.random()-.5)*1.2);
    p.vx=(Math.random()-.5)*4.4;p.vy=3.4+Math.random()*3.6;p.vz=(Math.random()-.5)*3;
    p.life=.8+Math.random()*.6;p.m.visible=true;
  }
}
function positionPlayer(){/* a fileira é seguida suavemente no loop de animação */}
function hopPlayer(){if(three)three.hopAt=Date.now()}
function tripPlayer(){if(three)three.tripAt=Date.now()}
function partyPlayer(){if(three)three.partyAt=Date.now()}


// ---------- início ----------
(async()=>{
  if(sb){
    const {data}=await sb.auth.getSession();
    if(data.session){state.user=data.session.user;try{await loadAll()}catch(e){}}
  }
  render();
})();
