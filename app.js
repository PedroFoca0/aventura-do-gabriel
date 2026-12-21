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
  return `Leia em voz alta: “${task}”. O Gabriel faz na folha impressa ou falando, no ritmo dele. `+
  `Ajude só se ele pedir. Terminou? Tire uma foto juntos para concluir.`;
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
    ${state.msg?`<p class="ok toast celebrate" role="status">${esc(state.msg)}</p>`:""}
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
  <ol class="steps"><li>Digite o <strong>e-mail dos pais</strong>.</li>
  <li>Digite a <strong>senha</strong>.</li>
  <li>Toque no botão verde <strong>Entrar</strong>.</li></ol>
  <form id="loginForm"><label for="loginEmail">1. E-mail dos pais</label>
  <input id="loginEmail" name="email" type="email" required autocomplete="username" inputmode="email" placeholder="exemplo: familia@email.com">
  <label for="loginPass">2. Senha</label>
  <div class="passrow"><input id="loginPass" name="password" type="password" required autocomplete="current-password" placeholder="digite a senha">
  <button type="button" class="ghost showpass" id="showPass">👁️ Ver</button></div>
  <p class="err" id="loginErr" role="alert"></p>
  <button id="loginBtn">${DEMO?"Entrar (demonstração local)":"▶ Entrar na aventura"}</button></form>
  <p class="muted center">Sem login, nenhuma foto aparece. É só para a família. 💚</p></section></div>`;
  document.getElementById("showPass").onclick=ev=>{
    const inp=document.getElementById("loginPass");
    inp.type=inp.type==="password"?"text":"password";
    ev.target.textContent=inp.type==="password"?"👁️ Ver":"🙈 Esconder";inp.focus()};
  document.getElementById("loginForm").onsubmit=async ev=>{
    ev.preventDefault();const f=new FormData(ev.target);
    const btn=document.getElementById("loginBtn");btn.disabled=true;btn.textContent="Entrando… só um instante ⏳";
    try{
      if(DEMO){state.user={email:f.get("email")}}
      else{const {data,error}=await sb.auth.signInWithPassword({email:String(f.get("email")).trim(),password:f.get("password")});
        if(error){const err=new Error("auth");err.cause=error;throw err}
        state.user=data.user}
      await loadAll();state.tab="mapa";render();
    }catch(e){btn.disabled=false;btn.textContent="▶ Entrar na aventura";
      console.error("Erro no login:",e.cause||e);
      document.getElementById("loginErr").textContent=e.message==="auth"
        ?"Senha errada ou e-mail errado. Confira com calma e tente de novo. 🙂"
        :"A senha estava certa, mas não consegui carregar o progresso. Toque em Entrar de novo."}
  };
}

// ---------- fundo de cada capítulo (cenário em blocos, atrás da trilha) ----------
function biomeBg(bi){
  const R=(x,y,w,h,c,o)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"${o?` opacity="${o}"`:""}/>`;
  const cloud=(x,y,s,c)=>R(x,y,86*s,20*s,c||"#ffffff",.92)+R(x+16*s,y-14*s,44*s,16*s,c||"#ffffff",.92)+R(x+8*s,y+16*s,60*s,10*s,c||"#ffffff",.92);
  const sun=(x,y)=>R(x-8,y-8,64,64,"#ffd166",.45)+R(x,y,48,48,"#ffb703")+R(x+8,y+8,32,32,"#ffd166");
  const tree=(x,y,s,leaf,leaf2)=>R(x+26*s,y,18*s,86*s,"#7a4a21")+R(x+30*s,y,7*s,86*s,"#5f3717")
    +R(x,y-64*s,70*s,66*s,leaf)+R(x+8*s,y-78*s,54*s,20*s,leaf)+R(x+10*s,y-52*s,18*s,16*s,leaf2)+R(x+42*s,y-34*s,16*s,14*s,leaf2);
  const pine=(x,y,s,leaf,snow)=>R(x+22*s,y,14*s,52*s,"#6f4c2a")
    +R(x,y-30*s,58*s,34*s,leaf)+R(x+8*s,y-58*s,42*s,32*s,leaf)+R(x+16*s,y-84*s,26*s,30*s,leaf)
    +(snow?R(x+16*s,y-84*s,26*s,10*s,"#ffffff")+R(x+8*s,y-58*s,42*s,8*s,"#ffffff",.85):"");
  const flower=(x,y,c)=>R(x+3,y,4,16,"#2e7d3b")+R(x,y-8,10,10,c)+R(x+3,y-5,4,4,"#fff3b0");
  const tuft=(x,y,c)=>R(x,y,5,16,c)+R(x+8,y-6,5,22,c)+R(x+16,y,5,16,c);
  const bush=(x,y,s,c,c2)=>R(x,y,64*s,34*s,c)+R(x+10*s,y-14*s,44*s,18*s,c)+R(x+12*s,y+6*s,14*s,12*s,c2)+R(x+40*s,y+12*s,12*s,10*s,c2);
  const torch=(x,y)=>R(x-16,y-22,40,52,"#ffd166",.28)+R(x,y,8,34,"#7a4a21")+R(x-3,y-14,14,16,"#ffb703")+R(x,y-9,8,9,"#fff3b0");
  const crystal=(x,y,s,c)=>R(x,y,14*s,44*s,c)+R(x+16*s,y+14*s,11*s,30*s,c)+R(x+3*s,y+4*s,5*s,34*s,"#ffffff",.55);
  const scenes=[
  // 0 Planície das Vogais: sol, nuvens, colinas, árvore, flores
  sun(452,168)+cloud(128,176,1)+cloud(300,140,.75)+cloud(430,262,.7)
    +R(0,612,600,148,"#8fd694")+R(0,612,210,26,"#a5e3a1")+R(390,600,210,38,"#a5e3a1")
    +tree(118,560,1.15,"#3e9b4f","#58b368")+tree(452,586,.85,"#3e9b4f","#58b368")
    +bush(150,648,1,"#58b368","#8fd694")+bush(408,664,.9,"#58b368","#8fd694")
    +flower(196,676,"#ff5d8f")+flower(232,700,"#ffd166")+flower(368,684,"#ff5d8f")+flower(402,708,"#c77dff")
    +tuft(168,716,"#2e7d3b")+tuft(330,726,"#2e7d3b")+tuft(446,720,"#2e7d3b")
    +R(0,724,600,36,"#58b368")+R(0,724,600,10,"#3e9b4f"),
  // 1 Floresta das Letras: árvores densas, cogumelos, vagalumes
  cloud(150,150,.8,"#eaffea")+cloud(410,196,.65,"#eaffea")
    +R(0,600,600,160,"#5da864")+R(0,600,600,22,"#6fbf73")
    +tree(104,520,1.5,"#256b2b","#2f8f3a")+tree(438,506,1.6,"#256b2b","#2f8f3a")
    +pine(196,586,1.1,"#1e5c2e")+pine(386,600,1,"#1e5c2e")
    +bush(128,656,1.1,"#2f8f3a","#58b368")+bush(404,668,1,"#2f8f3a","#58b368")
    +R(206,690,10,18,"#f2e3c6")+R(196,676,30,16,"#e4572e")+R(203,680,6,6,"#ffffff")+R(216,684,5,5,"#ffffff")
    +R(392,706,9,15,"#f2e3c6")+R(384,694,26,14,"#e4572e")+R(391,698,5,5,"#ffffff")
    +flower(262,716,"#ffd166")+flower(330,706,"#ff8fab")+tuft(300,730,"#1e5c2e")+tuft(170,728,"#1e5c2e")
    +R(180,300,7,7,"#fff3b0",.9)+R(428,360,7,7,"#fff3b0",.9)+R(210,470,6,6,"#fff3b0",.8)+R(404,520,6,6,"#fff3b0",.8)
    +R(0,728,600,32,"#3f9e4d")+R(0,728,600,9,"#2e7d3b"),
  // 2 Caverna das Sílabas: estalactites, tochas, cristais, pedra
  R(120,0,34,120,"#453e5c")+R(128,120,18,44,"#453e5c")+R(448,0,38,140,"#453e5c")+R(458,140,18,48,"#453e5c")
    +R(268,0,26,74,"#3a3350")+R(275,74,12,30,"#3a3350")
    +R(96,240,54,520,"#38304e")+R(104,240,14,520,"#453e5c")+R(450,220,54,540,"#38304e")+R(458,220,14,540,"#453e5c")
    +torch(158,330)+torch(434,330)+torch(158,560)+torch(434,560)
    +crystal(168,676,1.1,"#9d6bff")+crystal(398,690,.9,"#4dd8e6")+crystal(214,712,.7,"#4dd8e6")
    +R(150,430,10,10,"#7ee8fa",.85)+R(442,470,10,10,"#ffd166",.85)+R(196,250,8,8,"#c77dff",.8)+R(410,262,8,8,"#7ee8fa",.8)
    +R(0,716,600,44,"#2c2440")+R(0,716,600,10,"#453e5c")
    +R(180,730,26,14,"#453e5c")+R(330,736,32,14,"#453e5c")+R(452,728,24,14,"#453e5c"),
  // 3 Rio das Palavras: água, barquinho, juncos, areia
  sun(140,164)+cloud(300,150,.85)+cloud(438,238,.7)
    +R(0,596,150,164,"#f2d492")+R(450,596,150,164,"#f2d492")
    +R(120,612,360,148,"#4db8e8")+R(120,612,360,16,"#7cc7ec")
    +R(176,656,52,9,"#bdeaff")+R(300,690,64,9,"#bdeaff")+R(214,722,58,9,"#bdeaff")+R(368,648,46,9,"#bdeaff")
    +tree(112,548,1,"#3e9b4f","#58b368")+bush(420,610,.9,"#58b368","#8fd694")
    +R(404,640,64,18,"#a9743f")+R(412,658,48,12,"#8a5a2e")+R(432,596,8,46,"#6f4c2a")
    +R(440,596,34,30,"#ffffff")+R(440,596,34,8,"#ff5d8f")
    +tuft(158,640,"#2e7d3b")+tuft(176,668,"#2e7d3b")+tuft(428,700,"#2e7d3b")
    +R(240,676,34,12,"#58b368")+R(252,668,12,10,"#ff8fab")+R(336,716,30,11,"#58b368")
    +flower(196,716,"#ff5d8f")+flower(392,724,"#ffd166"),
  // 4 Montanha das Palavras: montanhas nevadas, pinheiros, neve
  cloud(140,158,.85)+cloud(408,214,.7)
    +R(60,640,220,120,"#8fa8c4")+R(96,556,148,90,"#a8bed8")+R(132,478,76,84,"#c3d4e8")
    +R(132,478,76,26,"#ffffff")+R(150,504,40,18,"#ffffff")
    +R(330,648,230,112,"#7e97b8")+R(368,566,154,88,"#9db4d0")+R(404,492,82,80,"#bcd0e6")
    +R(404,492,82,24,"#ffffff")+R(424,516,42,16,"#ffffff")
    +R(0,700,600,60,"#eef6fb")+R(0,700,600,12,"#ffffff")
    +pine(140,668,1.05,"#256b5c",1)+pine(420,676,.95,"#256b5c",1)+pine(212,700,.75,"#2e7d6b",1)+pine(356,706,.7,"#2e7d6b",1)
    +R(196,300,8,8,"#ffffff",.95)+R(300,240,7,7,"#ffffff",.9)+R(410,330,8,8,"#ffffff",.95)
    +R(250,420,7,7,"#ffffff",.85)+R(360,452,7,7,"#ffffff",.85)+R(168,520,7,7,"#ffffff",.9)
    +R(268,690,30,26,"#ffffff")+R(275,664,17,17,"#ffffff")+R(281,670,4,4,"#33241a")+R(289,672,10,4,"#e4572e"),
  // 5 Castelo da Celebração: torres, bandeiras, muralha, confetes
  cloud(150,156,.8)+cloud(420,206,.65)
    +R(118,330,74,430,"#b8a6d9")+R(110,306,90,34,"#9d8ac4")+R(122,306,16,20,"#9d8ac4")+R(148,306,16,20,"#9d8ac4")+R(174,306,16,20,"#9d8ac4")
    +R(408,330,74,430,"#b8a6d9")+R(400,306,90,34,"#9d8ac4")+R(412,306,16,20,"#9d8ac4")+R(438,306,16,20,"#9d8ac4")+R(464,306,16,20,"#9d8ac4")
    +R(150,252,8,58,"#6f4c2a")+R(158,252,40,24,"#e4572e")+R(442,252,8,58,"#6f4c2a")+R(450,252,40,24,"#7b2ff7")
    +R(140,420,28,44,"#ffd166")+R(430,420,28,44,"#ffd166")+R(140,560,28,44,"#ffd166")+R(430,560,28,44,"#ffd166")
    +R(192,640,216,120,"#c9b8e6")+R(192,640,216,20,"#9d8ac4")
    +R(206,620,22,24,"#9d8ac4")+R(248,620,22,24,"#9d8ac4")+R(290,620,22,24,"#9d8ac4")+R(332,620,22,24,"#9d8ac4")+R(374,620,22,24,"#9d8ac4")
    +R(272,676,56,84,"#6f4c2a")+R(280,684,40,76,"#8a5a2e")+R(296,716,8,10,"#ffd166")
    +R(0,736,600,24,"#58b368")+R(0,736,600,8,"#3e9b4f")
    +flower(196,726,"#ff5d8f")+flower(392,726,"#ffd166")
    +R(214,300,10,14,"#ff5d8f")+R(300,262,10,14,"#ffd166")+R(386,310,10,14,"#4dd8e6")
    +R(252,380,9,13,"#58b368")+R(348,398,9,13,"#c77dff")+R(298,470,9,13,"#ffb703")
  ];
  return `<div class="biome-bg" aria-hidden="true"><svg viewBox="0 0 600 760" preserveAspectRatio="xMidYMax slice" focusable="false">${scenes[bi]||""}</svg></div>`;
}

