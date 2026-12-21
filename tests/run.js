const fs=require("fs"),assert=require("assert");
const app=fs.readFileSync(__dirname+"/../app.js","utf8");
const schema=fs.readFileSync(__dirname+"/../supabase/schema.sql","utf8");
const config=fs.readFileSync(__dirname+"/../config.js","utf8");

// 30 fases x 3 tarefas
const phases=[...app.matchAll(/\["[^"]+","[^"]*",\[("[^"]+",?){3}\]\]/g)];
assert.strictEqual(phases.length,30,"30 fases com 3 tarefas");

// segredo: 80%/72 só na aba Pais
const parents=app.slice(app.indexOf("function viewParents"),app.indexOf("function viewGame"));
assert(parents.includes("80%")&&parents.includes("72"));
const outside=app.replace(parents,"");
assert(!outside.includes("80%"),"80% fora da aba Pais");
assert(!/\b72\b/.test(outside.replace(/goal=72/,"")),"72 fora da aba Pais");
assert(app.includes("100%"),"meta exibida 100%");

// regras
assert(app.includes("pendingSlips().length*10"),"escorregão -10 XP");
assert(app.includes("game.xp+=2"),"+2 XP acerto de primeira");
assert(app.includes("game.score>=7"),"diamante com 7+");
assert(app.includes("phaseDone(p.n)===3"),"jogo só após 3 tarefas");
assert(app.includes("capture=\"environment\""),"foto pela câmera");
assert(app.includes("ArrowLeft")&&app.includes('"a"')&&app.includes('"1","2","3"'),"teclado físico");
assert(app.includes("createSignedUrl"),"foto por URL assinada");

// segurança no schema
assert(schema.includes("enable row level security"));
assert(schema.includes("to authenticated"));
assert(!schema.includes("to anon"));
assert(schema.includes("'gabriel-fotos','gabriel-fotos', false"),"bucket privado");
assert(!/service_role|secret/i.test(config.replace(/NUNCA.*\n/,"")),"sem segredo no config");
console.log("OK — todos os testes passaram");