// ---------- mapa ----------
function viewMap(){
  const cur=currentPhase(),done=doneCount(),unlocked=unlockedPhases();
  const allDone=done===90;
  const welcome=!localStorage.getItem("gabriel-bemvindo")?`<section class="card welcome pop">
  <h2>👋 Olá, Júlio e Adriana!</h2>
  <ol class="steps"><li>Toquem no botão verde <strong>Começar a missão de hoje</strong>.</li>
  <li>Façam as <strong>3 tarefinhas</strong> com o Gabriel, na folha impressa.</li>
  <li>Tirem uma <strong>foto juntos</strong> em cada tarefa para concluir. Depois o jogo libera! 🏃</li></ol>
  <button class="bigbtn" id="welcomeOk">Entendi, vamos começar ▶</button></section>`:"";
  const nextStep=allDone?`<section class="card nextstep pop"><h2>🎉 Aventura completa!</h2>
  <p>Vocês fizeram tudo! Vejam as fotos na trajetória.</p>
  <button class="bigbtn" data-goto="trajetoria">📸 Ver as fotos da aventura</button></section>`
  :unlocked.length?`<section class="card nextstep pop"><h2>🏃 O jogo está liberado!</h2>
  <p>As tarefas estão prontas. Agora é a vez de jogar.</p>
  <button class="bigbtn purple" data-goto="jogo">▶ Jogar agora</button></section>`
  :`<section class="card nextstep pop"><h2>👉 O que fazer agora</h2>
  <ol class="steps"><li>Toquem em <strong>Começar a missão de hoje</strong>.</li>
  <li>Façam a tarefinha com o Gabriel.</li>
  <li>Tirem a <strong>foto juntos</strong> e toquem em concluir.</li></ol></section>`;
  return `${welcome}${nextStep}<button class="mission pop" data-phase="${cur}">${allDone?"🏆 Ver a última fase":phaseDone(cur)>0?"▶ Continuar a missão de hoje":"▶ Começar a missão de hoje"} · Fase ${cur} de 30 — ${esc(PHASES[cur-1].title)}
  <small>${allDone?"Aventura completa! 🎉":`${phaseDone(cur)} de 3 tarefas prontas · 10 a 15 minutinhos, juntos`}</small></button>
  <button class="${unlocked.length?"gamebtn":"gamebtn locked"}" data-goto="jogo">${unlocked.length?
    `▶ Jogar agora — Corrida das Letras liberada! 🏃`:
    `🔒 Jogo trancado — faltam ${3-phaseDone(cur)} tarefa(s) com foto para liberar`}</button>
  <section class="card present pop"><h2>🎁 Presente ao completar 100%!</h2>
  <p>Se o Gabriel completar 100% da aventura — todas as 90 tarefas — ele ganha um presente!</p>
  <div class="bar"><i style="width:${done/90*100}%"></i><span class="giftmark">🎁</span></div>
  <p class="muted">0 tarefas <span style="float:right">100% · 90 tarefas</span></p>
  <p><strong>${allDone?"Presente desbloqueado! Hora de entregar o presente! 🎉":`Faltam ${90-done} tarefas para completar 100% (${done}/90)`}</strong>
  <span class="pill">${Math.round(done/90*100)}%</span></p></section>
  ${BIOMES.map((b,bi)=>`<section class="biome b${bi}">${biomeBg(bi)}<h3><span class="chip ${BIOME_TEX[bi]}"></span>${BIOME_ICON[bi]} ${esc(b)}</h3>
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
  <ol class="steps"><li>Um adulto <strong>lê em voz alta</strong> o que fazer.</li>
  <li>O Gabriel faz na <strong>folha impressa</strong> ou falando.</li>
  <li>Vocês tiram uma <strong>foto juntos</strong> e tocam no botão verde.</li></ol>
  <div class="segs">${[0,1,2].map(i=>`<i class="${d>i?"on":""}"></i>`).join("")}</div>
  <p class="muted"><strong>${d} de 3</strong> tarefas prontas nesta fase</p>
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
    const isNext=p.tasks.findIndex((_,j)=>!state.completions.some(c=>c.phase===n&&c.task===j+1))===i;
    return `<div class="task ${isNext?"next":""}" ${isNext?'id="nextTask"':""}><div style="flex:1;min-width:0">
      ${isNext?'<p class="nexttag">👉 Agora é esta tarefa</p>':""}
      <h3>${i+1}. ${esc(task)}</h3>
      <p class="instr">📖 ${esc(instruction(p,task))}</p>
      <button class="bigphoto" data-photo="${i}">📸 Tirar foto e concluir esta tarefa</button>
      </div></div>`;
  }).join("")}
  ${d===3?`<p class="ok banner celebrate">🎉 Fase completa! Vocês ganharam 1 diamante 💎 ⭐⭐⭐</p>
  <button class="gamebtn" data-goto="jogo">▶ Jogar agora 🏃</button>
  <button class="ghost bigbtn" data-back>🗺️ Voltar ao mapa</button>`:""}
  </section>`;
}

// ---------- folha de foto ----------
function viewSheet(){
  const s=state.sheet,p=PHASES[s.phase-1];
  return `<div class="sheetback" id="sheetBack"><section class="sheet" role="dialog" aria-label="Foto da tarefa">
  <h2>📸 ${s.mode==="replace"?"Trocar a foto":"Foto juntos!"}</h2>
  <p>Fase ${s.phase} · Tarefa ${s.task+1}: <strong>${esc(p.tasks[s.task])}</strong></p>
  <ol class="steps"><li>Toque em <strong>Câmera</strong> para tirar a foto agora, ou em <strong>Galeria</strong> para escolher uma foto pronta.</li>
  <li>Confira se a foto apareceu aqui embaixo.</li>
  <li>Toque no botão amarelo <strong>Concluir com esta foto</strong>.</li></ol>
  ${s.preview?`<img class="preview" src="${esc(s.preview)}" alt="Prévia da foto escolhida">`
    :`<p class="photohint">📸 A foto vai aparecer aqui.</p>`}
  <div class="row">
    <button id="sheetCamera">📷 Tirar foto agora</button>
    <button class="purple" id="sheetGallery">🖼️ Escolher da galeria</button>
  </div>
  <input type="file" id="sheetFileCamera" accept="image/*" capture="environment" hidden>
  <input type="file" id="sheetFileGallery" accept="image/*" hidden>
  <label>Quem fez a tarefa junto com o Gabriel?
    <select id="sheetWho">${["Júlio","Adriana","Júlio e Adriana"].map(w=>
      `<option ${w===s.who?"selected":""}>${w}</option>`).join("")}</select></label>
  <p class="err" id="sheetErr"></p>
  ${s.file?"":'<p class="muted center">Primeiro escolha a foto para o botão amarelo liberar. 👆</p>'}
  <div class="row"><button class="ghost" id="sheetCancel">Voltar</button>
  <button class="gold" id="sheetConfirm" ${s.file?"":"disabled"}>${s.mode==="replace"?"Salvar nova foto":"⭐ Concluir com esta foto"}</button></div>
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
  return `<section class="card pinwrap pop"><h2>🔒 Área só dos adultos</h2>
  <p>Esta parte é só para o Júlio e a Adriana. O Gabriel não precisa entrar aqui.</p>
  ${creating?`<ol class="steps"><li>Escolham <strong>4 números</strong> fáceis de lembrar.</li>
  <li>Toquem nos números aqui embaixo.</li>
  <li>Toquem nos <strong>mesmos 4 números de novo</strong> para confirmar.</li></ol>
  <p>${state.pinHash?"Criando o novo PIN:":"Primeira vez aqui: vocês criam o PIN agora. Guardem bem!"}</p>`
  :`<p>Toquem nos <strong>4 números do PIN</strong> para abrir.</p>`}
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
      err.textContent="Agora toquem nos mesmos 4 números de novo para confirmar. 👍";err.className="muted";return}
    if(creating&&entered!==first){first=null;entered="";show();dots.classList.add("shake");
      err.textContent="Os números não foram iguais. Vamos começar de novo, com calma.";err.className="err";return}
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
        err.textContent=`PIN errado. Confira os números e tente de novo.`;err.className="err"}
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
  <p><strong>O que é?</strong> Quando o Gabriel quebra um combinado, vocês registram aqui.
  Ele perde <strong>10 XP e 1 diamante 💎</strong>, mas <strong>não perde nenhuma tarefa nem foto</strong>.</p>
  <p><strong>Como recupera?</strong> Fazendo uma boa ação combinada com vocês — aí tocam em
  <strong>Reparar</strong> aqui embaixo e ele ganha tudo de volta. 💪</p>
  <ol class="steps"><li>Escolham quem está registrando.</li>
  <li>Escolham o que aconteceu.</li>
  <li>Toquem no botão laranja <strong>Registrar escorregão</strong>.</li></ol>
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
    <button class="bigbtn" data-repair="${s.id}">🔧 Ele reparou! Devolver XP e diamante</button></div>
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
  <h3>📖 Como funciona, passo a passo</h3>
  <ol class="steps"><li>Escolham um <strong>horário tranquilo</strong>, sem pressa.</li>
  <li>Um adulto <strong>lê em voz alta</strong> a tarefinha.</li>
  <li>O Gabriel faz na <strong>folha impressa</strong>, por 10 a 15 minutinhos.</li>
  <li>Tirem uma <strong>foto juntos</strong> e toquem em concluir. Cada foto vale +10 XP ⭐.</li>
  <li>Fez as 3 tarefas do dia? Ganha <strong>1 diamante 💎</strong> e o <strong>jogo libera</strong> 🏃.</li></ol>
  <p>Sem nota, sem comparação e sem pressa: pular um dia não estraga nada. As fotos ficam só aqui, com o login de vocês. Na Fase 13, tesoura só sem ponta e com um adulto ao lado. ✂️</p>
  <h3>🏃 Corrida das Letras — pula com a letra certa</h3>
  <p>Libera após as 3 tarefas do dia com foto, 1 rodada por dia completo. O Gabriel corre de lado, igual ao joguinho do dinossauro sem internet: quando o obstáculo vem, ele só pula clicando na letra certa. Conforme avança, o bioma muda. Celular: tocar no botão da letra. Computador: tecla da letra, 1/2/3, ou setas para escolher e espaço/Enter para pular. Acerto de primeira +2 XP, 7+ acertos +1 diamante, errar só tropeça. O jogo não conta para o presente.</p>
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
  if(!next)return `<section class="card pop"><h2>🏃 Corrida das Letras</h2>
    <div class="lockedgame"><div class="big">🔒🏃</div>
    <p>O jogo ainda está <strong>trancado 🔒</strong>.</p>
    <ol class="steps"><li>Façam as <strong>3 tarefas do dia</strong> com o Gabriel.</li>
    <li>Tirem a <strong>foto juntos</strong> em cada uma.</li>
    <li>Voltem aqui: o jogo libera sozinho! 🏃</li></ol>
    <div class="segs" style="max-width:340px;margin:12px auto">${[0,1,2].map(i=>`<i class="${phaseDone(cur)>i?"on":""}"></i>`).join("")}</div>
    <p><strong>Progresso da Fase ${cur} (${esc(PHASES[cur-1].title)}): ${phaseDone(cur)}/3</strong></p>
    <button class="bigbtn" data-phase="${cur}">▶ Começar a missão de hoje</button></div>${history}</section>`;
  return `<section class="card pop"><h2>🏃 Corrida das Letras — Fase ${next.n}: ${esc(next.title)}</h2>
  <p class="center">O Gabriel corre de lado, igual ao joguinho do dinossauro sem internet!
  Quando o obstáculo vem, <strong>clique na letra certa para ele pular</strong>.
  Conforme ele avança, o <strong>bioma muda</strong>: planície, floresta, caverna, rio, montanha e castelo.
  No computador: <strong>tecla da letra</strong>, <strong>1/2/3</strong>, ou <strong>setas</strong> para escolher e <strong>espaço/Enter</strong> para pular.</p>
  <div class="prompt" id="gamePrompt">Pronto para correr?</div>
  <div class="gamebar"><i id="gameBarFill"></i></div>
  <p class="scorehud" id="gameScore">Pulo 1 de 10 · Acertos de primeira: 0 · +0 XP · 🪙 0</p>
  <p class="dots10" id="gameDots">${"○".repeat(10)}</p>
  <div id="gameStage"><canvas id="gameCanvas" width="960" height="420" aria-label="Gabriel correndo de lado; clique na letra certa para pular o obstáculo"></canvas></div>
  <div class="keys" id="gameKeys"></div>
  <ol class="steps"><li>Toquem em <strong>Começar a corrida</strong>.</li>
  <li>Olhem a letra pedida no aviso grande.</li>
  <li>Toquem no <strong>botão com a mesma letra</strong> para o Gabriel pular.</li></ol>
  <p class="center"><button id="startGame" class="gold bigbtn">▶ Começar a corrida</button></p>
  <p class="muted center">10 pulos · acerto de primeira +2 XP · 7+ acertos +1 💎 · errar só tropeça, sem perder nada</p>
  ${history}</section>`;
}

// ---------- ações ----------
function bind(){
  const wok=document.getElementById("welcomeOk");
  if(wok)wok.onclick=()=>{localStorage.setItem("gabriel-bemvindo","1");render();
    document.querySelector(".mission")?.scrollIntoView({behavior:"smooth",block:"center"})};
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
    return "Não consegui salvar a foto. Avise o Pedro, por favor — é um ajuste no site, não é culpa de vocês.";
  if(code==="23505"||/duplicate|unique/i.test(msg))
    return "Esta tarefa já estava pronta. Feche esta janelinha e veja no mapa.";
  if(/jwt|token|session/i.test(msg))
    return "O login venceu. Saia e entre de novo com o e-mail e a senha dos pais.";
  if(/payload|too large|exceeded/i.test(msg))
    return "A foto ficou muito grande. Tire outra foto e tente de novo.";
  if(/row-level security|unauthorized|403/i.test(msg))
    return "Não consegui salvar. Confira se entrou com o login dos pais e tente de novo.";
  return "Não consegui salvar a foto. Tente de novo; se repetir, tire um print desta tela e mande para o Pedro.";
}
async function confirmSheet(btn){
  const s=state.sheet;if(!s||!s.file)return;
  const who=document.getElementById("sheetWho").value;
  btn.disabled=true;btn.textContent="Salvando a foto… não feche ⏳";
  const cancel=document.getElementById("sheetCancel");if(cancel)cancel.disabled=true;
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
      phaseDone(phase)===3?"🎉 Fase completa! +1 💎 O jogo liberou: toque em Jogar agora!":"⭐ Tarefa concluída! +10 XP. Muito bem!";
    render();
  }catch(e){
    btn.disabled=false;btn.textContent=s.mode==="replace"?"Salvar nova foto":"⭐ Concluir com esta foto";
    const cancel=document.getElementById("sheetCancel");if(cancel)cancel.disabled=false;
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

// ---------- jogo: pula com a letra certa (pegada dinossauro sem internet) ----------
let game=null;
const GAME_BIOMES=[
  {name:"Planície das Vogais",icon:"🌱",sky:"#8fd8f2",sky2:"#cdeffd",far:"#7ec850",ground:"#58b368",ground2:"#3f9e4d",dirt:"#9a6b40",obstacle:"cacto",obName:"cacto de blocos"},
  {name:"Floresta das Letras",icon:"🌲",sky:"#a5e8c8",sky2:"#e2f7d9",far:"#2f7a33",ground:"#3f9e4d",ground2:"#2f7a33",dirt:"#7a5230",obstacle:"tronco",obName:"tronco"},
  {name:"Caverna das Sílabas",icon:"⛏️",sky:"#241a38",sky2:"#3a2a55",far:"#171126",ground:"#6b6f7a",ground2:"#4c4f59",dirt:"#33363f",obstacle:"creeper",obName:"bloco creeper"},
  {name:"Rio das Palavras",icon:"🏖️",sky:"#8fd8f2",sky2:"#d8f6ff",far:"#17b6cf",ground:"#f2d492",ground2:"#e3bd72",dirt:"#17b6cf",obstacle:"pedra",obName:"pedra do rio"},
  {name:"Montanha das Palavras",icon:"🏔️",sky:"#cfe9ff",sky2:"#ffffff",far:"#9db8d2",ground:"#ffffff",ground2:"#dcecf7",dirt:"#8aa3b8",obstacle:"neve",obName:"bloco de neve"},
  {name:"Castelo da Celebração",icon:"🏰",sky:"#ffb36b",sky2:"#ffe3ae",far:"#7b4a8f",ground:"#8a6bb8",ground2:"#6d4f9e",dirt:"#4c3570",obstacle:"bau",obName:"baú do castelo"}
];
const GAME_BIOME_STEPS=[0,0,1,1,2,2,3,3,4,5]; // bioma muda conforme avança na rodada
function bindGame(){
  const start=document.getElementById("startGame");if(!start)return;
  const phase=unlockedPhases()[0];if(!phase)return;
  const pool=[...new Set((phase.focus+" A E I O U B M P T L S C G").split(/\s+/).filter(x=>/^[A-Z0-9]{1,2}$/.test(x)))];
  game={phase:phase.n,pool,step:0,score:0,xp:0,coins:0,sel:1,tried:false,options:[],target:"",
    running:false,locked:false,saved:false,results:[],obsX:1100,jumpT:-1,tripT:-1,partyT:-1,
    scroll:0,lastTs:0,raf:0,coinTaken:false,biome:0};
  initGameCanvas();
  start.onclick=()=>{start.disabled=true;start.textContent="Correndo… 🏃";game.running=true;nextStep()};
  document.onkeydown=ev=>{
    if(state.tab!=="jogo"||!game?.running||game.locked)return;
    const k=ev.key.toLowerCase();
    if(ev.key==="ArrowLeft"||k==="a"&&game.options.every(o=>o.toLowerCase()!=="a")){ev.preventDefault();moveSel(-1)}
    else if(ev.key==="ArrowRight"){ev.preventDefault();moveSel(1)}
    else if(ev.key===" "||ev.key==="Enter"||ev.key==="ArrowUp"){ev.preventDefault();jumpWith(game.sel)}
    else if(["1","2","3"].includes(ev.key)){game.sel=+ev.key-1;moveSel(0);jumpWith(game.sel)}
    else{
      const i=game.options.findIndex(o=>o.toLowerCase()===k);
      if(i>=0){game.sel=i;moveSel(0);jumpWith(i)}
    }
  };
}
function gameHud(){
  const sc=document.getElementById("gameScore"),dt=document.getElementById("gameDots"),
    bar=document.getElementById("gameBarFill");
  if(sc)sc.textContent=`Pulo ${Math.min(game.step+1,10)} de 10 · Acertos de primeira: ${game.score} · +${game.xp} XP · 🪙 ${game.coins}`;
  if(dt)dt.textContent=game.results.map(r=>r?"⭐":"○").join("")+"○".repeat(Math.max(0,10-game.results.length));
  if(bar)bar.style.width=(game.results.length*10)+"%";
}
function nextStep(){
  if(game.step>=10)return finishGame();
  game.tried=false;game.locked=false;game.jumpT=-1;game.coinTaken=false;
  game.biome=GAME_BIOME_STEPS[game.step];
  game.obsX=1040;
  game.target=game.pool[Math.floor(Math.random()*game.pool.length)];
  const others=game.pool.filter(x=>x!==game.target).sort(()=>Math.random()-.5).slice(0,2);
  game.options=[game.target,...others].sort(()=>Math.random()-.5);
  const b=GAME_BIOMES[game.biome];
  document.getElementById("gamePrompt").innerHTML=
    `${b.icon} ${esc(b.name)} — pule com o <span class="target">${esc(game.target)}</span>!`;
  const keys=document.getElementById("gameKeys");
  keys.innerHTML=game.options.map((o,i)=>`<button data-key="${i}" class="lane${i}${i===game.sel?" sel":""}">${esc(o)}</button>`).join("");
  keys.querySelectorAll("[data-key]").forEach(btn=>btn.onclick=()=>{game.sel=+btn.dataset.key;moveSel(0);jumpWith(game.sel)});
  gameHud();
}
function moveSel(d){
  game.sel=Math.max(0,Math.min(2,game.sel+d));
  document.querySelectorAll("#gameKeys [data-key]").forEach((b,i)=>b.classList.toggle("sel",i===game.sel));
}
function jumpWith(i){
  if(!game.running||game.locked)return;
  const prompt=document.getElementById("gamePrompt");
  const btn=document.querySelector(`#gameKeys [data-key="${i}"]`);
  if(game.options[i]===game.target){
    game.locked=true;game.jumpT=0;
    // sincroniza: o obstáculo passa por baixo durante o pulo, clicando cedo ou tarde
    game.jumpSpeed=Math.max(260,(game.obsX-(PLAYER_X-170))/0.95);
    const first=!game.tried;
    if(first){game.score++;game.xp+=2}
    game.results.push(first);
    prompt.innerHTML=first?`Isso! Pulou com o <span class="target">${esc(game.target)}</span>! 🎉 +2 XP`:"Isso! Você conseguiu pular! 🎉";
    if(btn)btn.classList.add("good");
    game.step++;gameHud();
    setTimeout(()=>{if(game&&game.running)nextStep()},1050);
  }else{
    game.tried=true;game.tripT=0;
    game.obsX=Math.min(1040,game.obsX+180); // obstáculo recua um pouquinho: dá tempo de tentar de novo
    prompt.innerHTML=`Ops, tropeçou! Pule com o <span class="target">${esc(game.target)}</span> 🪨`;
    if(btn){btn.classList.remove("bad");void btn.offsetWidth;btn.classList.add("bad")}
  }
}
async function finishGame(){
  if(game.saved)return;game.saved=true;game.running=false;game.locked=true;game.partyT=0;
  const diamond=game.score>=7;
  document.getElementById("gamePrompt").textContent=
    `Corrida terminada: ${game.score}/10 · +${game.xp} XP${diamond?" · +1 💎":""} 🎉`;
  document.getElementById("gameKeys").innerHTML="";
  gameHud();confetti();
  try{
    if(DEMO){state.plays.push({id:Date.now(),phase:game.phase,score:game.score,xp_earned:game.xp,
      diamond_earned:diamond,created_at:new Date().toISOString()});demoSave()}
    else{const {error}=await sb.from("game_plays").insert({phase:game.phase,score:game.score,
      xp_earned:game.xp,diamond_earned:diamond});if(error)throw error;await loadAll()}
  }catch(e){/* rodada já jogada nesta fase: não duplica */}
  setTimeout(()=>{state.msg="Rodada registrada! Volte na próxima fase para correr de novo.";render()},2600);
}
function confetti(){
  const el=document.getElementById("gameStage");if(!el)return;
  const colors=["#58b368","#ffb703","#7b2ff7","#17b6cf","#e4572e","#ffd166"];
  const box=document.createElement("div");box.className="confetti";
  box.innerHTML=Array.from({length:42},(_,i)=>
    `<i style="left:${(i*37)%100}%;background:${colors[i%6]};animation-delay:${(i%10)*0.09}s"></i>`).join("");
  el.appendChild(box);setTimeout(()=>box.remove(),3200);
}
// ---------- desenho 2D lateral, leve e nítido ----------
const GW=960,GH=420,GROUND_Y=336,PLAYER_X=170;
function initGameCanvas(){
  const cv=document.getElementById("gameCanvas");if(!cv)return;
  const dpr=Math.min(window.devicePixelRatio||1,2);
  cv.width=GW*dpr;cv.height=GH*dpr;
  const ctx=cv.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);
  game.ctx=ctx;game.lastTs=performance.now();
  const loop=ts=>{
    if(!document.body.contains(cv))return;
    const dt=Math.min(.05,(ts-game.lastTs)/1000);game.lastTs=ts;
    updateGame(dt,ts);drawGame(ts);
    game.raf=requestAnimationFrame(loop);
  };
  game.raf=requestAnimationFrame(loop);
}
function updateGame(dt,ts){
  const speed=game.running?150+game.step*14:70; // velocidade sobe aos poucos
  game.scroll=(game.scroll+speed*dt)%960;
  if(game.jumpT>=0)game.jumpT+=dt/0.95;
  if(game.tripT>=0){game.tripT+=dt/0.55;if(game.tripT>1)game.tripT=-1}
  if(game.partyT>=0)game.partyT+=dt/1.8;
  if(!game.running||game.locked&&game.jumpT<0)return;
  if(game.jumpT>=0&&game.jumpT<1){
    // durante o pulo o obstáculo passa por baixo do Gabriel
    game.obsX-=(game.jumpSpeed||speed*2.1)*dt;
    if(!game.coinTaken&&game.obsX<PLAYER_X+40){game.coinTaken=true;game.coins++;gameHud()}
  }else if(game.running&&!game.locked){
    game.obsX-=speed*dt;
    if(game.obsX<PLAYER_X+34){ // chegou sem pular: tropeça leve e o obstáculo volta um pouco
      game.tried=true;game.tripT=0;game.obsX=PLAYER_X+430;
      const prompt=document.getElementById("gamePrompt");
      if(prompt)prompt.innerHTML=`Ops, tropeçou! Pule com o <span class="target">${esc(game.target)}</span> 🪨`;
    }
  }
}
function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function blockRect(ctx,x,y,w,h,color,line){
  ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
  if(line){ctx.strokeStyle=line;ctx.lineWidth=3;ctx.strokeRect(x+1.5,y+1.5,w-3,h-3)}
}
function drawGame(ts){
  const ctx=game.ctx;if(!ctx)return;
  const b=GAME_BIOMES[game.biome];
  const grad=ctx.createLinearGradient(0,0,0,GH);
  grad.addColorStop(0,b.sky);grad.addColorStop(1,b.sky2);
  ctx.fillStyle=grad;ctx.fillRect(0,0,GW,GH);
  drawScenery(ctx,b,ts);
  drawGround(ctx,b);
  drawCoin(ctx,ts);
  drawObstacle(ctx,b,ts);
  drawGabriel(ctx,ts);
  // placa do bioma
  ctx.font="800 25px 'Baloo 2',system-ui,sans-serif";
  const label=`${b.icon} ${b.name}`;
  const w=ctx.measureText(label).width+34;
  ctx.fillStyle="#ffffffdd";rr(ctx,18,16,w,42,12);ctx.fill();
  ctx.strokeStyle="#33241a";ctx.lineWidth=3;ctx.stroke();
  ctx.fillStyle="#33241a";ctx.textBaseline="middle";ctx.fillText(label,35,38);
}
function drawScenery(ctx,b,ts){
  const off=game.scroll;
  if(game.biome===2){ // caverna: teto de pedra, estalactites e tochas
    ctx.fillStyle=b.far;ctx.fillRect(0,0,GW,64);
    for(let i=0;i<14;i++){
      const x=((i*137-off*.55)%(GW+160)+GW+160)%(GW+160)-80;
      ctx.fillStyle="#4c4f59";ctx.beginPath();
      ctx.moveTo(x,60);ctx.lineTo(x+26,60);ctx.lineTo(x+13,60+44+(i%3)*18);ctx.fill();
    }
    for(let i=0;i<5;i++){
      const x=((i*260-off*.8)%(GW+240)+GW+240)%(GW+240)-120;
      blockRect(ctx,x,232,10,44,"#7a5230");
      const flick=3+Math.sin(ts/90+i)*2;
      ctx.fillStyle="#ffb703";ctx.beginPath();ctx.arc(x+5,224,13+flick,0,7);ctx.fill();
      ctx.fillStyle="#fff3b0";ctx.beginPath();ctx.arc(x+5,224,6,0,7);ctx.fill();
    }
    return;
  }
  // sol quadrado e nuvens em bloco
  blockRect(ctx,842,34,58,58,"#ffc93c","#e0a100");
  ctx.fillStyle="#ffffff";
  for(let i=0;i<5;i++){
    const x=((i*300-off*.35)%(GW+320)+GW+320)%(GW+320)-180,y=42+(i%3)*34;
    ctx.fillRect(x,y,128,30);ctx.fillRect(x+24,y-20,71,24);ctx.fillRect(x+52,y+24,58,18);
  }
  // fundo do bioma rolando devagar
  for(let i=0;i<8;i++){
    const x=((i*190-off*.6)%(GW+260)+GW+260)%(GW+260)-150;
    if(game.biome===5){ // castelo ao fundo
      ctx.fillStyle=b.far;
      ctx.fillRect(x,150,110,186);ctx.fillRect(x-16,118,42,218);ctx.fillRect(x+84,118,42,218);
      for(let k=0;k<4;k++)ctx.fillRect(x+4+k*28,128,18,24);
      ctx.fillStyle="#ffd166";ctx.fillRect(x+42,196,26,38);ctx.fillRect(x-4,168,18,26);ctx.fillRect(x+96,168,18,26);
      ctx.fillStyle="#e4572e";ctx.beginPath();ctx.moveTo(x+55,92);ctx.lineTo(x+55,128);ctx.lineTo(x+92,110);ctx.fill();
    }else if(game.biome===4){ // montanhas com neve
      ctx.fillStyle=b.far;ctx.beginPath();
      ctx.moveTo(x-40,GROUND_Y);ctx.lineTo(x+70,120+(i%3)*26);ctx.lineTo(x+180,GROUND_Y);ctx.fill();
      ctx.fillStyle="#ffffff";ctx.beginPath();
      const top=120+(i%3)*26;
      ctx.moveTo(x+42,top+44);ctx.lineTo(x+70,top);ctx.lineTo(x+98,top+44);
      ctx.lineTo(x+84,top+34);ctx.lineTo(x+70,top+48);ctx.lineTo(x+56,top+34);ctx.fill();
    }else if(game.biome===3){ // rio ao fundo com barquinho
      ctx.fillStyle="#17b6cf";ctx.fillRect(0,272,GW,64);
      ctx.fillStyle="#ffffff88";
      for(let k=0;k<10;k++)ctx.fillRect(((k*170-off*1.2)%(GW+160)+GW+160)%(GW+160)-80,288+(k%3)*15,64,7);
      ctx.fillStyle="#7a5230";ctx.fillRect(x,238,92,20);
      ctx.fillStyle="#ffffff";ctx.beginPath();ctx.moveTo(x+46,238);ctx.lineTo(x+46,182);ctx.lineTo(x+86,238);ctx.fill();
    }else{ // planície e floresta: colinas e árvores em bloco
      ctx.fillStyle=b.far;ctx.beginPath();
      ctx.ellipse(x+70,GROUND_Y+16,150,74,0,Math.PI,0);ctx.fill();
      const s=game.biome===1?1.25:.9;
      blockRect(ctx,x+58,GROUND_Y-86*s,18,86*s,"#7a5230");
      blockRect(ctx,x+16,GROUND_Y-168*s,102*s,92*s,game.biome===1?"#2f7a33":"#3f9e4d","#256b2b");
      blockRect(ctx,x+36,GROUND_Y-204*s,62*s,48*s,"#58b368","#256b2b");
      if(game.biome===0){ctx.fillStyle="#ff5d8f";ctx.fillRect(x+30,GROUND_Y-130,14,14);ctx.fillRect(x+88,GROUND_Y-104,14,14)}
    }
  }
}
function drawGround(ctx,b){
  const off=game.scroll%64;
  for(let x=-64;x<GW+64;x+=64){
    const gx=x-off;
    blockRect(ctx,gx,GROUND_Y,64,26,b.ground);
    blockRect(ctx,gx,GROUND_Y+26,64,GH-GROUND_Y-26,b.dirt);
    ctx.fillStyle=b.ground2;ctx.fillRect(gx,GROUND_Y+20,64,7);
    ctx.fillStyle="#00000018";
    ctx.fillRect(gx+10,GROUND_Y+44,14,10);ctx.fillRect(gx+38,GROUND_Y+64,14,10);
    ctx.strokeStyle="#00000022";ctx.lineWidth=2;
    ctx.strokeRect(gx+1,GROUND_Y+1,62,GH-GROUND_Y-2);
  }
  ctx.fillStyle="#33241a";ctx.fillRect(0,GROUND_Y-3,GW,5);
}
function drawCoin(ctx,ts){
  if(!game.running||game.coinTaken||game.step>=10)return;
  const x=game.obsX+26,y=GROUND_Y-158+Math.sin(ts/240)*7;
  ctx.fillStyle="#ffc93c";ctx.beginPath();ctx.arc(x,y,21,0,7);ctx.fill();
  ctx.strokeStyle="#b97e06";ctx.lineWidth=5;ctx.stroke();
  ctx.fillStyle="#fff3b0";ctx.beginPath();ctx.arc(x,y,11,0,7);ctx.fill();
}
function drawObstacle(ctx,b,ts){
  const x=game.obsX,y=GROUND_Y;
  if(x>GW+90||x<-120)return;
  ctx.fillStyle="#00000028";ctx.beginPath();ctx.ellipse(x+30,y+7,42,9,0,0,7);ctx.fill();
  if(b.obstacle==="cacto"){
    blockRect(ctx,x+14,y-104,34,104,"#2f9e44","#1e6b2d");
    blockRect(ctx,x-8,y-78,22,16,"#2f9e44","#1e6b2d");blockRect(ctx,x-8,y-104,16,42,"#2f9e44","#1e6b2d");
    blockRect(ctx,x+48,y-64,22,16,"#2f9e44","#1e6b2d");blockRect(ctx,x+54,y-92,16,44,"#2f9e44","#1e6b2d");
    ctx.fillStyle="#ff5d8f";ctx.fillRect(x+23,y-118,16,16);
    ctx.fillStyle="#d9f7df";for(let i=0;i<5;i++)ctx.fillRect(x+22+(i%2)*14,y-88+i*17,5,5);
  }else if(b.obstacle==="tronco"){
    blockRect(ctx,x,y-76,64,76,"#8a5a2b","#5f3c18");
    ctx.strokeStyle="#5f3c18";ctx.lineWidth=5;
    ctx.beginPath();ctx.arc(x+32,y-38,20,0,7);ctx.stroke();
    ctx.beginPath();ctx.arc(x+32,y-38,9,0,7);ctx.stroke();
    blockRect(ctx,x-6,y-92,30,18,"#e4572e","#a63a1c");
    ctx.fillStyle="#ffffff";ctx.fillRect(x+2,y-88,7,7);ctx.fillRect(x+14,y-84,6,6);
  }else if(b.obstacle==="creeper"){
    blockRect(ctx,x,y-96,62,96,"#43b04c","#256b2b");
    ctx.fillStyle="#57c75f";
    ctx.fillRect(x+6,y-88,16,16);ctx.fillRect(x+40,y-70,16,16);ctx.fillRect(x+8,y-34,14,14);
    ctx.fillStyle="#173d1c";
    ctx.fillRect(x+12,y-76,13,13);ctx.fillRect(x+37,y-76,13,13);
    ctx.fillRect(x+25,y-58,12,18);ctx.fillRect(x+15,y-42,32,12);
    ctx.fillRect(x+15,y-30,10,14);ctx.fillRect(x+37,y-30,10,14);
  }else if(b.obstacle==="pedra"){
    ctx.fillStyle="#8d99ae";ctx.beginPath();
    ctx.moveTo(x-4,y);ctx.lineTo(x+8,y-58);ctx.lineTo(x+34,y-82);ctx.lineTo(x+62,y-52);ctx.lineTo(x+68,y);ctx.fill();
    ctx.strokeStyle="#5c677d";ctx.lineWidth=4;ctx.stroke();
    ctx.fillStyle="#c3cedd";ctx.beginPath();
    ctx.moveTo(x+14,y-52);ctx.lineTo(x+34,y-76);ctx.lineTo(x+48,y-54);ctx.lineTo(x+30,y-40);ctx.fill();
    ctx.fillStyle="#17b6cf";ctx.fillRect(x-10,y-8,88,8);
  }else if(b.obstacle==="neve"){
    blockRect(ctx,x,y-58,66,58,"#ffffff","#b8d4e8");
    blockRect(ctx,x+10,y-104,46,48,"#ffffff","#b8d4e8");
    ctx.fillStyle="#33241a";ctx.fillRect(x+22,y-88,7,7);ctx.fillRect(x+38,y-88,7,7);
    ctx.fillStyle="#e4572e";ctx.beginPath();
    ctx.moveTo(x+31,y-76);ctx.lineTo(x+52,y-70);ctx.lineTo(x+31,y-64);ctx.fill();
    ctx.fillStyle="#7b2ff7";ctx.fillRect(x+8,y-62,50,12);
  }else{ // baú do castelo
    blockRect(ctx,x-2,y-71,70,71,"#b07a3f","#6e451c");
    blockRect(ctx,x-6,y-96,78,30,"#8a5a2b","#6e451c");
    ctx.fillStyle="#ffd166";ctx.fillRect(x+24,y-78,18,30);
    ctx.fillStyle="#33241a";ctx.fillRect(x+30,y-66,6,10);
    ctx.fillStyle="#5ee7f2";ctx.fillRect(x+8,y-116,16,16);
    ctx.fillStyle="#ff5d8f";ctx.fillRect(x+44,y-120,14,14);
  }
}
function drawGabriel(ctx,ts){
  const jumping=game.jumpT>=0&&game.jumpT<1;
  const jumpY=jumping?Math.sin(game.jumpT*Math.PI)*118:0;
  const party=game.partyT>=0&&game.partyT<1?Math.abs(Math.sin(game.partyT*Math.PI*4))*54:0;
  const trip=game.tripT>=0&&game.tripT<1?Math.sin(game.tripT*Math.PI)*.32:0;
  const run=game.running&&!jumping?Math.sin(ts/95):Math.sin(ts/260)*.35;
  const x=PLAYER_X,y=GROUND_Y-jumpY-party;
  ctx.fillStyle="#00000028";ctx.beginPath();
  ctx.ellipse(x,y+jumpY+party+7,44-jumpY*.12,9,0,0,7);ctx.fill();
  ctx.save();ctx.translate(x,y);ctx.rotate(trip);ctx.scale(.8,.8);
  // pernas correndo (de lado)
  const legSwing=jumping?.55:run*.8;
  ctx.save();ctx.translate(-8,-64);ctx.rotate(legSwing);
  blockRect(ctx,-11,0,22,52,"#1d3557");blockRect(ctx,-11,48,34,15,"#e4572e","#a63a1c");ctx.restore();
  ctx.save();ctx.translate(12,-64);ctx.rotate(-legSwing);
  blockRect(ctx,-11,0,22,52,"#274b73");blockRect(ctx,-11,48,34,15,"#ff7a45","#a63a1c");ctx.restore();
  // corpo e braços
  blockRect(ctx,-27,-132,54,71,"#17b6cf","#0e7d94");
  blockRect(ctx,-27,-76,54,15,"#0e7d94");
  ctx.save();ctx.translate(-24,-126);ctx.rotate(jumping?-2.5:-run*.85);
  blockRect(ctx,-10,0,20,54,"#1299b0");blockRect(ctx,-10,50,20,16,"#f2c48d");ctx.restore();
  ctx.save();ctx.translate(24,-126);ctx.rotate(jumping?-2.9:run*.85);
  blockRect(ctx,-10,0,20,54,"#17b6cf");blockRect(ctx,-10,50,20,16,"#f2c48d");ctx.restore();
  // cabeça de lado, olhando para a direita
  blockRect(ctx,-30,-196,62,64,"#f2c48d","#c98f55");
  blockRect(ctx,-33,-204,68,26,"#4a3220");
  blockRect(ctx,-33,-196,16,48,"#4a3220");
  ctx.fillStyle="#33241a";ctx.fillRect(14,-168,9,12);
  ctx.fillStyle="#ffffff";ctx.fillRect(17,-168,4,5);
  ctx.strokeStyle="#a63a1c";ctx.lineWidth=4;ctx.beginPath();
  if(jumping||party)ctx.arc(16,-146,9,0,Math.PI);
  else{ctx.moveTo(8,-144);ctx.lineTo(24,-144)}
  ctx.stroke();
  ctx.fillStyle="#ff9e9e88";ctx.beginPath();ctx.arc(2,-150,8,0,7);ctx.fill();
  ctx.restore();
}


// ---------- início ----------
(async()=>{
  if(sb){
    const {data}=await sb.auth.getSession();
    if(data.session){state.user=data.session.user;try{await loadAll()}catch(e){}}
  }
  render();
})();
