/* BLESSAINT Business · Studio Evolution Tech
   Mesmo padrão da Gestão do Studio: o programa fica público (blessaint.com.br/business),
   os dados ficam num arquivo JSON dentro de um repositório PRIVADO do GitHub,
   e a chave do GitHub fica no cofre (cofre.json) criptografada com a senha. Iguais em todos os aparelhos.
   Para mudar onde ficam os dados, troque DATA_REPO e DATA_FILE abaixo. */
(()=>{
'use strict';
const OWNER='arnoldsuheth',REPO='Blessaint',COFRE_PATH='business/cofre.json',DATA_REPO='studio-evolution-gestao-dados',DATA_FILE='blessaint-business.json';
const DATA_API=`/repos/${OWNER}/${DATA_REPO}/contents/${DATA_FILE}`;
const LS={sess:'bb_sessao_v1',cache:'bb_cache_v1',cofre:'bb_cofre_v1'};
const ITER=250000,SIZES=['P','M','G','GG'],DAY=864e5;
const $=s=>document.querySelector(s),app=$('#app'),dlg=$('#dlg');
const te=new TextEncoder(),td=new TextDecoder();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const b64=u=>{u=new Uint8Array(u);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const ls={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}},del(k){try{localStorage.removeItem(k)}catch{}}};
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const pl=(n,um,varios)=>n+' '+(Number(n)===1?um:varios); // 12/12/2026: plural certo (1 peça, 2 peças)
const money=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const toCents=v=>Math.round(numBR(v)*100)||0; // 28/12/2026: "89.90" virava 8.990,00
const fromCents=c=>c?(c/100).toFixed(2).replace('.',','):'';
const dataBR=s=>s?new Date(s+'T12:00:00').toLocaleDateString('pt-BR'):'';
const mesKey=s=>s.slice(0,7);
const mesNome=k=>new Date(k+'-15T12:00:00').toLocaleDateString('pt-BR',{month:'short'}).replace('.','');

/* ---------- cripto ---------- */
async function deriveKey(pw,salt,iter){const base=await crypto.subtle.importKey('raw',te.encode(pw),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},true,['encrypt','decrypt'])}
async function enc(k,obj){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,te.encode(JSON.stringify(obj)));return {iv:b64(iv),ct:b64(ct)}}
async function dec(k,box){return JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(box.iv)},k,unb64(box.ct))))}
const exportKey=async k=>b64(await crypto.subtle.exportKey('raw',k));
const importKey=s=>crypto.subtle.importKey('raw',unb64(s),{name:'AES-GCM'},true,['encrypt','decrypt']);

/* ---------- GitHub ---------- */
let SESS=null,KEY=null,COFRE=null;
async function gh(path,opts={},token){const t=token||SESS?.token;const r=await fetch('https://api.github.com'+path,{...opts,cache:'no-store',headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',Authorization:'Bearer '+t,...(opts.body?{'Content-Type':'application/json'}:{})}});if(!r.ok){const e=Error('GitHub '+r.status);e.status=r.status;throw e}return r.status===204?null:r.json()}
async function fetchCofre(){
 try{const r=await fetch('cofre.json?t='+Date.now(),{cache:'no-store'});if(r.ok){const j=await r.json();ls.set(LS.cofre,j);return j}
  const r2=await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/${COFRE_PATH}`,{headers:{Accept:'application/vnd.github.raw+json'},cache:'no-store'});
  if(r2.ok){const j=await r2.json();ls.set(LS.cofre,j);return j}
  if(r.status===404&&r2.status===404)return null;return ls.get(LS.cofre)}
 catch{return ls.get(LS.cofre)||'offline'}}
async function putCofre(cofre,token){let sha;try{sha=(await gh(`/repos/${OWNER}/${REPO}/contents/${COFRE_PATH}`,{},token)).sha}catch(e){if(e.status!==404)throw e}
 await gh(`/repos/${OWNER}/${REPO}/contents/${COFRE_PATH}`,{method:'PUT',body:JSON.stringify({message:'Cofre do BLESSAINT Business (criptografado)',content:b64(te.encode(JSON.stringify(cofre,null,1))),sha})},token);ls.set(LS.cofre,cofre)}

/* ---------- dados ---------- */
// 12/12/2026: listas novas (módulos trazidos da versão antiga). Arquivo antigo sem elas abre normal: viram listas vazias.
const KINDS=['products','sales','budgets','entries','goals','suppliers','quotes','purchases','reservations','dropPlan','settings','wealth','siteStats','tasks','project'];
const SEED=[['Oversized Freedom Creme','freedom-creme'],['Oversized Freedom Lilás','freedom-lilas'],['Oversized Freedom Preta','freedom-preta'],['Oversized Multiplicação','multiplicacao-preta'],['Oversized Você Não É Todo Mundo','voce-nao-e-todo-mundo-creme'],['Oversized Another in the Fire','another-in-the-fire-preta'],['Oversized Nuvens Creme','nuvens-creme'],['Oversized Logo Lilás','boxlogo-lilas'],['Oversized Logo Branca','boxlogo-preta'],['Oversized Logo Branca Minimalista','logo-peito-preta']];
function emptyState(){const now=Date.now();return {v:1,updatedAt:now,deleted:{},products:SEED.map(([n,img],i)=>({id:'p'+(i+1),name:n,collection:'DROP DIVINE',sku:'BLS-'+String(i+1).padStart(3,'0'),price:10990,cost:0,image:'../img/'+img+'-frente.jpg',stock:{P:0,M:0,G:0,GG:0},min:2,updatedAt:now})),...Object.fromEntries(KINDS.slice(1).map(k=>[k,[]]))}}
let S=null;
// garante que toda lista exista (arquivo antigo não tem as listas novas)
function normaliza(s){if(!s||typeof s!=='object')return s;const o={...s,deleted:{...(s.deleted||{})}};for(const k of KINDS)o[k]=Array.isArray(s[k])?s[k]:[];return o}
const listaComId=v=>Array.isArray(v)&&v.every(x=>x&&typeof x==='object'&&'id' in x);
function merge(a,b){ // junta dois estados: vence a versão mais nova de cada item; exclusões valem
 if(!a)return normaliza(b);if(!b)return normaliza(a);const deleted={...a.deleted,...b.deleted};for(const k in b.deleted)deleted[k]=Math.max(a.deleted?.[k]||0,b.deleted[k]);
 // 12/12/2026: começa com todas as chaves dos dois lados, para não apagar dados que esta versão ainda não conhece
 const out={...a,...b,v:1,updatedAt:Math.max(a.updatedAt||0,b.updatedAt||0),deleted};
 const kinds=new Set([...KINDS,...Object.keys(a),...Object.keys(b)].filter(k=>KINDS.includes(k)||(listaComId(a[k]||[])&&listaComId(b[k]||[])&&(Array.isArray(a[k])||Array.isArray(b[k])))));
 for(const kind of kinds){const m=new Map();for(const x of [...(a[kind]||[]),...(b[kind]||[])]){const cur=m.get(x.id);if(!cur||(x.updatedAt||0)>(cur.updatedAt||0))m.set(x.id,x)}
  out[kind]=[...m.values()].filter(x=>!(deleted[x.id]&&deleted[x.id]>=(x.updatedAt||0)))}
 return out}
async function cacheLocal(){if(KEY)ls.set(LS.cache,await enc(KEY,S))}
let syncState='ok',pushT=null,pushing=false,again=false;
function setSync(s){syncState=s;const el=$('#sync');if(el){el.className='sync '+(s==='ok'?'':s==='busy'?'busy':'off');el.innerHTML='<i></i>'+(s==='ok'?'Salvo na nuvem':s==='busy'?'Salvando…':'Sem internet: salvo no aparelho')}}
async function pull(){ // devolve {state,sha}; arquivo ainda não criado = {state:null,sha:''}
 try{const j=await gh(DATA_API+'?t='+Date.now());const raw=td.decode(unb64(j.content.replace(/\n/g,'')));return {state:JSON.parse(raw),sha:j.sha}}
 catch(e){if(e.status===404)return {state:null,sha:''};throw e}}
/* 28/12/2026: este aparelho tem algo que a nuvem ainda não tem? (lançado sem internet, ou fechou antes de enviar) */
function faltaEnviar(local,nuvem){if(!local||!nuvem)return false;
 for(const id in local.deleted||{})if((local.deleted[id]||0)>(nuvem.deleted?.[id]||0))return true;
 for(const k of KINDS){const m=new Map((nuvem[k]||[]).map(x=>[x.id,x.updatedAt||0]));for(const x of local[k]||[])if(!m.has(x.id)||(x.updatedAt||0)>m.get(x.id))return true}
 return false}
/* 28/12/2026 (Arnold): camisa do site = peça daqui. Os nomes são diferentes, então a ligação é pelo número da peça (o nome é só reserva). */
const CAMISA_SITE={'Freedom Preta':['77a944cd329c','Freedom Preta'],'Freedom Bege Escuro':['afc435ff5fe8','Freedom Bege Costeiro'],'Freedom Branca':['10e286824d66','Freedom Branca'],'Freedom Off White':['36ec6bb0394b','Freedom Off-white'],'Another in the Fire':['3f9d1296f35e','Another in the Fire Preta'],'Você Não É Todo Mundo':['7906b51c3ff1','Você Não É Todo Mundo Off-white'],'Nuvens':['1308986eb6f6','Nuvem Branca'],'Blessaint Bege Escuro':['a950fcf5555f','BLESSAINT Bege Costeiro']};
const pecaDoSite=nome=>{const [id,n]=CAMISA_SITE[nome]||['',nome],lim=x=>x.replace(/^Oversized /i,'').trim();return S.products.find(p=>p.id===id)||S.products.find(p=>lim(p.name)===n)||S.products.find(p=>lim(p.name)===nome)};
/* O estoque do site segue o daqui: venda direta, entrada ou acerto aqui muda o estoque.json sozinho.
   O site desconta as vendas dele; por isso soma de volta as que já foram lançadas aqui. */
const EST_API=`/repos/${OWNER}/${REPO}/contents/estoque.json`;let estOk='',estIndo=false;
function estoqueDoSite(atual){const ja=S.settings.find(x=>x.id==='site-vendas')?.lancados||{},o={};
 for(const nome in atual){const p=pecaDoSite(nome);o[nome]=p?Object.fromEntries(SIZES.map(z=>[z,Math.max(0,p.stock?.[z]||0)+(ja[nome+'|'+z]||0)])):atual[nome]}return o}
async function enviaEstoque(){if(estIndo||!S||!SESS)return;const marca=()=>JSON.stringify([S.products.map(p=>[p.id,p.stock]),S.settings.find(x=>x.id==='site-vendas')?.lancados]);const m=marca();if(m===estOk)return;estIndo=true;
 try{const j=await gh(EST_API+'?t='+Date.now()),atual=JSON.parse(td.decode(unb64(j.content.replace(/\n/g,'')))),novo=estoqueDoSite(atual);
  if(JSON.stringify(novo)!==JSON.stringify(atual))await gh(EST_API,{method:'PUT',body:JSON.stringify({message:'Estoque do site atualizado pelo Business',content:b64(te.encode(JSON.stringify(novo,null,1))),sha:j.sha})});
  estOk=m}catch(e){console.warn('estoque do site: tento de novo na próxima',e)}finally{estIndo=false}}
async function push(){if(pushing){again=true;return}pushing=true;setSync('busy');
 try{for(let i=0;i<3;i++){const r=await pull();S=merge(S,r.state);await cacheLocal();
   try{await gh(DATA_API,{method:'PUT',body:JSON.stringify({message:'Atualiza dados do BLESSAINT Business',content:b64(te.encode(JSON.stringify(S,null,1))),...(r.sha?{sha:r.sha}:{})})});setSync('ok');render();enviaEstoque();return}
   catch(e){if(e.status!==409&&e.status!==422)throw e}}
  throw Error('conflito')}
 catch(e){setSync('off');if(e.status===401||e.status===403)toast('A chave do GitHub venceu ou foi removida. Vá em Ajustes → Trocar chave.')}
 finally{pushing=false;if(again){again=false;push()}}}
function persist(){S.updatedAt=Date.now();cacheLocal();setSync('busy');clearTimeout(pushT);pushT=setTimeout(push,1200)}
function upsert(kind,obj){obj.updatedAt=Date.now();S[kind]=S[kind]||[];const i=S[kind].findIndex(x=>x.id===obj.id);if(i>=0)S[kind][i]=obj;else S[kind].push(obj);persist()}
function remove(kind,id){S[kind]=S[kind].filter(x=>x.id!==id);S.deleted[id]=Date.now();persist()}

/* ---------- utilidades de tela ---------- */
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.remove('hidden');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.add('hidden'),3200)}
const ico={envia:'<path d="M21 3 10 14M21 3l-7 18-4-7-7-4Z"/>',video:'<rect x="3" y="5" width="13" height="14" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3z"/>',seta:'<path d="M19 12H5m6-6-6 6 6 6"/>',home:'<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',box:'<path d="M21 8 12 3 3 8v8l9 5 9-5Z"/><path d="m3 8 9 5 9-5M12 13v8"/>',cart:'<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.5L21 8H6"/>',doc:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',money:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>',plus:'<path d="M12 5v14M5 12h14"/>',trash:'<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
 // 12/12/2026: ícones dos módulos novos (mesmo traço fino)
 forn:'<path d="M3 21h18M5 21V8l7-4 7 4v13"/><path d="M9 21v-5h6v5M9 11h1m4 0h1"/>',sacola:'<path d="M5 8h14l-1 12H6Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',etiqueta:'<path d="M3 12V4h8l10 10-8 8Z"/><circle cx="7.5" cy="8.5" r="1.3"/>',agenda:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18M8 15h3m2 0h3"/>',colunas:'<path d="M3 21h18M6 17v-4M11 17V9M16 17v-6M20 17V5"/>',grafico:'<path d="M3 3v18h18"/><path d="m7 15 4-5 3 3 6-7"/>',calc:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18.5h.01M12 18.5h.01M16 18.5h.01"/>',feito:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>',prancheta:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.5h6V4M9 10h6M9 14h6M9 18h3"/>',busca:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/>',grade:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',baixar:'<path d="M12 4v12m-5-5 5 5 5-5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',subir:'<path d="M12 16V4m-5 5 5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',ok:'<path d="m5 12 5 5 9-10"/>',apagar:'<path d="M21 5H9l-6 7 6 7h12Z"/><path d="m12 9 6 6m0-6-6 6"/>',link:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'};
const svg=(n,s=20)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ico[n]}</svg>`;
const LOGO='../img/logo-business-v3.png';
function bindPw(root){root.querySelectorAll('[data-pw]').forEach(b=>b.onclick=()=>{const i=root.querySelector('#'+b.dataset.pw);i.type=i.type==='password'?'text':'password'})}
const pwField=(id,label,auto)=>`<label class="field">${label}<span class="pw"><input id="${id}" type="password" autocomplete="${auto}" required><button type="button" data-pw="${id}" aria-label="Mostrar senha">${svg('eye',18)}</button></span></label>`;

/* ---------- cadeado ---------- */
function telaLogin(){
 app.innerHTML=`<div class="lock"><form class="lock-box" id="f">
  <div class="orbita"><div class="aro"></div><div class="aro dois"></div><img class="lock-logo" src="${LOGO}" alt="BLESSAINT Business"></div>
  <p class="sub">Digite sua senha para abrir.</p>
  ${pwField('pw','Senha','current-password')}
  <label class="check"><input type="checkbox" id="lembrar" checked> Lembrar neste aparelho</label>
  <div class="err" id="err" role="alert"></div>
  <button class="btn main full" id="go">Entrar</button></form></div>`;
 bindPw(app);
 $('#f').onsubmit=async e=>{e.preventDefault();const b=$('#go');b.disabled=true;b.textContent='Abrindo…';$('#err').textContent='';
  try{const k=await deriveKey($('#pw').value,unb64(COFRE.salt),COFRE.iter||ITER);const sec=await dec(k,COFRE.box);KEY=k;SESS={token:sec.token};
   if($('#lembrar').checked)ls.set(LS.sess,{token:SESS.token,key:await exportKey(KEY)});await entrar()}
  catch{b.disabled=false;b.textContent='Entrar';$('#err').textContent='Senha incorreta. Tente de novo.'}}}
function telaSetup(){
 const url='https://github.com/settings/personal-access-tokens/new';
 app.innerHTML=`<div class="lock"><form class="lock-box" id="f" style="max-width:520px">
  <div class="orbita"><div class="aro"></div><div class="aro dois"></div><img class="lock-logo" src="${LOGO}" alt="BLESSAINT Business"></div>
  <h2>Primeiro acesso</h2><p class="sub">É uma vez só. Depois, em qualquer aparelho, você entra só com a senha.</p>
  <section class="card" style="display:grid;gap:12px"><b>1. Crie a senha</b>${pwField('s1','Senha (mínimo 6 caracteres)','new-password')}${pwField('s2','Repita a senha','new-password')}</section>
  <section class="card" style="display:grid;gap:12px"><b>2. Cole a chave de salvamento do GitHub</b>
   <ol class="steps"><li>Abra <a href="${url}" target="_blank" rel="noopener">github.com → Fine-grained token</a>.</li><li>Nome: <code>blessaint-business</code>. Validade: 1 ano.</li><li>Repository access: <b>Only select repositories</b> → <code>${REPO}</code> e <code>${DATA_REPO}</code>.</li><li>Permissions → Repository: <b>Contents: Read and write</b>.</li><li>Toque em Generate token, copie e cole aqui.</li></ol>
   <label class="field">Chave<input id="tok" type="password" autocomplete="off" placeholder="github_pat_…" required></label>
   <p class="note">A chave fica guardada criptografada com a sua senha. Sem a senha, ninguém usa.</p></section>
  <div class="err" id="err" role="alert"></div>
  <button class="btn main full" id="go">Criar cadeado e entrar</button></form></div>`;
 bindPw(app);
 $('#f').onsubmit=async e=>{e.preventDefault();const a=$('#s1').value,b2=$('#s2').value,tok=$('#tok').value.trim(),er=$('#err'),b=$('#go');er.textContent='';
  if(a.length<6)return er.textContent='A senha precisa de pelo menos 6 caracteres.';
  if(a!==b2)return er.textContent='As senhas não são iguais.';
  if(!/^(github_pat_|ghp_)/.test(tok))return er.textContent='Isso não parece uma chave do GitHub (começa com github_pat_).';
  b.disabled=true;
  try{b.textContent='Conferindo a chave…';const u=await gh('/user',{},tok);for(const rp of [REPO,DATA_REPO]){const r=await gh(`/repos/${OWNER}/${rp}`,{},tok);if(!r.permissions?.push)throw Object.assign(Error(),{status:403})}
   b.textContent='Criando o cofre…';const salt=crypto.getRandomValues(new Uint8Array(16));const k=await deriveKey(a,salt,ITER);
   const cofre={v:1,salt:b64(salt),iter:ITER,user:u.login,box:await enc(k,{token:tok})};
   COFRE=cofre;KEY=k;SESS={token:tok};
   b.textContent='Preparando os dados…';const r0=await pull();S=r0.state||emptyState();if(!r0.state)await gh(DATA_API,{method:'PUT',body:JSON.stringify({message:'Inicia dados do BLESSAINT Business',content:b64(te.encode(JSON.stringify(S,null,1)))})},tok);
   b.textContent='Guardando no GitHub…';await putCofre(cofre,tok);
   ls.set(LS.sess,{token:tok,key:await exportKey(k)});await entrar(false);toast('Cadeado criado. O GitHub leva cerca de 1 minuto para publicar.')}
  catch(x){b.disabled=false;b.textContent='Criar cadeado e entrar';er.textContent=x.status===401?'Chave inválida. Gere de novo e cole.':(x.status===403||x.status===404)?`Chave sem permissão. Confira: repositórios ${REPO} e ${DATA_REPO}, com Contents em leitura e escrita.`:'Não consegui falar com o GitHub. Verifique a internet.'}}}

async function entrar(fazerPull=true){
 const c=ls.get(LS.cache);let local=null;if(c&&KEY){try{local=await dec(KEY,c)}catch{}}
 S=merge(S,local);
 if(fazerPull){setSync('busy');try{const r=await pull();S=merge(S,r.state||emptyState());if(faltaEnviar(S,r.state))push();else{setSync('ok');enviaEstoque()}}catch(e){setSync('off');if(e.status===401||e.status===403)toast('A chave do GitHub venceu. Vá em Ajustes → Trocar chave.')}}
 if(!S){app.innerHTML='<div class="lock"><div class="lock-box"><h2>Sem conexão</h2><p class="sub">Não consegui carregar os dados e não há cópia neste aparelho. Conecte à internet e tente de novo.</p><button class="btn main full" onclick="location.reload()">Tentar de novo</button></div></div>';return}
 await cacheLocal();shell();render();if(fazerPull&&syncState!=='off')doSite()}
/* 27/12/2026 (Arnold): venda paga no site entra sozinha aqui e baixa o estoque daqui.
   A bls-loja diz quantas camisas já foram pagas no site; em settings fica quanto já lançamos ('site-vendas'), e só a diferença vira venda.
   O nome do cliente não passa por aqui (a loja não guarda): está na planilha de vendas. */
let noSite=false;
async function doSite(){if(noSite||dlg.open||!S)return;noSite=true;
 try{const r=await fetch('https://mgqwzaizkllkqqqbbcna.supabase.co/functions/v1/bls-loja',{cache:'no-store'});if(!r.ok)return;const v=await r.json();if(dlg.open)return;const n=lancarSite(v),virou=virarPreVenda(v);
  if(n||virou){render();toast([n?(n===1?'1 camisa vendida no site foi lançada':n+' camisas vendidas no site foram lançadas')+' em Vendas.':'',virou].filter(Boolean).join(' '))}}
 catch{}finally{noSite=false}}
function lancarSite(v){if(!v||!v.vendidos||typeof v.vendidos!=='object')return 0;
 const reg=S.settings.find(x=>x.id==='site-vendas')||{id:'site-vendas',lancados:{}},ja={...reg.lancados},soma=o=>Object.values(o).reduce((a,b)=>a+b,0),antes=soma(ja),items=[],falta=[],novo=new Map();
 for(const [nome,g] of Object.entries(v.vendidos))for(const z of SIZES){const k=nome+'|'+z,q=Math.floor(+g?.[z]||0)-(ja[k]||0);if(q<=0)continue;ja[k]=(ja[k]||0)+q;
  const p=pecaDoSite(nome);
  items.push({productId:p?.id||'',size:z,qty:q,price:p?.price||v.preco||0});
  if(!p){falta.push(nome+' '+z+' não está cadastrada');continue}
  const e=novo.get(p.id)||{...p.stock},tem=e[z]||0;if(tem<q)falta.push(nome+' '+z+' estava com '+tem+' no estoque');e[z]=Math.max(0,tem-q);novo.set(p.id,e)}
 if(!items.length)return 0;
 novo.forEach((stock,id)=>upsert('products',{...prod(id),stock}));
 // o número da venda é sempre o mesmo para as mesmas camisas: dois aparelhos abertos juntos não duplicam
 upsert('sales',{id:'site-'+antes+'-'+soma(ja),date:today(),client:'Cliente do site',channel:'Site',payment:'Link de pagamento',status:'Pago',discount:0,items,notes:('Lançada sozinha. Nome, entrega e frete estão na planilha de vendas.'+(falta.length?' Conferir: '+falta.join('; ')+'.':'')).slice(0,200)});
 upsert('settings',{...reg,lancados:ja});return items.reduce((a,i)=>a+i.qty,0)}
/* 24/12/2026 (Arnold): quando as 30 camisas da pré-venda são vendidas no site, o preço das peças daqui também vira o normal */
function virarPreVenda(v){if(v.pre!==false||!(v.preco>0))return '';
 const c=cfgDrop(),lista=S.products.filter(p=>p.price===c.presale&&p.price<v.preco);if(!lista.length)return '';lista.forEach(p=>upsert('products',{...p,price:v.preco}));return 'Pré-venda encerrada: preço das camisas agora é '+money(v.preco)+'.'}
addEventListener('hashchange',()=>{const t=location.hash.slice(1);if(rotaOk(t)&&t!==tab){tab=t;render();scrollTo(0,0)}});
function sair(){ls.del(LS.sess);ls.del(LS.cache);location.reload()}

/* ---------- casca e abas ---------- */
const TABS=[['inicio','Início','home'],['estoque','Estoque','box'],['vendas','Vendas','cart'],['orcamentos','Orçamentos','doc'],['financas','Finanças','money'],['ajustes','Ajustes','gear']];
// 12/12/2026: módulos trazidos da versão antiga. Ficam na tela "Mais" (no PC também na barra lateral).
// [id, nome, ícone, frase curta]
const MODS=[['videos','Vídeos prontos','video','Enviar os vídeos aprovados pelo WhatsApp'],['fornecedores','Fornecedores','forn','Cadastro e comparação de preços'],['compras','Compras','sacola','Pedidos e custos reais'],['precos','Preços e margem','etiqueta','Simulador de preço e lucro'],['drop','Drop e pré-vendas','agenda','Grade de tamanhos e caixa'],['patrimonio','Patrimônio','colunas','O que a marca tem e o que deve'],['relatorios','Relatórios','grafico','Vendas por modelo, tamanho e canal'],['calculadora','Calculadora','calc','Contas rápidas'],['tarefas','Minhas tarefas','feito','Lista do que precisa ser feito'],['central','Central do projeto','prancheta','Decisões e pendências'],['busca','Busca geral','busca','Ache qualquer coisa no app']];
const ehMod=t=>MODS.some(m=>m[0]===t);
const rotaOk=t=>TABS.some(x=>x[0]===t)||ehMod(t)||t==='mais';
let tab=(location.hash.slice(1)||'inicio');if(!rotaOk(tab))tab='inicio';
let filtro={estoque:'',vendas:'mes',orc:'Todos',fin:'',compras:'aberto',reservas:'abertas',rel:'',tar:'pend',busca:''};
function irPara(t){tab=t;history.replaceState(null,'','#'+tab);render();scrollTo(0,0);if(t==='busca')setTimeout(()=>$('#buscaIn')?.focus(),0)}
function shell(){app.innerHTML=`<header class="top"><span class="bb-topo-logo"><img src="${LOGO}" alt="BLESSAINT Business"></span><span class="sync" id="sync"></span><button type="button" class="top-busca" id="topBusca" aria-label="Busca geral">${svg('busca',20)}</button><button type="button" class="tema-btn" id="temaBtn" aria-label="Mudar tema">${temaNome()}</button></header><img class="coracao-fundo" src="../img/enfeites/coracao.png" alt="" aria-hidden="true"><main id="main"></main><nav class="tabs" aria-label="Seções">${[...TABS,['mais','Mais','grade']].map(([id,l,i])=>`<button data-tab="${id}">${svg(i)}<span>${l}</span></button>`).join('')}</nav>`;
 $('#topBusca').onclick=()=>irPara('busca');
 $('#temaBtn').onclick=()=>{const l=document.documentElement.dataset.tema!=='linho';if(l)document.documentElement.dataset.tema='linho';else delete document.documentElement.dataset.tema;try{localStorage.setItem('bb_tema',l?'linho':'noite')}catch(e){}$('#temaBtn').innerHTML=temaNome()};
 app.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;history.replaceState(null,'','#'+tab);render();scrollTo(0,0)});setSync(syncState)}

function navIr(t){navPorHist=true;tab=t;history.replaceState(null,'','#'+tab);render();scrollTo(0,0)}
function pintarNav(){let n=document.getElementById('gnav');if(!n){n=document.createElement('nav');n.id='gnav';n.className='gnav';n.setAttribute('aria-label','Navegação rápida');
 n.innerHTML=`<button type="button" data-n="busca" class="gx" aria-label="Busca geral">${svg('busca',18)}<span>Buscar</span></button><button type="button" data-n="mais" class="gx" aria-label="Mais ferramentas">${svg('grade',18)}<span>Mais</span></button><button type="button" data-n="voltar" class="gsep" aria-label="Voltar">${svg('seta',20)}</button><button type="button" data-n="inicio" aria-label="Início">${svg('home',20)}</button><button type="button" data-n="avancar" aria-label="Avançar" class="fw">${svg('seta',20)}</button>`;document.body.append(n);
 n.onclick=e=>{const b=e.target.closest('[data-n]');if(!b||b.disabled)return;const a=b.dataset.n;
  if(a==='busca'||a==='mais'){if(tab!==a)irPara(a);return}
  if(a==='voltar'&&navBack.length){navFwd.push(tab);navIr(navBack.pop())}else if(a==='avancar'&&navFwd.length){navBack.push(tab);navIr(navFwd.pop())}else if(a==='inicio'&&tab!=='inicio'){tab='inicio';history.replaceState(null,'','#inicio');render();scrollTo(0,0)}else if(a==='inicio')scrollTo({top:0,behavior:'smooth'})}}
 n.querySelector('[data-n=voltar]').disabled=!navBack.length;n.querySelector('[data-n=avancar]').disabled=!navFwd.length;n.querySelector('[data-n=inicio]').classList.toggle('on',tab==='inicio');n.querySelector('[data-n=busca]').classList.toggle('on',tab==='busca');n.querySelector('[data-n=mais]').classList.toggle('on',tab==='mais'||(ehMod(tab)&&tab!=='busca'))}
// 12/12/2026: sol e lua em SVG (sem emoji), na cor do texto do botão
const ICO_SOL='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const ICO_LUA='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';
function temaNome(){return document.documentElement.dataset.tema==='linho'?ICO_LUA+'<span>Noite</span>':ICO_SOL+'<span>Linho</span>'}
const ANJOS={inicio:['1','top:70px;right:-70px',1],estoque:['2','top:140px;left:-60px',1],vendas:['3','bottom:110px;right:-90px',1],orcamentos:['4','top:90px;left:-50px',-1],financas:['1','bottom:120px;left:-80px',-1],ajustes:['2','top:120px;right:-50px',-1]};
function pintarAnjo(){return;const el=document.getElementById('anjo');if(!el)return;const [n,pos,fx]=ANJOS[tab]||ANJOS.inicio;const src='../img/anjos/anjo-'+n+'.webp';el.style.cssText=pos+';--fx:'+fx;if(!el.src.endsWith(src))el.src=src}
let navAtual=null,navBack=[],navFwd=[],navPorHist=false;
function render(){const m=$('#main');if(!m||!S)return;if(navAtual!==null&&navAtual!==tab&&!navPorHist){navBack.push(navAtual);navFwd=[]}navPorHist=false;navAtual=tab;pintarNav();pintarAnjo();app.querySelectorAll('.tabs [data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab||(b.dataset.tab==='mais'&&ehMod(tab))));
 m.innerHTML=({inicio:vInicio,estoque:vEstoque,vendas:vVendas,orcamentos:vOrc,financas:vFin,ajustes:vAjustes,mais:vMais,fornecedores:vForn,compras:vCompras,precos:vPrecos,drop:vDrop,patrimonio:vPatr,relatorios:vRel,calculadora:vCalc,tarefas:vTarefas,central:vCentral,busca:vBusca,videos:vVideos}[tab]||vInicio)();bindMain(m);try{if(tab==='inicio'){window.bbLogoParticulas&&bbLogoParticulas(m.querySelector('.bb-hero-logo'));if(!window._bbOla&&window.bbScramble){window._bbOla=1;bbScramble(m.querySelector('.bb-ola'))}}window.bbContar&&bbContar(m)}catch(e){}}
const totalStock=p=>SIZES.reduce((a,s)=>a+(p.stock?.[s]||0),0);
const prod=id=>S.products.find(p=>p.id===id);
const saleTotal=s=>s.items.reduce((a,i)=>a+i.qty*i.price,0)-(s.discount||0);
function mesResumo(k){const vendas=S.sales.filter(s=>mesKey(s.date)===k);const rec=vendas.filter(s=>s.status==='Pago').reduce((a,s)=>a+saleTotal(s),0);
 const ent=S.entries.filter(e=>mesKey(e.date)===k);const extras=ent.filter(e=>e.type==='Entrada'&&e.paid).reduce((a,e)=>a+e.value,0);const saidas=ent.filter(e=>e.type==='Saída'&&e.paid).reduce((a,e)=>a+e.value,0);
 const pecas=vendas.reduce((a,s)=>a+s.items.reduce((b,i)=>b+i.qty,0),0);return {vendas,rec,extras,saidas,pecas,saldo:rec+extras-saidas}}

/* ---------- Início ---------- */
/* ---------- Provérbios (troca a cada 3 horas) ---------- */
const PROV=[['O temor do Senhor é o princípio do conhecimento.','Provérbios 1:7'],['Confia no Senhor de todo o teu coração e não te estribes no teu próprio entendimento.','Provérbios 3:5'],['Reconhece-o em todos os teus caminhos, e ele endireitará as tuas veredas.','Provérbios 3:6'],['Honra ao Senhor com os teus bens e com as primícias de toda a tua renda.','Provérbios 3:9'],['Não negues o bem a quem de direito, estando em tuas mãos o poder fazê-lo.','Provérbios 3:27'],['Sobre tudo o que se deve guardar, guarda o teu coração, porque dele procedem as fontes da vida.','Provérbios 4:23'],['Vai ter com a formiga, ó preguiçoso; olha para os seus caminhos e sê sábio.','Provérbios 6:6'],['O que anda em sinceridade anda seguro.','Provérbios 10:9'],['A mão dos diligentes enriquece.','Provérbios 10:4'],['A bênção do Senhor é que enriquece, e não acrescenta dores.','Provérbios 10:22'],['Onde não há conselho os projetos fracassam, mas com muitos conselheiros se estabelecem.','Provérbios 15:22'],['A alma generosa prosperará, e quem dá a beber será dessedentado.','Provérbios 11:25'],['O que lavra a sua terra se fartará de pão.','Provérbios 12:11'],['Em todo trabalho há proveito.','Provérbios 14:23'],['A resposta branda desvia o furor.','Provérbios 15:1'],['Entrega ao Senhor as tuas obras, e teus pensamentos serão estabelecidos.','Provérbios 16:3'],['O coração do homem planeja o seu caminho, mas o Senhor lhe dirige os passos.','Provérbios 16:9'],['Melhor é o pouco com justiça do que grandes rendas com injustiça.','Provérbios 16:8'],['A soberba precede a ruína.','Provérbios 16:18'],['Em todo tempo ama o amigo, e na angústia nasce o irmão.','Provérbios 17:17'],['O coração alegre é bom remédio.','Provérbios 17:22'],['Torre forte é o nome do Senhor; a ela correrá o justo e estará em alto refúgio.','Provérbios 18:10'],['Muitos propósitos há no coração do homem, mas o conselho do Senhor permanecerá.','Provérbios 19:21'],['Mais vale o bom nome do que as muitas riquezas.','Provérbios 22:1'],['Vês um homem diligente em sua obra? Perante reis será posto.','Provérbios 22:29'],['Com a sabedoria se edifica a casa, e com o entendimento ela se estabelece.','Provérbios 24:3'],['Como o ferro com o ferro se aguça, assim o homem afia o rosto do seu amigo.','Provérbios 27:17'],['Procura conhecer o estado das tuas ovelhas; põe o teu coração sobre o teu gado.','Provérbios 27:23'],['O que confia no Senhor prosperará.','Provérbios 28:25'],['Os planos do diligente tendem à abundância.','Provérbios 21:5']];
const provAtual=()=>PROV[Math.floor(Date.now()/(3*3600e3))%PROV.length];
/* ---------- números de investimento e lucro ---------- */
const CAT_INV=['Estoque','Estampa / produção','Frete'];
function numeros(){const vendidas=S.sales.filter(v=>v.status==='Pago'),vendidoTot=vendidas.reduce((a,v)=>a+saleTotal(v),0);
 const custoVend=S.sales.reduce((a,v)=>a+v.items.reduce((b,i)=>b+i.qty*(prod(i.productId)?.cost||0),0),0);
 const investido=S.entries.filter(e=>e.type==='Saída'&&CAT_INV.includes(e.category)).reduce((a,e)=>a+e.value,0);
 const pago=S.entries.filter(e=>e.type==='Saída'&&CAT_INV.includes(e.category)&&e.paid).reduce((a,e)=>a+e.value,0);
 const emEstoque=S.products.reduce((a,p)=>a+totalStock(p)*p.price,0),pecas=S.products.reduce((a,p)=>a+totalStock(p),0);
 const precoMedio=pecas?Math.round(emEstoque/pecas):0,falta=Math.max(0,investido-vendidoTot);
 return {vendidoTot,custoVend,investido,pago,emEstoque,pecas,lucroPrev:vendidoTot+emEstoque-investido,falta,pecasFalta:precoMedio?Math.ceil(falta/precoMedio):0,recuperado:investido?Math.min(100,Math.round(vendidoTot/investido*100)):0}}
function lucroMes(k){const vs=S.sales.filter(v=>v.status==='Pago'&&mesKey(v.date)===k);return vs.reduce((a,v)=>a+saleTotal(v)-v.items.reduce((b,i)=>b+i.qty*(prod(i.productId)?.cost||0),0),0)}
function secInvest(){const n=numeros();if(!n.investido&&!n.vendidoTot)return '';
 return `<div class="sec"><h3>Investimento × retorno</h3><button class="card inv go" data-go="financas">
  <div class="inv-top"><div><small>Investido em produção</small><strong data-conta="${n.investido/100}" data-fmt="brl">${money(n.investido)}</strong><span>${money(n.pago)} já pago</span></div><div class="inv-pctbox"><small>Já voltou</small><strong class="inv-pct" data-conta="${n.recuperado}" data-fmt="pct">${n.recuperado}%</strong></div><div class="inv-lucro"><small>Lucro previsto</small><strong class="okc" data-conta="${n.lucroPrev/100}" data-fmt="brl">${money(n.lucroPrev)}</strong><span>se vender todo o estoque</span></div></div>
  <div class="inv-bar2" style="--p:${Math.max(1.5,n.recuperado)}%"><div class="trilha"><span class="grade"></span><i class="enche"><span class="listras"></span><span class="ponta"></span></i><span class="scan"></span></div>
   <div class="marcas"><span style="left:0">0</span><span style="left:25%">25%</span><span style="left:50%">50%</span><span style="left:75%">75%</span><span style="left:100%" class="m-fim"><svg viewBox="0 0 16 16" width="13" height="13"><path d="M3 15V2M3 2.5h9l-2 3 2 3H3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></svg>pago</span></div></div>
  <div class="inv-sub"><span>${n.recuperado}% do investimento já voltou em vendas (${money(n.vendidoTot)})</span><span>${n.falta?'Faltam <b>'+pl(n.pecasFalta,'peça','peças')+'</b> para pagar o investimento':'<b>Investimento pago!</b> Daqui pra frente é lucro'}</span></div>
  <div class="inv-sub"><span>Estoque vale ${money(n.emEstoque)} em preço de venda · ${pl(n.pecas,'peça','peças')}</span><span class="go-t">ver finanças ›</span></div></button></div>`}


/* ---------- Próximos passos automáticos (30/10/2026) ---------- */
function proximosPassos(){const h=today(),d3=(()=>{const x=new Date(h+'T12:00:00');x.setDate(x.getDate()+3);return x.toISOString().slice(0,10)})(),L=[];
 S.entries.filter(e=>e.type==='Saída'&&!e.paid).sort((a,b)=>a.date.localeCompare(b.date)).forEach(e=>{if(!e.date)L.push({p:2,ic:'money',t:'Pagar: '+e.desc,s:'Sem data · confirme quando pagar · '+money(e.value),a:'data-edit-ent="'+e.id+'"',tom:''});else if(e.date<h)L.push({p:0,ic:'money',t:'Pagar: '+e.desc,s:'Venceu em '+dataBR(e.date)+' · '+money(e.value),a:'data-edit-ent="'+e.id+'"',tom:'bad'});else if(e.date<=d3)L.push({p:1,ic:'money',t:'Pagar: '+e.desc,s:(e.date===h?'Vence hoje':'Vence '+dataBR(e.date))+' · '+money(e.value),a:'data-edit-ent="'+e.id+'"',tom:'warn'})});
 S.entries.filter(e=>e.type==='Entrada'&&!e.paid&&e.date<=d3).forEach(e=>L.push({p:1,ic:'money',t:'Receber: '+e.desc,s:dataBR(e.date)+' · '+money(e.value),a:'data-edit-ent="'+e.id+'"',tom:'warn'}));
 S.sales.filter(v=>v.status==='Pendente').forEach(v=>L.push({p:2,ic:'cart',t:'Cobrar '+(v.client||'cliente'),s:'Venda de '+dataBR(v.date)+' · '+money(saleTotal(v)),a:'data-edit-venda="'+v.id+'"',tom:'warn'}));
 S.budgets.filter(b=>b.status==='Aberto').forEach(b=>L.push({p:3,ic:'doc',t:(b.kind.startsWith('Recebido')?'Responder orçamento: ':'Acompanhar orçamento: ')+b.title,s:(b.party?b.party+' · ':'')+money(b.value)+(b.validUntil?' · válido até '+dataBR(b.validUntil):''),a:'data-edit-orc="'+b.id+'"',tom:b.validUntil&&b.validUntil<=d3?'warn':''}));
 S.products.forEach(p=>{const z=SIZES.filter(t=>(p.stock[t]||0)===0),bx=SIZES.filter(t=>(p.stock[t]||0)>0&&(p.stock[t]||0)<=(p.min??2));const n=p.name.replace('Oversized ','');
  if(totalStock(p)>0&&z.length)L.push({p:4,ic:'box',t:'Repor '+n,s:'Acabou: '+z.join(', '),a:'data-edit-prod="'+p.id+'"',tom:'bad'});
  else if(bx.length)L.push({p:5,ic:'box',t:'Estoque baixo: '+n,s:bx.map(t=>t+' '+p.stock[t]).join(' · '),a:'data-edit-prod="'+p.id+'"',tom:'warn'});
  if(!p.cost||!p.price)L.push({p:6,ic:'box',t:'Completar '+(!p.cost?'custo':'preço')+': '+n,s:'Sem isso o lucro não é calculado',a:'data-edit-prod="'+p.id+'"',tom:''})});
 const semana=(()=>{const x=new Date(h+'T12:00:00');x.setDate(x.getDate()-7);return x.toISOString().slice(0,10)})();
 if(S.products.some(p=>totalStock(p)>0)&&!S.sales.some(v=>v.date>=semana))L.push({p:7,ic:'cart',t:'Divulgar as camisas',s:'Nenhuma venda nos últimos 7 dias · postar no Instagram',a:'data-tab="vendas"',tom:''});
 return L.sort((a,b)=>a.p-b.p)}
function secProximos(){const L=proximosPassos(),aberto=(()=>{try{return localStorage.getItem('bb_prox_aberto')!=='0'}catch{return true}})();
 return `<details class="sec prox" ${aberto?'open':''} data-prox><summary><h3 style="margin:0">Próximos passos <span class="prox-n">${L.length}</span></h3><span class="prox-chev" aria-hidden="true"></span></summary>
 ${L.length?`<div class="list" style="margin-top:10px">${L.slice(0,12).map(x=>`<button class="item prox-item ${x.tom}" ${x.a}><span class="prox-ic">${svg(x.ic,18)}</span><span class="grow"><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span><span class="prox-go">›</span></button>`).join('')}</div>`:'<div class="empty" style="margin-top:10px">Tudo em dia. Nenhum próximo passo agora.</div>'}</details>`}
function vInicio(){const k=mesKey(today()),r=mesResumo(k);
 const baixos=S.products.filter(p=>SIZES.some(s=>(p.stock[s]||0)<=(p.min??2)));
 const aReceber=S.sales.filter(s=>s.status==='Pendente').reduce((a,s)=>a+saleTotal(s),0);
 const contas=S.entries.filter(e=>e.type==='Saída'&&!e.paid).sort((a,b)=>a.date.localeCompare(b.date));
 const abertos=S.budgets.filter(b=>b.status==='Aberto');
 const meses=[...Array(6)].map((_,i)=>{const d=new Date();d.setDate(15);d.setMonth(d.getMonth()-5+i);return d.toISOString().slice(0,7)});
 const vals=meses.map(m=>mesResumo(m).rec);const max=Math.max(...vals,1);
 const lm=lucroMes(k),[pv,pr]=provAtual();
 const _h=new Date().getHours();return `<section class="bb-hero"><span class="bb-hero-borda" aria-hidden="true"></span><div class="bb-hero-logo" aria-hidden="true"></div>
 <p class="bb-hero-eyebrow">${_h<12?'Bom dia':_h<18?'Boa tarde':'Boa noite'} · resumo de ${new Date().toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</p><h1 class="bb-ola">Olá, Arnold</h1>
 <figure class="bb-verso"><blockquote>“${esc(pv)}”</blockquote><figcaption>${pr}</figcaption></figure></section>
 <div class="grid4"><button class="kpi go" data-go="vendas:mes"><small>Vendido no mês</small><strong>${money(r.vendas.reduce((a,v)=>a+saleTotal(v),0))}</strong><span>${pl(r.pecas,'peça','peças')} · ${pl(r.vendas.length,'venda','vendas')} ›</span></button>
 <button class="kpi go" data-go="vendas:mes"><small>Lucro do mês</small><strong class="${lm<0?'badc':'okc'}">${money(lm)}</strong><span>só do que já foi pago ›</span></button>
 <button class="kpi go" data-go="vendas:pend"><small>A receber</small><strong>${money(aReceber)}</strong><span>vendas pendentes ›</span></button>
 <button class="kpi go" data-go="estoque"><small>Peças em estoque</small><strong>${S.products.reduce((a,p)=>a+totalStock(p),0)}</strong><span>${pl(modelos().length,'modelo','modelos')} · ${pl(S.products.length,'cor','cores')} ›</span></button></div>
 <div class="row" style="margin-top:14px"><button class="btn main" data-act="nova-venda">${svg('plus',18)} Nova venda</button><button class="btn" data-act="entrada-estoque">${svg('box',18)} Entrada de estoque</button></div>
 ${secMeta(k,r)}
 ${secProximos()}
 ${secInvest()}
 <div class="sec"><h3>Vendas pagas · últimos 6 meses</h3><div class="card"><div class="chart">${meses.map((m,i)=>`<div class="${i===5?'cur':''} go" data-go="financas@${m}" role="button" title="Ver ${mesNome(m)}"><small>${vals[i]?money(vals[i]).replace(',00',''):''}</small><i style="height:${Math.max(2,vals[i]/max*90)}%"></i><small>${mesNome(m)}</small></div>`).join('')}</div></div></div>
 <div class="sec"><h3>Estoque baixo <button class="ver" data-go="estoque">ver estoque ›</button></h3>${baixos.length?`<div class="list">${baixos.slice(0,6).map(itemProduto).join('')}</div>`:'<div class="empty">Nenhuma peça abaixo do mínimo.</div>'}</div>
 <div class="sec"><h3>Contas a pagar <button class="ver" data-go="financas">ver finanças ›</button></h3>${contas.length?`<div class="list">${contas.slice(0,5).map(itemEntrada).join('')}</div>`:'<div class="empty">Nenhuma conta pendente.</div>'}</div>
 <div class="sec"><h3>Orçamentos em aberto <button class="ver" data-go="orcamentos">ver todos ›</button></h3>${abertos.length?`<div class="list">${abertos.slice(0,5).map(itemOrc).join('')}</div>`:`<div class="empty">Nenhum em aberto. ${pl(S.budgets.length,'orçamento guardado','orçamentos guardados')} em ver todos.</div>`}</div>
 <div class="sec"><h3>Mais ferramentas</h3>${tilesMods()}</div>`}


/* ---------- meta do mês ---------- */
const metaDe=k=>(S.goals||[]).find(g=>g.id==='meta-'+k);
function secMeta(k,r){const g=metaDe(k),nome=new Date(k+'-15T12:00:00').toLocaleDateString('pt-BR',{month:'long'});
 if(!g)return `<button class="card meta go vazia" data-act="meta"><span class="meta-ic"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle class="mi-a" cx="16" cy="16" r="11"/><circle class="mi-b" cx="16" cy="16" r="6.5"/><circle cx="16" cy="16" r="2.2" fill="currentColor"/><path class="mi-s" d="M16 16l9-9M21.5 6.5l3.5.2.2 3.4"/></svg></span><span><b>Definir a meta de ${nome}</b><small>Quantas peças e quanto quer vender este mês</small></span><span class="prox-go">›</span></button>`;
 const pp=g.pecas?Math.min(100,Math.round(r.pecas/g.pecas*100)):0,pv=g.valor?Math.min(100,Math.round(r.rec/g.valor*100)):0;
 const dias=new Date(+k.slice(0,4),+k.slice(5),0).getDate(),hoje=+today().slice(8),restam=Math.max(1,dias-hoje+1),faltaP=Math.max(0,(g.pecas||0)-r.pecas);
 return `<button class="card meta go" data-act="meta"><div class="meta-h"><b>Meta de ${nome}</b><small>${faltaP?(faltaP===1?'falta 1 peça':'faltam '+faltaP+' peças')+' · '+(Math.ceil(faltaP/restam*10)/10).toString().replace('.',',')+' por dia':'meta de peças batida!'}</small></div>
  ${g.pecas?`<div class="meta-l"><span>Peças</span><div class="inv-bar"><i style="width:${pp}%"></i></div><span>${r.pecas}/${g.pecas}</span></div>`:''}
  ${g.valor?`<div class="meta-l"><span>Vendas</span><div class="inv-bar"><i style="width:${pv}%"></i></div><span>${pv}%</span></div>`:''}</button>`}
function formMeta(){const k=mesKey(today()),g=metaDe(k)||{id:'meta-'+k,month:k,pecas:0,valor:0};
 openDlg('Meta de '+new Date(k+'-15T12:00:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'}),`<div class="grid2"><label class="field">Peças a vender<input name="pecas" type="number" min="0" max="9999" inputmode="numeric" value="${g.pecas||''}"></label><label class="field">Valor em vendas (R$)<input name="valor" inputmode="decimal" value="${g.valor?fromCents(g.valor):''}"></label></div><p class="note">A barra anda sozinha com as vendas pagas do mês.</p>`,
  async f=>{const pecas=Math.max(0,parseInt(f.pecas.value)||0),valor=toCents(f.valor.value);if(!pecas&&!valor)return 'Informe as peças ou o valor.';upsert('goals',{...g,pecas,valor});toast('Meta salva.')})}
/* ---------- Estoque ---------- */
/* ---------- modelos (agrupa as cores de cada estampa) ---------- */
const CORES={'Branca':'#f7f7f4','Off-white':'#eee7d8','Bege Costeiro':'#cbb393','Preta':'#141414','Creme':'#e9dcc2','Lilás':'#b9a3d6'};
const corDe=p=>{const n=p.name;return Object.keys(CORES).sort((a,b)=>b.length-a.length).find(c=>n.endsWith(' '+c))||''};
const modeloDe=p=>{const c=corDe(p);return p.name.replace(/^Oversized /,'').replace(c?' '+c:'','').trim()};
function modelos(){const m=new Map();S.products.forEach(p=>{const k=(p.collection||'')+'|'+modeloDe(p);if(!m.has(k))m.set(k,{nome:modeloDe(p),colecao:p.collection||'',itens:[]});m.get(k).itens.push(p)});return [...m.values()].sort((a,b)=>a.colecao.localeCompare(b.colecao)||a.nome.localeCompare(b.nome,'pt-BR'))}
function cardModelo(md,i){const tot=md.itens.reduce((a,p)=>a+totalStock(p),0),p0=md.itens[0];
 return `<article class="card modelo" data-modelo="${i}"><div class="mod-foto"><img src="${esc(p0.image||LOGO)}" alt="" loading="lazy" onerror="this.src='${LOGO}'" data-foto></div>
 <div class="mod-info"><div class="mod-head"><div><b>${esc(md.nome)}</b><small>${esc(md.colecao||'Sem coleção')} · ${money(p0.price)}${p0.cost?' · custo '+money(p0.cost):''}</small></div><span class="tag ${tot===0?'bad':'ok'}">${tot} un.</span></div>
 <table class="grade"><thead><tr><th>Cor</th>${SIZES.map(z=>`<th>${z}</th>`).join('')}<th></th></tr></thead><tbody>${md.itens.map(p=>{const c=corDe(p);return `<tr data-cor-foto="${esc(p.image||'')}"><td><span class="dot" style="background:${CORES[c]||'#888'}"></span>${esc(c||p.name)}</td>${SIZES.map(z=>{const q=p.stock[z]||0;return `<td class="${q===0?'z':q<=(p.min??2)?'w':''}">${q}</td>`}).join('')}<td><button class="mini" data-edit-prod="${p.id}" aria-label="Editar ${esc(p.name)}">editar</button></td></tr>`}).join('')}</tbody></table></div></article>`}

function itemProduto(p){const t=totalStock(p),baixo=SIZES.some(s=>(p.stock[s]||0)<=(p.min??2));
 return `<button class="item" data-edit-prod="${p.id}"><img src="${esc(p.image||LOGO)}" alt="" loading="lazy" onerror="this.src='${LOGO}'"><span class="grow"><b>${esc(p.name)}</b><small>${esc(p.sku||'')}${p.collection?' · '+esc(p.collection):''}</small><span class="sizes">${SIZES.map(s=>`<span class="${(p.stock[s]||0)===0?'z':''}">${s} ${p.stock[s]||0}</span>`).join('')}</span></span><span class="end"><b>${money(p.price)}</b><span class="tag ${t===0?'bad':baixo?'warn':'ok'}">${t} un.</span></span></button>`}
function vEstoque(){const q=filtro.estoque.toLowerCase();const list=S.products.filter(p=>!q||(p.name+' '+p.sku+' '+(p.collection||'')).toLowerCase().includes(q)).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
 const valor=S.products.reduce((a,p)=>a+totalStock(p)*p.price,0);
 return `<h1 class="page">Estoque</h1><p class="lead">Uma estampa por cartão, com as cores e a grade de tamanhos. Toque numa cor para ver a foto; em "editar" para mudar quantidades ou preço. ${pl(S.products.reduce((a,p)=>a+totalStock(p),0),'peça','peças')} · ${money(valor)} em preço de venda.</p>
 <div class="row" style="margin-bottom:12px"><button class="btn main" data-act="novo-prod">${svg('plus',18)} Nova peça</button><button class="btn" data-act="entrada-estoque">Entrada de estoque</button></div>
 <input class="search" type="search" placeholder="Buscar peça…" value="${esc(filtro.estoque)}" data-filtro="estoque">
 ${(()=>{const ms=modelos().map(md=>({...md,itens:md.itens.filter(p=>list.includes(p))})).filter(md=>md.itens.length);return ms.length?`<div class="modelos">${ms.map(cardModelo).join('')}</div>`:'<div class="empty">Nenhuma peça encontrada.</div>'})()}`}
function formProd(p){const n=!p;p=p||{id:uid(),name:'',collection:'',sku:'',price:0,cost:0,image:'',stock:{P:0,M:0,G:0,GG:0},min:2};
 openDlg(n?'Nova peça':'Editar peça',`<label class="field">Nome<input name="name" value="${esc(p.name)}" required maxlength="120"></label>
  <div class="grid2"><label class="field">Coleção<input name="collection" value="${esc(p.collection||'')}" maxlength="60"></label><label class="field">Código<input name="sku" value="${esc(p.sku||'')}" maxlength="30"></label></div>
  <div class="grid2"><label class="field">Preço de venda (R$)<input name="price" inputmode="decimal" value="${fromCents(p.price)}" required></label><label class="field">Custo (R$)<input name="cost" inputmode="decimal" value="${fromCents(p.cost)}"></label></div>
  <div class="field">Quantidade por tamanho<div class="sizegrid">${SIZES.map(s=>`<label>${s}<input name="st_${s}" type="number" min="0" max="9999" inputmode="numeric" value="${p.stock[s]||0}"></label>`).join('')}</div></div>
  <div class="grid2"><label class="field">Avisar quando ficar com até<input name="min" type="number" min="0" max="999" value="${p.min??2}"></label><label class="field">Foto (link)<input name="image" value="${esc(p.image||'')}" placeholder="../img/…"></label></div>`,
  async f=>{const name=f.name.value.trim();if(!name)return 'Informe o nome.';const price=toCents(f.price.value);if(price<=0)return 'Informe o preço de venda.';
   upsert('products',{...p,name,collection:f.collection.value.trim(),sku:f.sku.value.trim(),price,cost:toCents(f.cost.value),image:f.image.value.trim(),min:Math.max(0,+f.min.value||0),stock:Object.fromEntries(SIZES.map(s=>[s,Math.max(0,parseInt(f['st_'+s].value)||0)]))});toast(n?'Peça cadastrada.':'Peça atualizada.')},
  n?null:()=>{if(S.sales.some(s=>s.items.some(i=>i.productId===p.id))&&!confirm('Esta peça aparece em vendas antigas. As vendas continuam, só a peça sai do estoque. Excluir?'))return false;if(!confirm('Excluir "'+p.name+'"? Isso não pode ser desfeito.'))return false;remove('products',p.id);toast('Peça excluída.');return true})}
function formEntrada(){openDlg('Entrada de estoque',`<p class="note">Chegou mercadoria? Escolha a peça e some as quantidades. Se quiser, lance o custo como saída nas Finanças.</p>
  <label class="field">Peça<select name="pid">${S.products.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')).map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>
  <div class="field">Quantidade que chegou<div class="sizegrid">${SIZES.map(s=>`<label>${s}<input name="q_${s}" type="number" min="0" max="9999" inputmode="numeric" value="0"></label>`).join('')}</div></div>
  <div class="grid2"><label class="field">Custo total (R$, opcional)<input name="custo" inputmode="decimal"></label><label class="field">Data<input name="date" type="date" value="${today()}"></label></div>`,
  async f=>{const p=prod(f.pid.value);if(!p)return 'Escolha a peça.';const add=Object.fromEntries(SIZES.map(s=>[s,Math.max(0,parseInt(f['q_'+s].value)||0)]));const tot=SIZES.reduce((a,s)=>a+add[s],0);if(!tot)return 'Informe pelo menos 1 peça.';
   upsert('products',{...p,stock:Object.fromEntries(SIZES.map(s=>[s,(p.stock[s]||0)+add[s]]))});
   const c=toCents(f.custo.value);if(c>0)upsert('entries',{id:uid(),date:f.date.value||today(),desc:'Compra de estoque: '+p.name+' ('+tot+' un.)',type:'Saída',category:'Estoque',value:c,paid:true});
   toast('Estoque atualizado: +'+pl(tot,'peça','peças')+'.')})}

/* ---------- Vendas ---------- */
/* 26/12/2026 (Arnold): venda boca a boca. Venda no Pix ainda pendente ganha o botão "Enviar cobrança": abre o WhatsApp com a mensagem e o link da página de Pix (cai direto no Inter, sem taxa). */
const pecaDe=p=>{const t=((p?.name||'')+' '+(p?.image||'')).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(/another/.test(t))return 'af';if(/todo.?mundo/.test(t))return 'tm';if(/nuve/.test(t))return 'nu';
 if(/freedom/.test(t))return /pret/.test(t)?'fp':/off.?white|creme/.test(t)?'fo':/branc/.test(t)?'fr':/bege/.test(t)?'fb':'';
 return /bege/.test(t)?'bb':''};
function pixVenda(s){const q=s.items.reduce((a,i)=>a+i.qty,0),tam=SIZES.map(z=>[s.items.filter(i=>i.size===z).reduce((a,i)=>a+i.qty,0),z]).filter(x=>x[0]);
 const g=new Map();s.items.forEach(i=>{const c=(pecaDe(prod(i.productId))||'xx')+i.size;g.set(c,(g.get(c)||0)+i.qty)});const pecas=[...g].map(([c,n])=>c+(n>1?n:'')).join('-');
 const nome=(s.client||'').replace(/^@/,'').trim().split(/\s+/)[0].replace(/\./g,'').slice(0,20),bruto=s.items.reduce((a,i)=>a+i.qty*i.price,0);
 const link='https://www.blessaint.com.br/p/?'+[encodeURIComponent(nome),pecas,saleTotal(s),bruto,s.id.replace(/[^A-Za-z0-9]/g,'').slice(-8).toUpperCase()].join('.');
 const h=new Date().getHours(),oi=h<12?'Bom dia':h<18?'Boa tarde':'Boa noite',t1=tam.length===1?' '+tam[0][1]:'';
 return {link,texto:`${oi}${nome?', '+nome:''}! ${q===1?`Sua camisa${t1} da BLESSAINT está separada`:`Suas ${q} camisas${t1} da BLESSAINT estão separadas`}.\nAqui está o Pix: ${link}\nMe manda o comprovante depois?`}}
const podePix=s=>s.status==='Pendente'&&s.payment==='Pix'&&saleTotal(s)>0;
function cartaoVenda(s){return podePix(s)?`<div class="vpix">${itemVenda(s)}<button type="button" class="btn main full" data-pix-venda="${s.id}">${svg('envia',18)} Enviar cobrança</button></div>`:itemVenda(s)}
// 26/12/2026 (Arnold): resumo com a foto de cada camisa e o tamanho, no lugar do texto emendado
function itemVenda(s){const n=s.items.reduce((a,i)=>a+i.qty,0);return `<button class="item venda" data-edit-venda="${s.id}"><span class="grow"><b>${esc(s.client||'Cliente não informado')}</b><small>${dataBR(s.date)} · ${esc(s.channel)} · ${esc(s.payment)}</small></span><span class="end"><b>${money(saleTotal(s))}</b><span class="tag ${s.status==='Pago'?'ok':'warn'}">${s.status}</span></span><span class="vd-fotos">${s.items.map(i=>{const p=prod(i.productId),nome=p?p.name.replace('Oversized ',''):'Peça excluída';return `<span class="vd-f" title="${esc(nome)}"><img src="${esc(p?fotoEstampa(p):LOGO)}" data-fr="${esc(p?.image||LOGO)}" alt="${esc(nome)}" loading="lazy" onerror="const f=this.dataset.fr;this.dataset.fr='${LOGO}';if(f)this.src=f;if(f==='${LOGO}')this.onerror=null"><i>${esc(i.size)}${i.qty>1?' ×'+i.qty:''}</i></span>`}).join('')}</span><small class="vd-res">${pl(n,'camisa','camisas')}${s.discount?' · desconto de '+money(s.discount):''}</small></button>`}
function vVendas(){const k=mesKey(today());const list=S.sales.filter(s=>filtro.vendas==='mes'?mesKey(s.date)===k:filtro.vendas==='pend'?s.status==='Pendente':true).sort((a,b)=>b.date.localeCompare(a.date)||(b.updatedAt-a.updatedAt));
 return `<h1 class="page">Vendas</h1><p class="lead">Cada venda dá baixa no estoque. Excluir uma venda devolve as peças ao estoque.</p>
 <div class="row" style="margin-bottom:12px"><button class="btn main" data-act="nova-venda">${svg('plus',18)} Nova venda</button></div>
 ${blocoVideos()}
 <div class="seg">${[['mes','Este mês'],['pend','A receber'],['todas','Todas']].map(([v,l])=>`<button data-seg-vendas="${v}" class="${filtro.vendas===v?'on':''}">${l}</button>`).join('')}</div>
 ${list.length?`<div class="list">${list.map(cartaoVenda).join('')}</div>`:'<div class="empty">Nenhuma venda aqui ainda.</div>'}`}
// 26/12/2026 (Arnold): lançar venda numa tela só. Escolhe o tamanho uma vez e toca nas fotos.
// mostra o lado da camisa em que fica o desenho grande
const fotoEstampa=p=>{const u=p.image||LOGO;return /freedom|todo-mundo/.test(u)?u.replace('-frente.','-costas.'):u};
const PRECO_DIRETO=8990; // venda boca a boca, no Pix
function formVenda(s){const n=!s;s=s?JSON.parse(JSON.stringify(s)):{id:uid(),date:today(),client:'',channel:'Instagram',payment:'Pix',status:'Pago',discount:0,items:[],notes:''};
 const original=n?null:JSON.parse(JSON.stringify(s));
 const ch=(p,z)=>p+'|'+z,q=new Map(),orf=s.items.filter(i=>!prod(i.productId));
 s.items.filter(i=>prod(i.productId)).forEach(i=>q.set(ch(i.productId,i.size),(q.get(ch(i.productId,i.size))||0)+i.qty));
 const precoDe=pid=>original?.items.find(o=>o.productId===pid)?.price??prod(pid)?.price??0;
 const livre=(pid,z)=>(prod(pid)?.stock[z]||0)+(original?original.items.filter(o=>o.productId===pid&&o.size===z).reduce((a,o)=>a+o.qty,0):0)-(q.get(ch(pid,z))||0);
 const itens=()=>[...q].filter(([,v])=>v>0).map(([k,v])=>{const c=k.lastIndexOf('|'),pid=k.slice(0,c);return {productId:pid,size:k.slice(c+1),qty:v,price:precoDe(pid)}}).concat(orf);
 const descDireto=()=>itens().reduce((a,i)=>a+Math.max(0,i.price-PRECO_DIRETO)*i.qty,0);
 const precos=[...new Set((s.items.length?s.items:S.products).map(i=>i.price))],tabela=precos.length===1?money(precos[0]):'Normal';
 let tam=s.items[0]?.size||'G',modo=!s.discount?'tabela':s.discount===descDireto()?'direto':'outro';
 const duas=(nome,ops,val)=>`<div class="nv-op" role="group">${ops.map(([v,l])=>`<button type="button" data-op="${nome}" data-v="${esc(v)}" aria-pressed="${v===val}" class="${v===val?'on':''}">${l}</button>`).join('')}</div><input type="hidden" name="${nome}" value="${esc(val)}">`;
 const pecas=S.products.slice().sort((a,b)=>modeloDe(a).localeCompare(modeloDe(b),'pt-BR')||corDe(a).localeCompare(corDe(b)));
 openDlg(n?'Nova venda':'Editar venda',`<label class="field">Cliente<input name="client" value="${esc(s.client)}" maxlength="80" placeholder="Nome ou @" autocomplete="off"></label>
  <div class="field">1. Tamanho<div class="nv-op" id="nvtam">${SIZES.map(z=>`<button type="button" data-tam="${z}">${z}</button>`).join('')}</div></div>
  <div class="field">2. Toque nas camisas<div class="nv-gr">${pecas.map(p=>`<div class="nv-c" data-c="${p.id}"><button type="button" class="nv-f" data-mais="${p.id}"><span class="nv-ft"><img src="${esc(fotoEstampa(p))}" data-fr="${esc(p.image||LOGO)}" alt="" onerror="const f=this.dataset.fr;this.dataset.fr='${LOGO}';if(f)this.src=f;if(f==='${LOGO}')this.onerror=null"><i class="nv-q"></i></span><b>${esc(modeloDe(p))}</b><small>${esc(corDe(p))}</small><span class="nv-e"></span></button><button type="button" class="nv-m" data-menos="${p.id}" aria-label="Tirar uma ${esc(p.name)}" hidden>${svg('x',14)}</button></div>`).join('')}</div></div>
  <div class="field">3. Preço de cada<div class="nv-op">${[['tabela',tabela],['direto',money(PRECO_DIRETO)],['outro','Desconto']].map(([v,l])=>`<button type="button" data-modo="${v}">${l}</button>`).join('')}</div></div>
  <label class="field" id="nvdesc">Desconto no total (R$)<input name="discount" inputmode="decimal" value="${fromCents(s.discount)}"></label>
  <div class="field">4. Pagamento${duas('status',[['Pago','Já pagou'],['Pendente','Vai pagar']],s.status)}</div>
  <details class="nv-mais"${n?'':' open'}><summary>${svg('plus',16)} Forma, canal, data e observação</summary><div>
  <div class="grid2"><label class="field">Forma<select name="payment">${['Pix','Cartão','Dinheiro','Link de pagamento','Outro'].map(c=>`<option ${c===s.payment?'selected':''}>${c}</option>`).join('')}</select></label><label class="field">Canal<select name="channel">${['Boca a boca','Instagram','WhatsApp','Site','Loja / evento','Pré-venda','Outro'].map(c=>`<option ${c===s.channel?'selected':''}>${c}</option>`).join('')}</select></label></div>
  <label class="field">Data<input name="date" type="date" value="${s.date}"></label>
  <label class="field">Observação<input name="notes" value="${esc(s.notes||'')}" maxlength="200"></label></div></details>`,
  async f=>{const items=itens();
   if(!items.length)return 'Toque em pelo menos 1 camisa.';
   // estoque: devolve o que a venda antiga tirou e tira o da nova
   const stock=Object.fromEntries(S.products.map(p=>[p.id,{...p.stock}]));
   original?.items.forEach(i=>{if(stock[i.productId])stock[i.productId][i.size]=(stock[i.productId][i.size]||0)+i.qty});
   // 12/12/2026: não deixa vender sem estoque (antes perguntava e zerava)
   for(const i of items){const st=stock[i.productId];if(!st)continue;st[i.size]=(st[i.size]||0)-i.qty;if(st[i.size]<0){const p=prod(i.productId),tem=st[i.size]+i.qty;return 'Sem estoque: '+p.name.replace('Oversized ','')+' tamanho '+i.size+(tem>0?' (só tem '+pl(tem,'peça','peças')+').':' (acabou).')+' Dê entrada no estoque antes de vender.'}}
   S.products.forEach(p=>{if(JSON.stringify(p.stock)!==JSON.stringify(stock[p.id]))upsert('products',{...p,stock:stock[p.id]})});
   upsert('sales',{...s,date:f.date.value||today(),client:f.client.value.trim(),channel:f.channel.value,payment:f.payment.value,status:f.status.value,discount:toCents(f.discount.value),notes:f.notes.value.trim(),items});toast(n?'Venda registrada e estoque atualizado.':'Venda atualizada.')},
  n?null:()=>{if(!confirm('Excluir esta venda? As peças voltam para o estoque.'))return false;original.items.forEach(i=>{const p=prod(i.productId);if(p)upsert('products',{...p,stock:{...p.stock,[i.size]:(p.stock[i.size]||0)+i.qty}})});remove('sales',s.id);toast('Venda excluída e peças devolvidas.');return true},
  form=>{const foot=form.querySelector('.mf');foot.classList.add('nv-pe');const erro=form.querySelector('#derr');foot.insertAdjacentHTML('afterbegin','<div class="nv-tot"><small id="nvn"></small><b id="tot"></b></div>');foot.prepend(erro);
   const pinta=()=>{erro.textContent='';
    if(modo==='tabela')form.discount.value=fromCents(0);else if(modo==='direto')form.discount.value=fromCents(descDireto());
    form.querySelectorAll('[data-tam]').forEach(b=>{const on=b.dataset.tam===tam;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
    form.querySelectorAll('[data-modo]').forEach(b=>{const on=b.dataset.modo===modo;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
    form.querySelector('#nvdesc').hidden=modo!=='outro';
    form.querySelectorAll('[data-c]').forEach(c=>{const pid=c.dataset.c,tem=SIZES.map(z=>[z,q.get(ch(pid,z))||0]).filter(x=>x[1]),l=livre(pid,tam);
     c.classList.toggle('on',!!tem.length);c.classList.toggle('z',l<=0&&!tem.length);
     c.querySelector('.nv-q').textContent=tem.map(([z,v])=>v>1?v+z:z).join(' ');
     c.querySelector('.nv-e').textContent=l>0?'tem '+l+' '+tam:'sem '+tam;c.querySelector('.nv-m').hidden=!tem.length});
    const it=itens(),t=it.reduce((a,i)=>a+i.qty,0);form.querySelector('#nvn').textContent=t?pl(t,'camisa','camisas'):'Nenhuma camisa';
    form.querySelector('#tot').textContent=money(Math.max(0,it.reduce((a,i)=>a+i.qty*i.price,0)-toCents(form.discount.value)))};
   form.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.tam)tam=d.tam;else if(d.modo){modo=d.modo;if(n&&!canalMexido)form.channel.value=modo==='direto'?'Boca a boca':s.channel}
    else if(d.mais){if(livre(d.mais,tam)<=0){erro.textContent='Sem estoque no tamanho '+tam+'.';return}q.set(ch(d.mais,tam),(q.get(ch(d.mais,tam))||0)+1)}
    else if(d.menos){const z=q.get(ch(d.menos,tam))?tam:SIZES.find(z=>q.get(ch(d.menos,z)));if(z)q.set(ch(d.menos,z),q.get(ch(d.menos,z))-1)}
    else if(d.op){form.elements[d.op].value=d.v;b.parentNode.querySelectorAll('button').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});return}
    else return;pinta()});
   let canalMexido=false;form.channel.addEventListener('change',()=>{canalMexido=true});
   form.discount.addEventListener('input',pinta);pinta()})}

/* ---------- Orçamentos ---------- */
function itemOrc(b){const venc=b.status==='Aberto'&&b.validUntil&&b.validUntil<today();return `<button class="item" data-edit-orc="${b.id}"><span class="grow"><b>${esc(b.title)}</b><small>${esc(b.kind)} · ${esc(b.party||'sem nome')} · ${dataBR(b.date)}</small>${b.validUntil?`<small>${venc?'Venceu':'Válido até'} ${dataBR(b.validUntil)}</small>`:''}</span><span class="end"><b>${money(b.value)}</b><span class="tag ${b.status==='Aprovado'?'ok':b.status==='Recusado'||venc?'bad':'warn'}">${venc?'Vencido':b.status}</span></span></button>`}
function vOrc(){const list=S.budgets.filter(b=>filtro.orc==='Todos'||b.status===filtro.orc).sort((a,b)=>b.date.localeCompare(a.date));
 return `<h1 class="page">Orçamentos</h1><p class="lead">Orçamentos que você pediu (fornecedores, estampas, produção) e que enviou (atacado, parcerias).</p>
 <div class="row" style="margin-bottom:12px"><button class="btn main" data-act="novo-orc">${svg('plus',18)} Novo orçamento</button></div>
 <div class="seg">${['Todos','Aberto','Aprovado','Recusado'].map(v=>`<button data-seg-orc="${v}" class="${filtro.orc===v?'on':''}">${v==='Aberto'?'Em aberto':v==='Todos'?'Todos':v+'s'}</button>`).join('')}</div>
 ${list.length?`<div class="list">${list.map(itemOrc).join('')}</div>`:'<div class="empty">Nenhum orçamento aqui.</div>'}`}
function formOrc(b){const n=!b;b=b||{id:uid(),date:today(),title:'',kind:'Recebido de fornecedor',party:'',value:0,status:'Aberto',validUntil:'',details:''};
 openDlg(n?'Novo orçamento':'Editar orçamento',`<label class="field">O que é<input name="title" value="${esc(b.title)}" required maxlength="120" placeholder="Ex.: 50 camisetas oversized, estampa silk"></label>
  <div class="grid2"><label class="field">Tipo<select name="kind">${['Recebido de fornecedor','Enviado para cliente'].map(c=>`<option ${c===b.kind?'selected':''}>${c}</option>`).join('')}</select></label><label class="field">Fornecedor / cliente<input name="party" value="${esc(b.party)}" maxlength="80"></label></div>
  <div class="grid2"><label class="field">Valor total (R$)<input name="value" inputmode="decimal" value="${fromCents(b.value)}" required></label><label class="field">Situação<select name="status">${['Aberto','Aprovado','Recusado'].map(c=>`<option ${c===b.status?'selected':''}>${c}</option>`).join('')}</select></label></div>
  <div class="grid2"><label class="field">Data<input name="date" type="date" value="${b.date}"></label><label class="field">Válido até<input name="validUntil" type="date" value="${b.validUntil||''}"></label></div>
  <label class="field">Detalhes (itens, prazos, condições)<textarea name="details" maxlength="3000">${esc(b.details||'')}</textarea></label>
  ${n?'':`<label class="check"><input type="checkbox" name="lancar"> Lançar nas Finanças como ${b.kind.startsWith('Recebido')?'conta a pagar':'valor a receber'} (ao aprovar)</label>`}`,
  async f=>{const title=f.title.value.trim();if(!title)return 'Informe o que é o orçamento.';const value=toCents(f.value.value);if(value<=0)return 'Informe o valor.';
   const nb={...b,title,kind:f.kind.value,party:f.party.value.trim(),value,status:f.status.value,date:f.date.value||today(),validUntil:f.validUntil.value,details:f.details.value.trim()};upsert('budgets',nb);
   if(f.lancar?.checked&&nb.status==='Aprovado')upsert('entries',{id:uid(),date:today(),desc:'Orçamento: '+title+(nb.party?' · '+nb.party:''),type:nb.kind.startsWith('Recebido')?'Saída':'Entrada',category:'Orçamento',value,paid:false});
   toast(n?'Orçamento salvo.':'Orçamento atualizado.')},
  n?null:()=>{if(!confirm('Excluir o orçamento "'+b.title+'"?'))return false;remove('budgets',b.id);toast('Orçamento excluído.');return true})}

/* ---------- Finanças ---------- */
function itemEntrada(e){const late=!e.paid&&!!e.date&&e.date<today();return `<button class="item" data-edit-ent="${e.id}"><span class="grow"><b>${esc(e.desc)}</b><small>${e.date?dataBR(e.date):'Sem data'} · ${esc(e.category||'Geral')}</small></span><span class="end"><b style="color:${e.type==='Entrada'?'var(--ok)':'var(--text)'}">${e.type==='Entrada'?'+':'−'} ${money(e.value)}</b><span class="tag ${e.paid?'ok':late?'bad':'warn'}">${e.paid?(e.type==='Entrada'?'Recebido':'Pago'):late?'Atrasado':'Pendente'}</span></span></button>`}
// 26/12/2026 (Arnold): venda "Vai pagar" aparece nas Finanças como dinheiro a receber. Não entra no saldo até ser paga.
function itemReceber(s){const n=s.items.reduce((a,i)=>a+i.qty,0);return `<button class="item" data-edit-venda="${s.id}"><span class="grow"><b>${esc(s.client||'Cliente não informado')}</b><small>${dataBR(s.date)} · ${pl(n,'camisa','camisas')} · ${esc(s.payment)}</small></span><span class="end"><b style="color:var(--ok)">+ ${money(saleTotal(s))}</b><span class="tag warn">A receber</span></span></button>`}
function vFin(){const k=filtro.fin||mesKey(today()),r=mesResumo(k);const areceber=S.sales.filter(s=>s.status==='Pendente'&&mesKey(s.date)<=k).sort((a,b)=>a.date.localeCompare(b.date));const list=S.entries.filter(e=>mesKey(e.date)===k||(!e.paid&&mesKey(e.date)<k)).sort((a,b)=>a.date.localeCompare(b.date));
 const opts=[...new Set([mesKey(today()),...S.entries.map(e=>mesKey(e.date)),...S.sales.map(s=>mesKey(s.date))].filter(Boolean))].sort().reverse();
 return `<h1 class="page">Finanças</h1><p class="lead">As vendas pagas entram sozinhas. Aqui você lança o resto: compras, fretes, anúncios, taxas e outras entradas.</p>
 <div class="row" style="margin-bottom:12px"><button class="btn main" data-act="nova-saida">${svg('plus',18)} Saída</button><button class="btn" data-act="nova-entrada">${svg('plus',18)} Entrada</button><select data-filtro="fin" style="width:auto;margin-left:auto" aria-label="Mês">${opts.map(o=>`<option value="${o}" ${o===k?'selected':''}>${new Date(o+'-15T12:00:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</option>`).join('')}</select></div>
 <div class="grid4"><div class="kpi"><small>Vendas pagas</small><strong>${money(r.rec)}</strong></div><div class="kpi"><small>Outras entradas</small><strong>${money(r.extras)}</strong></div><div class="kpi"><small>Saídas pagas</small><strong>${money(r.saidas)}</strong></div><div class="kpi"><small>Saldo</small><strong style="color:${r.saldo<0?'var(--bad)':'var(--ok)'}">${money(r.saldo)}</strong></div></div>
 ${areceber.length?`<div class="sec"><h3>A receber de clientes · ${money(areceber.reduce((a,s)=>a+saleTotal(s),0))}</h3><p class="note" style="margin-bottom:8px">Ainda não entra no saldo. Quando o dinheiro cair, toque na venda e marque Já pagou.</p><div class="list">${areceber.map(itemReceber).join('')}</div></div>`:''}
 <div class="sec"><h3>Lançamentos do mês e pendentes</h3>${list.length?`<div class="list">${list.map(itemEntrada).join('')}</div>`:'<div class="empty">Nenhum lançamento neste mês.</div>'}</div>`}
function formEntradaFin(e,type){const n=!e;e=e||{id:uid(),date:today(),desc:'',type,category:type==='Saída'?'Estoque':'Outros',value:0,paid:true};
 const cats=e.type==='Saída'?['Estoque','Estampa / produção','Frete','Anúncios','Embalagem','Taxas','Outros']:['Atacado','Parceria','Aporte','Outros'];
 openDlg((n?'Nova ':'Editar ')+e.type.toLowerCase(),`<label class="field">Descrição<input name="desc" value="${esc(e.desc)}" required maxlength="140"></label>
  <div class="grid2"><label class="field">Valor (R$)<input name="value" inputmode="decimal" value="${fromCents(e.value)}" required></label><label class="field">Data<input name="date" type="date" value="${e.date}"></label></div>
  <div class="grid2"><label class="field">Categoria<select name="category">${cats.map(c=>`<option ${c===e.category?'selected':''}>${c}</option>`).join('')}</select></label><label class="field">Situação<select name="paid"><option value="1" ${e.paid?'selected':''}>${e.type==='Saída'?'Pago':'Recebido'}</option><option value="0" ${e.paid?'':'selected'}>Pendente</option></select></label></div>`,
  async f=>{const desc=f.desc.value.trim();if(!desc)return 'Informe a descrição.';const value=toCents(f.value.value);if(value<=0)return 'Informe o valor.';upsert('entries',{...e,desc,value,date:f.date.value||(f.paid.value==='1'||e.date?today():''),category:f.category.value,paid:f.paid.value==='1'});toast('Lançamento salvo.')},
  n?null:()=>{if(!confirm('Excluir este lançamento?'))return false;remove('entries',e.id);toast('Lançamento excluído.');return true})}

/* ---------- Ajustes ---------- */
function vAjustes(){return `<h1 class="page">Ajustes</h1><p class="lead">Conta conectada: <b>${esc(COFRE?.user||'')}</b>. Os dados ficam num repositório privado do GitHub e aparecem iguais em todos os aparelhos.</p>
 <div class="list">
 <div class="card" style="display:grid;gap:10px"><b>Instalar no iPhone</b><p class="note">No Safari, toque em Compartilhar → "Adicionar à Tela de Início". Vira um ícone de app.</p></div>
 <div class="card" style="display:grid;gap:10px"><b>Cópia dos dados</b><p class="note">Baixe uma cópia (arquivo .json) uma vez por mês para guardar no Drive.</p><button class="btn" data-act="export">Baixar cópia</button></div>
 <div class="card" style="display:grid;gap:10px"><b>Trazer um backup</b><p class="note">Escolha um arquivo .json baixado em "Baixar cópia" ou exportado da versão antiga. Nada é apagado: o que já existe continua e o que é novo entra.</p><label class="btn" for="impArq">${svg('subir',18)} Escolher arquivo</label><input id="impArq" class="sr" type="file" accept=".json,application/json"></div>
 <form class="card" id="fsenha" style="display:grid;gap:10px"><b>Trocar senha</b>${pwField('ns1','Nova senha','new-password')}${pwField('ns2','Repita a nova senha','new-password')}<button class="btn">Trocar senha</button></form>
 <form class="card" id="ftok" style="display:grid;gap:10px"><b>Trocar chave do GitHub</b><p class="note">Use quando a chave vencer (validade de 1 ano). Mesmas permissões do primeiro acesso: repositórios Blessaint e studio-evolution-gestao-dados, Contents em leitura e escrita.</p><input id="ntok" type="password" placeholder="github_pat_…" autocomplete="off"><button class="btn">Salvar nova chave</button></form>
 <button class="btn danger" data-act="sair">Sair deste aparelho</button>
 <p class="note">Esqueceu a senha? Os dados não se perdem: ficam no GitHub. É só criar um cadeado novo com o Studio.</p>
 <p class="note">Feito pelo Studio Evolution Tech.</p></div>`}

/* ===================== Módulos trazidos da versão antiga (12/12/2026) =====================
   Fornecedores, Compras, Preços e margem, Drop e pré-vendas, Patrimônio, Relatórios,
   Calculadora, Minhas tarefas, Central do projeto, Busca geral e Importar backup.
   Tudo fica no mesmo blessaint-business.json, nas listas novas de KINDS. Valores em centavos, como o resto do app. */
const norm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const pctTxt=n=>(Math.round(n*10)/10).toLocaleString('pt-BR')+'%';
const numBR=v=>{const t=String(v??'').trim();if(/^\d+\.\d{1,2}$/.test(t))return Number(t)||0;return Number(t.replace(/\./g,'').replace(',','.'))||0};
const DROP_PADRAO={id:'drop',nome:'DROP DIVINE',presale:10990,normal:12990,meta:0,metaNome:'Entrada do fornecedor'};
const cfgDrop=()=>({...DROP_PADRAO,...(S.settings.find(x=>x.id==='drop')||{})});
const forn=id=>S.suppliers.find(x=>x.id===id);
const fornNome=id=>forn(id)?.name||'Sem fornecedor';
const nomeCurto=p=>p?p.name.replace('Oversized ',''):'';
const ordemPecas=()=>S.products.slice().sort((a,b)=>modeloDe(a).localeCompare(modeloDe(b),'pt-BR')||corDe(a).localeCompare(corDe(b),'pt-BR'));
const optsPecas=(sel,vazio)=>(vazio?`<option value="">${esc(vazio)}</option>`:'')+ordemPecas().map(p=>`<option value="${p.id}" ${p.id===sel?'selected':''}>${esc(nomeCurto(p))}</option>`).join('');
const PAGTOS=['Pix','Cartão','Dinheiro','Link de pagamento','Outro'];
const vazio=t=>`<div class="empty">${t}</div>`;
const lista=(arr,fn,txt)=>arr.length?`<div class="list">${arr.map(fn).join('')}</div>`:vazio(txt);
function tilesMods(){return `<div class="mods">${MODS.map(([id,l,i])=>`<button class="card go mod-tile" data-go="${id}"><span class="mod-ic">${svg(i,22)}</span><b>${l}</b></button>`).join('')}</div>`}
function vMais(){return `<h1 class="page">Mais</h1><p class="lead">Todas as ferramentas do BLESSAINT Business num lugar só.</p>${tilesMods()}`}

/* ---------- Fornecedores ---------- */
function comparacoes(){const g=new Map();S.quotes.forEach(q=>{const k=norm(q.product).trim();if(!k)return;if(!g.has(k))g.set(k,{nome:q.product,por:new Map()});const e=g.get(k),cur=e.por.get(q.supplierId);if(!cur||(q.date||'')>(cur.date||'')||((q.date||'')===(cur.date||'')&&(q.updatedAt||0)>(cur.updatedAt||0)))e.por.set(q.supplierId,q)});
 return [...g.values()].map(e=>{const l=[...e.por.values()].sort((a,b)=>a.unitPrice-b.unitPrice);return {nome:e.nome,melhor:l[0],pior:l[l.length-1],n:l.length,dif:l.length>1?l[l.length-1].unitPrice-l[0].unitPrice:0}}).sort((a,b)=>b.dif-a.dif||a.nome.localeCompare(b.nome,'pt-BR'))}
const itemCot=q=>`<button class="item" data-ed="quotes:${q.id}"><span class="grow"><b>${esc(q.product)}</b><small>${esc(fornNome(q.supplierId))}${q.date?' · '+dataBR(q.date):''}${q.notes?' · '+esc(q.notes):''}</small></span><span class="end"><b>${money(q.unitPrice)}</b><span class="tag">por unidade</span></span></button>`;
function vForn(){const cs=comparacoes(),eco=cs.reduce((a,c)=>a+c.dif,0);
 return `<h1 class="page">Fornecedores</h1><p class="lead">Quem fabrica, estampa e entrega. Lance o preço que cada um passou e veja quem é mais barato para o mesmo item.</p>
 <div class="row" style="margin-bottom:12px"><button class="btn main" data-mod="forn-novo">${svg('plus',18)} Fornecedor</button><button class="btn" data-mod="cot-nova">${svg('plus',18)} Preço</button></div>
 <div class="grid4"><div class="kpi"><small>Fornecedores</small><strong>${S.suppliers.length}</strong><span>cadastrados</span></div><div class="kpi"><small>Preços lançados</small><strong>${S.quotes.length}</strong><span>cotações</span></div><div class="kpi"><small>Itens comparados</small><strong>${cs.filter(c=>c.n>1).length}</strong><span>com 2 ou mais</span></div><div class="kpi"><small>Economia</small><strong>${money(eco)}</strong><span>por unidade</span></div></div>
 <div class="sec"><h3>Melhor preço por item</h3>${lista(cs,c=>`<button class="item" data-ed="quotes:${c.melhor.id}"><span class="grow"><b>${esc(c.nome)}</b><small>Mais barato: ${esc(fornNome(c.melhor.supplierId))}${c.n>1?' · mais caro: '+esc(fornNome(c.pior.supplierId))+' '+money(c.pior.unitPrice):''}</small></span><span class="end"><b>${money(c.melhor.unitPrice)}</b><span class="tag ${c.dif?'ok':''}">${c.n>1?'economiza '+money(c.dif):'1 fornecedor'}</span></span></button>`,'Lance o preço que cada fornecedor passou. Com 2 ou mais para o mesmo item, a comparação aparece aqui.')}</div>
 <div class="sec"><h3>Cadastro</h3>${lista(S.suppliers.slice().sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')),s=>`<button class="item" data-ed="suppliers:${s.id}"><span class="prox-ic">${svg('forn',18)}</span><span class="grow"><b>${esc(s.name)}</b><small>${esc([s.contact,s.phone].filter(Boolean).join(' · ')||'Sem contato')}</small></span><span class="end"><span class="tag">${pl(S.quotes.filter(q=>q.supplierId===s.id).length,'preço','preços')}</span></span></button>`,'Nenhum fornecedor cadastrado.')}</div>
 <div class="sec"><h3>Histórico de preços</h3>${lista(S.quotes.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.updatedAt||0)-(a.updatedAt||0)),itemCot,'Nenhum preço lançado.')}</div>`}
function formForn(s){const n=!s;s=s||{id:uid(),name:'',contact:'',phone:'',notes:''};
 openDlg(n?'Novo fornecedor':'Editar fornecedor',`<label class="field">Nome da empresa<input name="name" value="${esc(s.name)}" required maxlength="120"></label>
  <div class="grid2"><label class="field">Vendedor / contato<input name="contact" value="${esc(s.contact||'')}" maxlength="120"></label><label class="field">Telefone<input name="phone" value="${esc(s.phone||'')}" maxlength="60" inputmode="tel"></label></div>
  <label class="field">Observações (prazo, pagamento, qualidade)<textarea name="notes" maxlength="1000">${esc(s.notes||'')}</textarea></label>`,
  async f=>{const name=f.name.value.trim();if(!name)return 'Informe o nome.';if(S.suppliers.some(x=>x.id!==s.id&&norm(x.name)===norm(name)))return 'Este fornecedor já está cadastrado.';upsert('suppliers',{...s,name,contact:f.contact.value.trim(),phone:f.phone.value.trim(),notes:f.notes.value.trim()});toast(n?'Fornecedor cadastrado.':'Fornecedor atualizado.')},
  n?null:()=>{const usado=S.quotes.some(q=>q.supplierId===s.id)||S.purchases.some(p=>p.supplierId===s.id);if(!confirm(usado?'Este fornecedor tem preços ou compras lançados. Eles continuam, mas sem o nome do fornecedor. Excluir?':'Excluir "'+s.name+'"?'))return false;remove('suppliers',s.id);toast('Fornecedor excluído.');return true})}
function formCot(q){if(!S.suppliers.length)return toast('Cadastre um fornecedor primeiro.');const n=!q;q=q||{id:uid(),product:'',supplierId:S.suppliers[0].id,unitPrice:0,date:today(),notes:''};
 const nomes=[...new Set([...S.products.map(nomeCurto),...S.quotes.map(x=>x.product)])].sort((a,b)=>a.localeCompare(b,'pt-BR'));
 openDlg(n?'Novo preço':'Editar preço',`<label class="field">Item (o mesmo nome compara os fornecedores)<input name="product" value="${esc(q.product)}" required maxlength="120" list="cotItens" placeholder="Ex.: Camiseta oversized preta"><datalist id="cotItens">${nomes.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>
  <div class="grid2"><label class="field">Fornecedor<select name="supplierId">${S.suppliers.map(s=>`<option value="${s.id}" ${s.id===q.supplierId?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label><label class="field">Preço un. (R$)<input name="unitPrice" inputmode="decimal" value="${fromCents(q.unitPrice)}" required></label></div>
  <div class="grid2"><label class="field">Data<input name="date" type="date" value="${q.date||''}"></label><label class="field">Condições<input name="notes" value="${esc(q.notes||'')}" maxlength="200" placeholder="Prazo, frete, mínimo"></label></div>`,
  async f=>{const product=f.product.value.trim();if(!product)return 'Informe o item.';const unitPrice=toCents(f.unitPrice.value);if(unitPrice<=0)return 'Informe o preço.';upsert('quotes',{...q,product,supplierId:f.supplierId.value,unitPrice,date:f.date.value,notes:f.notes.value.trim()});toast('Preço salvo.')},
  n?null:()=>{if(!confirm('Excluir este preço?'))return false;remove('quotes',q.id);toast('Preço excluído.');return true})}

/* ---------- Compras ---------- */
const compraPecas=p=>(p.items||[]).reduce((a,i)=>a+(+i.qty||0),0);
const compraTotal=p=>p.reportedTotal!=null?p.reportedTotal:(p.items||[]).reduce((a,i)=>a+(+i.qty||0)*(i.unitCost||0),0)+(p.freight||0);
const compraFalta=p=>Math.max(0,compraTotal(p)-(p.paid||0));
const custoReal=p=>{const n=compraPecas(p);return n?Math.round(compraTotal(p)/n):0};
function itemCompra(p){const f=compraFalta(p),rec=p.status==='Recebido';return `<button class="item" data-ed="purchases:${p.id}"><span class="prox-ic">${svg('sacola',18)}</span><span class="grow"><b>${esc(fornNome(p.supplierId))}</b><small>${p.date?dataBR(p.date):'Sem data'} · ${pl(compraPecas(p),'item','itens')} · custo real ${money(custoReal(p))} por item</small><small>${esc((p.items||[]).map(i=>(prod(i.productId)?nomeCurto(prod(i.productId)):i.name)+(i.size?' '+i.size:'')+' ×'+i.qty).join(', '))}</small></span><span class="end"><b>${money(compraTotal(p))}</b><span class="tag ${f?'warn':rec?'ok':''}">${f?'falta '+money(f):rec?'Recebida':'A chegar'}</span></span></button>`}
function vCompras(){const ps=S.purchases,fl=filtro.compras;const list=ps.filter(p=>fl==='todas'||(fl==='rec'?p.status==='Recebido':(p.status!=='Recebido'||compraFalta(p)>0))).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
 const tot=ps.reduce((a,p)=>a+compraTotal(p),0),pago=ps.reduce((a,p)=>a+Math.min(p.paid||0,compraTotal(p)),0),aReceber=ps.filter(p=>p.status!=='Recebido').reduce((a,p)=>a+compraPecas(p),0);
 return `<h1 class="page">Compras</h1><p class="lead">Pedidos feitos aos fornecedores. O custo real soma as peças e o frete. Quando marcar como recebida, as camisas entram sozinhas no estoque.</p>
 <div class="row" style="margin-bottom:12px"><button class="btn main" data-mod="compra-nova">${svg('plus',18)} Nova compra</button></div>
 <div class="grid4"><div class="kpi"><small>Comprado</small><strong>${money(tot)}</strong><span>${pl(ps.length,'pedido','pedidos')}</span></div><div class="kpi"><small>Pago</small><strong>${money(pago)}</strong><span>aos fornecedores</span></div><div class="kpi"><small>A pagar</small><strong class="${tot-pago>0?'badc':''}">${money(tot-pago)}</strong><span>saldo das compras</span></div><div class="kpi"><small>A receber</small><strong>${aReceber}</strong><span>itens ainda não chegaram</span></div></div>
 <div class="seg" style="margin-top:14px">${[['aberto','Em aberto'],['rec','Recebidas'],['todas','Todas']].map(([v,l])=>`<button data-seg="compras:${v}" class="${fl===v?'on':''}">${l}</button>`).join('')}</div>
 ${lista(list,itemCompra,'Nenhuma compra aqui.')}`}
function syncCompraFin(p){const tot=compraTotal(p),desc='Compra: '+fornNome(p.supplierId)+' ('+pl(compraPecas(p),'item','itens')+')';
 [[p.entIds[0],p.lancar?Math.min(p.paid||0,tot):0,true,p.date||today()],[p.entIds[1],p.lancar?compraFalta(p):0,false,'']].forEach(([id,v,paid,date])=>{const ex=S.entries.find(e=>e.id===id);
  if(v>0)upsert('entries',{...(ex||{}),id,date:ex?.paid&&!paid?ex.date:date,desc,type:'Saída',category:'Estoque',value:v,paid:paid||!!ex?.paid,purchaseId:p.id});else if(ex)remove('entries',id)})}
function formCompra(p){const n=!p;p=p?JSON.parse(JSON.stringify(p)):{id:uid(),supplierId:S.suppliers[0]?.id||'',date:today(),status:'Pedido',paid:0,freight:0,items:[],notes:'',lancar:true};
 const linha=(it)=>`<div class="pline" data-pl><select name="c_p" class="full" aria-label="Item">${optsPecas(it.productId,'Insumo / outro item')}</select><input name="c_n" class="full" placeholder="Nome do item (ex.: etiquetas)" maxlength="80" value="${esc(it.productId?'':it.name||'')}" ${it.productId?'hidden':''} aria-label="Nome do item"><label class="pcap">Tamanho<select name="c_s">${['',...SIZES].map(z=>`<option value="${z}" ${z===(it.size||'')?'selected':''}>${z||'—'}</option>`).join('')}</select></label><label class="pcap">Qtd.<input name="c_q" type="number" min="1" max="9999" inputmode="numeric" value="${it.qty||1}"></label><label class="pcap">Custo un.<input name="c_c" inputmode="decimal" placeholder="0,00" value="${fromCents(it.unitCost)}" aria-label="Custo por unidade (R$)"></label><button type="button" data-rm-pl aria-label="Remover item">${svg('x',18)}</button></div>`;
 const novaLinha=()=>{const p0=ordemPecas()[0];return {productId:p0?.id||'',size:p0?'M':'',qty:1,unitCost:p0?.cost||0}};
 openDlg(n?'Nova compra':'Editar compra',`<div class="grid2"><label class="field">Fornecedor<select name="supplierId"><option value="">Sem fornecedor</option>${S.suppliers.map(s=>`<option value="${s.id}" ${s.id===p.supplierId?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label><label class="field">Data<input name="date" type="date" value="${p.date||''}"></label></div>
  <div class="grid2"><label class="field">Situação<select name="status"><option value="Pedido" ${p.status!=='Recebido'?'selected':''}>Pedido feito</option><option value="Recebido" ${p.status==='Recebido'?'selected':''}>Recebido</option></select></label><label class="field">Já pago (R$)<input name="paid" inputmode="decimal" value="${fromCents(p.paid)}"></label></div>
  ${p.stockApplied?'<p class="note">As peças desta compra já entraram no estoque. Mudar os itens aqui não mexe mais no estoque.</p>':''}
  ${p.reportedTotal!=null?`<p class="note">Compra trazida da versão antiga com total de ${money(p.reportedTotal)}. Ao salvar, o total passa a ser a soma dos itens e do frete.</p>`:''}
  <div class="field">Itens da compra (custo em R$)<div class="plines" id="plines">${(p.items.length?p.items:[novaLinha()]).map(linha).join('')}</div><button type="button" class="btn small" id="addpl" style="justify-self:start;margin-top:6px">${svg('plus',16)} Adicionar item</button></div>
  <div class="grid2"><label class="field">Frete (R$)<input name="freight" inputmode="decimal" value="${fromCents(p.freight)}"></label><label class="field">Observação<input name="notes" value="${esc(p.notes||'')}" maxlength="300"></label></div>
  <label class="check"><input type="checkbox" name="lancar" ${p.lancar?'checked':''}> Lançar nas Finanças (o pago e o que falta pagar)</label>
  <div class="total"><span>Total</span><span id="ctot"></span></div><p class="note" id="creal"></p>`,
  async f=>{const items=[...f.querySelectorAll('[data-pl]')].map(l=>{const pr=prod(l.querySelector('[name=c_p]').value);return {productId:pr?pr.id:'',name:pr?pr.name:l.querySelector('[name=c_n]').value.trim(),size:pr?l.querySelector('[name=c_s]').value:'',qty:Math.max(1,parseInt(l.querySelector('[name=c_q]').value)||1),unitCost:toCents(l.querySelector('[name=c_c]').value)}}).filter(i=>i.productId||i.name);
   if(!items.length)return 'Adicione pelo menos 1 item (escolha a camisa ou escreva o nome do insumo).';
   if(items.some(i=>i.productId&&!i.size))return 'Escolha o tamanho de cada camisa.';
   const np={...p,supplierId:f.supplierId.value,date:f.date.value,status:f.status.value,paid:toCents(f.paid.value),freight:toCents(f.freight.value),notes:f.notes.value.trim(),items,lancar:f.lancar.checked};delete np.reportedTotal;
   if(np.paid>compraTotal(np))return 'O valor pago passa do total da compra ('+money(compraTotal(np))+').';
   np.entIds=np.entIds||[uid(),uid()];
   if(np.status==='Recebido'&&!np.stockApplied){const pecas=compraPecas(np),frete=pecas?np.freight/pecas:0;const add={};
    items.forEach(i=>{if(!i.productId)return;(add[i.productId]??={c:0,q:{}});add[i.productId].q[i.size]=(add[i.productId].q[i.size]||0)+i.qty;if(i.unitCost)add[i.productId].c=Math.round(i.unitCost+frete)});
    Object.entries(add).forEach(([id,a])=>{const pr=prod(id);if(!pr)return;upsert('products',{...pr,cost:a.c||pr.cost,stock:Object.fromEntries(SIZES.map(z=>[z,(pr.stock[z]||0)+(a.q[z]||0)]))})});
    np.stockApplied=true}
   upsert('purchases',np);syncCompraFin(np);toast(np.stockApplied&&!p.stockApplied?'Compra recebida: peças somadas ao estoque e custo atualizado.':n?'Compra salva.':'Compra atualizada.')},
  n?null:()=>{if(!confirm('Excluir esta compra?'+(p.stockApplied?' As peças continuam no estoque.':'')+(p.entIds?' Os lançamentos ligados a ela nas Finanças também saem.':'')))return false;(p.entIds||[]).forEach(id=>{if(S.entries.some(e=>e.id===id))remove('entries',id)});remove('purchases',p.id);toast('Compra excluída.');return true},
  form=>{const box=form.querySelector('#plines');
   const conta=()=>{const items=[...box.querySelectorAll('[data-pl]')].map(l=>({qty:parseInt(l.querySelector('[name=c_q]').value)||0,unitCost:toCents(l.querySelector('[name=c_c]').value)}));const t={items,freight:toCents(form.freight.value)};
    form.querySelector('#ctot').textContent=money(compraTotal(t));const cr=custoReal(t);form.querySelector('#creal').textContent=cr?'Custo real por item (com o frete): '+money(cr):''};
   const liga=()=>{box.querySelectorAll('[data-pl]').forEach(l=>{const sel=l.querySelector('[name=c_p]'),nm=l.querySelector('[name=c_n]'),sz=l.querySelector('[name=c_s]');
    sel.onchange=()=>{const pr=prod(sel.value);nm.hidden=!!pr;if(pr&&!sz.value)sz.value='M';if(!pr)sz.value='';const c=l.querySelector('[name=c_c]');if(pr&&!c.value&&pr.cost)c.value=fromCents(pr.cost);conta()};
    l.querySelector('[data-rm-pl]').onclick=()=>{l.remove();conta()}})};
   form.querySelector('#addpl').onclick=()=>{box.insertAdjacentHTML('beforeend',linha(novaLinha()));liga();conta()};
   form.addEventListener('input',conta);liga();conta()})}

/* ---------- Preços e margem ---------- */
function margem(preco,custo,taxa,extra){const liq=preco*(1-taxa/100)-extra,sobra=liq-custo;return {sobra,mg:preco?sobra/preco*100:0}}
function vPrecos(){const c=cfgDrop(),comCusto=S.products.filter(p=>p.cost>0),custoMed=comCusto.length?Math.round(comCusto.reduce((a,p)=>a+p.cost,0)/comCusto.length):0;
 const ms=modelos();
 return `<h1 class="page">Preços e margem</h1><p class="lead">Teste preços antes de decidir. A margem aqui é bruta: não conta impostos nem despesas do mês.</p>
 <div class="grid4"><button class="kpi go" data-mod="drop-cfg"><small>Preço normal</small><strong>${money(c.normal)}</strong><span>tocar para mudar ›</span></button><button class="kpi go" data-mod="drop-cfg"><small>Pré-venda</small><strong>${money(c.presale)}</strong><span>tocar para mudar ›</span></button><div class="kpi"><small>Custo médio</small><strong>${money(custoMed)}</strong><span>${pl(comCusto.length,'peça com custo','peças com custo')}</span></div><div class="kpi"><small>Diferença</small><strong>${money(c.normal-c.presale)}</strong><span>normal − pré-venda</span></div></div>
 <div class="sec"><h3>Simulador</h3><form class="card sim" id="fsim" onsubmit="return false">
  <label class="field">Começar pela peça<select name="peca">${optsPecas('','Custo médio')}</select></label>
  <div class="grid2"><label class="field">Custo da peça (R$)<input name="custo" inputmode="decimal" value="${fromCents(custoMed)}"></label><label class="field">Preço de venda (R$)<input name="preco" inputmode="decimal" value="${fromCents(c.normal)}"></label></div>
  <div class="grid2"><label class="field">Taxa (%)<input name="taxa" inputmode="decimal" value="0"></label><label class="field">Frete por peça (R$)<input name="extra" inputmode="decimal" value=""></label></div>
  <label class="field">Margem que você quer (%)<input name="alvo" inputmode="decimal" value="40"></label><p class="note">Taxa: o que a maquininha ou o link de pagamento cobra. Frete por peça: frete e embalagem divididos por peça.</p>
  <div class="grid4" id="simRes"></div></form></div>
 <div class="sec"><h3>Margem por modelo</h3>${lista(ms,md=>{const p0=md.itens[0],cu=p0.cost||0;if(!cu)return `<button class="item" data-edit-prod="${p0.id}"><span class="grow"><b>${esc(md.nome)}</b><small>Sem custo cadastrado. Toque para colocar o custo.</small></span><span class="end"><span class="tag warn">sem custo</span></span></button>`;
  const a=margem(c.normal,cu,0,0),b=margem(c.presale,cu,0,0);return `<div class="item"><span class="grow"><b>${esc(md.nome)}</b><small>Custo ${money(cu)} · normal sobra ${money(a.sobra)} (${pctTxt(a.mg)})</small><small>Pré-venda sobra ${money(b.sobra)} (${pctTxt(b.mg)})</small></span><span class="end"><span class="tag ${b.mg<20?'warn':'ok'}">${pctTxt(b.mg)}</span></span></div>`},'Cadastre peças no Estoque.')}</div>`}
function simular(f){const custo=toCents(f.custo.value),preco=toCents(f.preco.value),taxa=Math.min(99,Math.max(0,numBR(f.taxa.value))),extra=toCents(f.extra.value),alvo=Math.min(95,Math.max(0,numBR(f.alvo.value)));
 const r=margem(preco,custo,taxa,extra),markup=custo?preco/custo:0,precoAlvo=Math.ceil((custo+extra)/Math.max(.01,1-taxa/100-alvo/100));
 f.querySelector('#simRes').innerHTML=`<div class="kpi"><small>Sobra por peça</small><strong class="${r.sobra<0?'badc':'okc'}">${money(Math.round(r.sobra))}</strong><span>depois de taxa e frete</span></div><div class="kpi"><small>Margem</small><strong>${pctTxt(r.mg)}</strong><span>do preço de venda</span></div><div class="kpi"><small>Markup</small><strong>${markup?markup.toLocaleString('pt-BR',{maximumFractionDigits:2})+'×':'—'}</strong><span>preço ÷ custo</span></div><div class="kpi"><small>Preço para ${pctTxt(alvo)}</small><strong>${alvo+taxa<100?money(precoAlvo):'—'}</strong><span>margem que você quer</span></div>`}

/* ---------- Drop e pré-vendas ---------- */
const resTot=r=>r.qty*r.price;
const resNome=r=>prod(r.productId)?nomeCurto(prod(r.productId)):(r.name||'Peça');
const planoDe=pid=>S.dropPlan.find(x=>x.id==='plan-'+pid);
function vDrop(){const c=cfgDrop(),ab=S.reservations.filter(r=>r.status!=='Cancelada'),fl=filtro.reservas;
 const pecas=ab.reduce((a,r)=>a+r.qty,0),valor=ab.reduce((a,r)=>a+resTot(r),0),rec=ab.reduce((a,r)=>a+(r.received||0),0);
 const faltaMeta=Math.max(0,c.meta-rec),nMeta=c.presale?Math.ceil(faltaMeta/c.presale):0,pMeta=c.meta?Math.min(100,Math.round(rec/c.meta*100)):0;
 const reservado=(pid,z)=>ab.filter(r=>r.productId===pid&&r.size===z).reduce((a,r)=>a+r.qty,0);
 const ps=ordemPecas(),totZ=Object.fromEntries(SIZES.map(z=>[z,ps.reduce((a,p)=>a+(+planoDe(p.id)?.[z]||0),0)])),totPlan=SIZES.reduce((a,z)=>a+totZ[z],0);
 const list=S.reservations.filter(r=>fl==='todas'||(fl==='abertas'?r.status==='Reservada':r.status===('Entregue'))).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
 return `<h1 class="page">Drop e pré-vendas</h1><p class="lead">${esc(c.nome)}: pré-venda a ${money(c.presale)} e depois ${money(c.normal)}. Reserva não é estoque: as peças só saem do estoque quando você entrega.</p>
 <div class="row" style="margin-bottom:12px"><button class="btn main" data-mod="reserva-nova">${svg('plus',18)} Pré-venda</button><button class="btn" data-mod="drop-cfg">${svg('etiqueta',18)} Ajustar drop</button></div>
 <div class="grid4"><div class="kpi"><small>Pré-vendas</small><strong>${pecas}</strong><span>${pl(ab.length,'reserva','reservas')}</span></div><div class="kpi"><small>Valor reservado</small><strong>${money(valor)}</strong><span>se todos pagarem</span></div><div class="kpi"><small>Caixa recebido</small><strong class="okc">${money(rec)}</strong><span>já entrou</span></div><div class="kpi"><small>A receber</small><strong>${money(valor-rec)}</strong><span>dos clientes</span></div></div>
 ${c.meta?`<div class="card meta"><div class="meta-h"><b>${esc(c.metaNome||'Meta de caixa')}: ${money(c.meta)}</b><small>${faltaMeta?'faltam '+money(faltaMeta)+' · cerca de '+pl(nMeta,'pré-venda paga','pré-vendas pagas'):'meta de caixa batida!'}</small></div><div class="meta-l"><span>Caixa</span><div class="inv-bar"><i style="width:${pMeta}%"></i></div><span>${pMeta}%</span></div></div>`:''}
 <div class="sec"><h3>Pré-vendas</h3><div class="seg">${[['abertas','Reservadas'],['entregues','Entregues'],['todas','Todas']].map(([v,l])=>`<button data-seg="reservas:${v}" class="${fl===v?'on':''}">${l}</button>`).join('')}</div>
 ${lista(list,r=>{const f=resTot(r)-(r.received||0);return `<button class="item" data-ed="reservations:${r.id}"><span class="grow"><b>${esc(r.client||'Cliente')}</b><small>${esc(resNome(r))} ${esc(r.size||'')} ×${esc(r.qty)} · ${r.date?dataBR(r.date):'sem data'}</small></span><span class="end"><b>${money(resTot(r))}</b><span class="tag ${r.status==='Cancelada'?'bad':r.status==='Entregue'?'ok':f>0?'warn':'ok'}">${r.status==='Reservada'?(f>0?'falta '+money(f):'pago'):esc(r.status)}</span></span></button>`},'Nenhuma pré-venda aqui.')}</div>
 <div class="sec"><h3>Grade de tamanhos planejada</h3><p class="note" style="margin-bottom:10px">Quantas de cada tamanho você quer produzir. Toque na peça para mudar. Total: <b>${pl(totPlan,'peça','peças')}</b> · ${SIZES.map(z=>z+' '+totZ[z]).join(' · ')}</p>
 ${lista(ps,p=>{const pl0=planoDe(p.id)||{},n=SIZES.reduce((a,z)=>a+(+pl0[z]||0),0),rs=SIZES.reduce((a,z)=>a+reservado(p.id,z),0);return `<button class="item" data-plano="${p.id}"><img src="${esc(p.image||LOGO)}" alt="" loading="lazy" onerror="this.src='${LOGO}'"><span class="grow"><b>${esc(nomeCurto(p))}</b><span class="sizes">${SIZES.map(z=>`<span>${z} ${+pl0[z]||0}${reservado(p.id,z)?' / '+reservado(p.id,z)+' res.':''}</span>`).join('')}</span></span><span class="end"><b>${n}</b><span class="tag ${rs?'ok':''}">${rs} res.</span></span></button>`},'Cadastre peças no Estoque.')}</div>
 <div class="sec"><h3>Simulação de caixa</h3>${lista([10,20,30,40,50],n=>{const v=n*c.presale,d=v-c.meta;return `<div class="item"><span class="grow"><b>${n} pré-vendas pagas</b><small>${c.meta?(d>=0?'passa a meta em ':'faltam ')+money(Math.abs(d)):'sem meta de caixa definida'}</small></span><span class="end"><b>${money(v)}</b></span></div>`},'')}<p class="note" style="margin-top:8px">Não desconta taxas, frete nem devoluções.</p></div>`}
function formDrop(){const c=cfgDrop();openDlg('Ajustar drop',`<label class="field">Nome do drop<input name="nome" value="${esc(c.nome)}" maxlength="60" required></label>
  <div class="grid2"><label class="field">Pré-venda (R$)<input name="presale" inputmode="decimal" value="${fromCents(c.presale)}" required></label><label class="field">Preço normal (R$)<input name="normal" inputmode="decimal" value="${fromCents(c.normal)}" required></label></div>
  <div class="grid2"><label class="field">Meta de caixa (R$)<input name="meta" inputmode="decimal" value="${fromCents(c.meta)}"></label><label class="field">Para quê<input name="metaNome" value="${esc(c.metaNome||'')}" maxlength="60" placeholder="Ex.: entrada do fornecedor"></label></div>
  <p class="note">Isso não muda o preço das peças no Estoque. Serve para as pré-vendas e para o simulador.</p>`,
  async f=>{const presale=toCents(f.presale.value),normal=toCents(f.normal.value);if(presale<=0||normal<=0)return 'Informe os dois preços.';upsert('settings',{...c,nome:f.nome.value.trim()||DROP_PADRAO.nome,presale,normal,meta:toCents(f.meta.value),metaNome:f.metaNome.value.trim()});toast('Drop atualizado.')})}
function formPlano(pid){const p=prod(pid);if(!p)return;const g=planoDe(pid)||{id:'plan-'+pid,productId:pid};
 openDlg('Grade: '+nomeCurto(p),`<div class="field">Quantas produzir em cada tamanho<div class="sizegrid">${SIZES.map(z=>`<label>${z}<input name="z_${z}" type="number" min="0" max="9999" inputmode="numeric" value="${+g[z]||0}"></label>`).join('')}</div></div><p class="note">É só planejamento: não mexe no estoque.</p>`,
  async f=>{upsert('dropPlan',{...g,...Object.fromEntries(SIZES.map(z=>[z,Math.max(0,parseInt(f['z_'+z].value)||0)]))});toast('Grade salva.')})}
function formReserva(r){if(!S.products.length)return toast('Cadastre uma peça primeiro.');const n=!r,c=cfgDrop();r=r||{id:uid(),client:'',productId:ordemPecas()[0].id,size:'M',qty:1,price:c.presale,received:0,method:'Pix',date:today(),status:'Reservada'};
 const entregue=r.status==='Entregue'&&r.saleId;
 openDlg(n?'Nova pré-venda':'Editar pré-venda',`<div class="grid2"><label class="field">Cliente<input name="client" value="${esc(r.client)}" maxlength="80" required placeholder="Nome ou @"></label><label class="field">Data<input name="date" type="date" value="${r.date||''}"></label></div>
  <label class="field">Peça<select name="productId" ${entregue?'disabled':''}>${r.productId&&prod(r.productId)?'':`<option value="">${esc(r.name||'Escolha a peça')}</option>`}${optsPecas(r.productId)}</select></label>
  <div class="grid2"><label class="field">Tamanho<select name="size" ${entregue?'disabled':''}>${SIZES.map(z=>`<option ${z===r.size?'selected':''}>${z}</option>`).join('')}</select></label><label class="field">Quantidade<input name="qty" type="number" min="1" max="99" inputmode="numeric" value="${r.qty}" ${entregue?'disabled':''}></label></div>
  <div class="grid2"><label class="field">Preço por peça (R$)<input name="price" inputmode="decimal" value="${fromCents(r.price)}"></label><label class="field">Já recebido (R$)<input name="received" inputmode="decimal" value="${fromCents(r.received)}"></label></div>
  <div class="grid2"><label class="field">Pagamento<select name="method">${PAGTOS.map(x=>`<option ${x===r.method?'selected':''}>${x}</option>`).join('')}</select></label><label class="field">Situação<select name="status" ${entregue?'disabled':''}>${['Reservada','Entregue','Cancelada'].map(x=>`<option ${x===r.status?'selected':''}>${x}</option>`).join('')}</select></label></div>
  ${entregue?'<p class="note">Já entregue: virou venda e saiu do estoque. Para mudar peças, edite a venda em Vendas.</p>':'<label class="check"><input type="checkbox" name="entregar"> Entregar agora: vira venda e baixa o estoque</label>'}`,
  async f=>{const client=f.client.value.trim();if(!client)return 'Informe o cliente.';const price=toCents(f.price.value),received=toCents(f.received.value);
   const nr={...r,client,date:f.date.value,price,received,method:f.method.value};
   if(!entregue){nr.productId=f.productId.value;nr.size=f.size.value;nr.qty=Math.max(1,parseInt(f.qty.value)||1);nr.status=f.status.value}
   if(!nr.productId&&!nr.name)return 'Escolha a peça.';if(price<=0)return 'Informe o preço.';if(received>resTot(nr))return 'O valor recebido passa do total ('+money(resTot(nr))+').';
   if(!entregue&&(f.entregar?.checked||(nr.status==='Entregue'&&r.status!=='Entregue'))){const p=prod(nr.productId);if(!p)return 'Escolha uma peça do estoque para entregar.';const tem=p.stock[nr.size]||0;
    if(tem<nr.qty)return 'Sem estoque para entregar: '+nomeCurto(p)+' '+nr.size+(tem?' (só tem '+pl(tem,'peça','peças')+').':' (acabou).')+' Dê entrada no estoque primeiro.';
    upsert('products',{...p,stock:{...p.stock,[nr.size]:tem-nr.qty}});const sid=uid();
    upsert('sales',{id:sid,date:today(),client,channel:'Pré-venda',payment:nr.method,status:received>=resTot(nr)?'Pago':'Pendente',discount:0,items:[{productId:p.id,size:nr.size,qty:nr.qty,price}],notes:'Pré-venda entregue'+(received&&received<resTot(nr)?' · já recebido '+money(received):'')});
    nr.status='Entregue';nr.saleId=sid}
   upsert('reservations',nr);toast(nr.saleId&&!r.saleId?'Entregue: virou venda e o estoque baixou.':n?'Pré-venda registrada.':'Pré-venda atualizada.')},
  n?null:()=>{if(!confirm('Excluir esta pré-venda?'+(entregue?' A venda criada continua em Vendas.':'')))return false;remove('reservations',r.id);toast('Pré-venda excluída.');return true})}

/* ---------- Patrimônio ---------- */
function patrAgora(){const estoque=S.products.reduce((a,p)=>a+totalStock(p)*(p.cost||0),0),estoqueVenda=S.products.reduce((a,p)=>a+totalStock(p)*p.price,0);
 const receber=S.sales.filter(s=>s.status==='Pendente').reduce((a,s)=>a+saleTotal(s),0)+S.reservations.filter(r=>r.status==='Reservada').reduce((a,r)=>a+Math.max(0,resTot(r)-(r.received||0)),0)+S.entries.filter(e=>e.type==='Entrada'&&!e.paid).reduce((a,e)=>a+e.value,0);
 const pagar=S.entries.filter(e=>e.type==='Saída'&&!e.paid).reduce((a,e)=>a+e.value,0)+S.purchases.filter(p=>!p.lancar).reduce((a,p)=>a+compraFalta(p),0);
 return {estoque,estoqueVenda,receber,pagar}}
const patrLiq=w=>(w.cash||0)+(w.stock||0)+(w.receivables||0)+(w.equipment||0)+(w.other||0)-(w.liabilities||0);
function vPatr(){const a=patrAgora(),hs=S.wealth.slice().sort((x,y)=>(x.date||'').localeCompare(y.date||'')),ult=hs[hs.length-1],ult6=hs.slice(-6),max=Math.max(1,...ult6.map(w=>Math.abs(patrLiq(w))));
 return `<h1 class="page">Patrimônio</h1><p class="lead">O que a marca tem menos o que ela deve. Não é o preço da marca nem o lucro. Registre uma vez por mês para ver a evolução.</p>
 <div class="row" style="margin-bottom:12px"><button class="btn main" data-mod="patr-novo">${svg('plus',18)} Registrar o mês</button></div>
 <div class="grid4"><div class="kpi"><small>Último registro</small><strong class="${ult&&patrLiq(ult)<0?'badc':''}">${ult?money(patrLiq(ult)):'—'}</strong><span>${ult?dataBR(ult.date):'ainda não registrado'}</span></div><div class="kpi"><small>Estoque a custo</small><strong>${money(a.estoque)}</strong><span>${money(a.estoqueVenda)} em preço de venda</span></div><div class="kpi"><small>A receber</small><strong>${money(a.receber)}</strong><span>vendas, pré-vendas e entradas</span></div><div class="kpi"><small>A pagar</small><strong class="${a.pagar?'badc':''}">${money(a.pagar)}</strong><span>contas e compras</span></div></div>
 <div class="sec"><h3>Evolução</h3>${ult6.length?`<div class="card"><div class="chart patr">${ult6.map((w,i)=>{const v=patrLiq(w);return `<div class="${i===ult6.length-1?'cur':''}"><small class="${v<0?'badc':''}">${money(v).replace(',00','')}</small><i style="height:${Math.max(2,Math.abs(v)/max*90)}%"></i><small>${w.date?dataBR(w.date).slice(0,5):''}</small></div>`}).join('')}</div></div>`:vazio('Registre o primeiro mês para ver o gráfico.')}</div>
 <div class="sec"><h3>Registros</h3>${lista(hs.slice().reverse(),w=>`<button class="item" data-ed="wealth:${w.id}"><span class="grow"><b>${dataBR(w.date)||'Sem data'}</b><small>Tem ${money(patrLiq(w)+(w.liabilities||0))} · deve ${money(w.liabilities||0)}${w.note?' · '+esc(w.note):''}</small></span><span class="end"><b class="${patrLiq(w)<0?'badc':''}">${money(patrLiq(w))}</b></span></button>`,'Nenhum registro ainda.')}</div>`}
function formPatr(w){const n=!w,a=patrAgora();w=w||{id:uid(),date:today(),cash:0,stock:a.estoque,receivables:a.receber,equipment:0,other:0,liabilities:a.pagar,note:''};
 const campo=(k,l)=>`<label class="field">${l}<input name="${k}" inputmode="decimal" value="${fromCents(w[k])}"></label>`;
 openDlg(n?'Registrar o mês':'Editar registro',`<div class="grid2"><label class="field">Data<input name="date" type="date" value="${w.date||''}" required></label>${campo('cash','Caixa e banco (R$)')}</div>
  <div class="grid2">${campo('stock','Estoque a custo (R$)')}${campo('receivables','A receber (R$)')}</div>
  <div class="grid2">${campo('equipment','Equipamentos (R$)')}${campo('other','Outros bens (R$)')}</div>
  <div class="grid2">${campo('liabilities','Dívidas (R$)')}<label class="field">Observação<input name="note" value="${esc(w.note||'')}" maxlength="120" placeholder="Ex.: inventário conferido"></label></div>
  ${n?'<p class="note">Estoque, a receber e dívidas (contas e compras a pagar) já vêm preenchidos com os números do app. Confira e ajuste.</p>':''}`,
  async f=>{if(!f.date.value)return 'Informe a data.';upsert('wealth',{...w,date:f.date.value,...Object.fromEntries(['cash','stock','receivables','equipment','other','liabilities'].map(k=>[k,toCents(f[k].value)])),note:f.note.value.trim()});toast('Registro salvo.')},
  n?null:()=>{if(!confirm('Excluir este registro?'))return false;remove('wealth',w.id);toast('Registro excluído.');return true})}

/* ---------- Relatórios ---------- */
function barras(arr,fmt){const max=Math.max(1,...arr.map(x=>x.n));return arr.length?`<div class="card rel">${arr.map(x=>`<div class="rel-l"><span>${esc(x.l)}</span><b>${fmt(x)}</b><div class="bar"><i style="width:${Math.max(2,Math.round(x.n/max*100))}%"></i></div></div>`).join('')}</div>`:vazio('Sem vendas pagas neste período.')}
function agrupa(linhas,chave){const m=new Map();linhas.forEach(x=>{const k=chave(x);const e=m.get(k)||{l:k,n:0,v:0};e.n+=x.qty;e.v+=x.qty*x.price;m.set(k,e)});return [...m.values()].sort((a,b)=>b.n-a.n||b.v-a.v)}
function relVendas(){const k=filtro.rel;return S.sales.filter(v=>v.status==='Pago'&&(!k||mesKey(v.date||'')===k))}
function vRel(){const k=filtro.rel,vs=relVendas(),linhas=vs.flatMap(v=>v.items.map(i=>({...i,v})));
 const total=vs.reduce((a,v)=>a+saleTotal(v),0),pecas=linhas.reduce((a,i)=>a+i.qty,0),custo=linhas.reduce((a,i)=>a+i.qty*(prod(i.productId)?.cost||0),0);
 const opts=[...new Set(S.sales.map(s=>mesKey(s.date||'')).filter(Boolean))].sort().reverse();
 const porVenda=(campo)=>{const m=new Map();vs.forEach(v=>{const key=v[campo]||'Não informado',e=m.get(key)||{l:key,n:0,v:0};e.n++;e.v+=saleTotal(v);m.set(key,e)});return [...m.values()].sort((a,b)=>b.v-a.v)};
 const st=S.siteStats.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||''));
 return `<h1 class="page">Relatórios</h1><p class="lead">O que vendeu, em que tamanho e por onde. Conta só as vendas pagas.</p>
 <div class="row" style="margin-bottom:12px"><select data-filtro="rel" aria-label="Período" style="width:auto;flex:1;min-width:0"><option value="">Todo o período</option>${opts.map(o=>`<option value="${o}" ${o===k?'selected':''}>${new Date(o+'-15T12:00:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</option>`).join('')}</select><button class="btn" data-mod="csv">${svg('subir',18)} Baixar planilha</button></div>
 <div class="grid4"><div class="kpi"><small>Vendido</small><strong>${money(total)}</strong><span>${pl(vs.length,'venda','vendas')}</span></div><div class="kpi"><small>Peças</small><strong>${pecas}</strong><span>vendidas</span></div><div class="kpi"><small>Ticket médio</small><strong>${money(vs.length?Math.round(total/vs.length):0)}</strong><span>por venda</span></div><div class="kpi"><small>Lucro</small><strong class="${total-custo<0?'badc':'okc'}">${money(total-custo)}</strong><span>vendas − custo das peças</span></div></div>
 <div class="sec"><h3>Por modelo</h3>${barras(agrupa(linhas,i=>prod(i.productId)?modeloDe(prod(i.productId)):'Peça excluída'),x=>pl(x.n,'peça','peças')+' · '+money(x.v))}</div>
 <div class="sec"><h3>Por tamanho</h3>${barras(SIZES.map(z=>({l:z,n:linhas.filter(i=>i.size===z).reduce((a,i)=>a+i.qty,0)})).filter(x=>x.n),x=>pl(x.n,'peça','peças'))}</div>
 <div class="sec"><h3>Por canal</h3>${barras(porVenda('channel').map(x=>({...x,n:x.v,q:x.n})),x=>pl(x.q,'venda','vendas')+' · '+money(x.v))}</div>
 <div class="sec"><h3>Por pagamento</h3>${barras(porVenda('payment').map(x=>({...x,n:x.v,q:x.n})),x=>pl(x.q,'venda','vendas')+' · '+money(x.v))}</div>
 <div class="sec"><h3>Visitas do site</h3><p class="note" style="margin-bottom:10px">Números copiados do Google Analytics por você. Não é contagem ao vivo.</p>
 <div class="row" style="margin-bottom:10px"><button class="btn" data-mod="site-novo">${svg('plus',18)} Registrar números</button><a class="btn" href="https://analytics.google.com/" target="_blank" rel="noopener noreferrer">${svg('link',18)} Abrir Analytics</a></div>
 ${lista(st,s=>`<button class="item" data-ed="siteStats:${s.id}"><span class="grow"><b>${dataBR(s.date)||'Sem data'}</b><small>${pl(Number(s.views)||0,'página vista','páginas vistas')} · ${pl(Number(s.clicks)||0,'clique de compra','cliques de compra')}</small></span><span class="end"><b>${Number(s.visitors)||0}</b><span class="tag">visitantes</span></span></button>`,'Nenhum número registrado.')}</div>`}
function formSite(s){const n=!s;s=s||{id:uid(),date:today(),visitors:0,views:0,clicks:0};
 openDlg(n?'Visitas do site':'Editar visitas',`<label class="field">Data ou fim do período<input name="date" type="date" value="${s.date||''}" required></label><div class="grid2"><label class="field">Visitantes<input name="visitors" type="number" min="0" inputmode="numeric" value="${s.visitors||0}"></label><label class="field">Páginas vistas<input name="views" type="number" min="0" inputmode="numeric" value="${s.views||0}"></label></div><label class="field">Cliques de compra<input name="clicks" type="number" min="0" inputmode="numeric" value="${s.clicks||0}"></label>`,
  async f=>{if(!f.date.value)return 'Informe a data.';upsert('siteStats',{...s,date:f.date.value,visitors:Math.max(0,parseInt(f.visitors.value)||0),views:Math.max(0,parseInt(f.views.value)||0),clicks:Math.max(0,parseInt(f.clicks.value)||0)});toast('Números salvos.')},
  n?null:()=>{if(!confirm('Excluir este registro?'))return false;remove('siteStats',s.id);toast('Registro excluído.');return true})}
function baixarCSV(){const vs=relVendas(),q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
 const rows=[['Data','Cliente','Peça','Tamanho','Qtd','Preço','Canal','Pagamento','Total da venda'],...vs.flatMap(v=>v.items.map(i=>[dataBR(v.date),v.client,prod(i.productId)?.name||'Peça excluída',i.size,i.qty,fromCents(i.price),v.channel,v.payment,fromCents(saleTotal(v))]))];
 const bl=new Blob(['﻿'+rows.map(r=>r.map(q).join(';')).join('\r\n')],{type:'text/csv'});const l=document.createElement('a');l.href=URL.createObjectURL(bl);l.download='blessaint-vendas-'+(filtro.rel||'tudo')+'.csv';l.click();setTimeout(()=>URL.revokeObjectURL(l.href),1000);toast('Planilha baixada.')}

/* ---------- Calculadora ---------- */
let calc={v:'0',l:null,op:null,fresh:true};
const CALC_K=['C','⌫','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','±','0',',','='];
const CALC_NOME={'C':'Limpar','⌫':'Apagar','%':'Por cento','÷':'Dividir','×':'Multiplicar','−':'Menos','+':'Mais','±':'Trocar sinal',',':'Vírgula','=':'Igual'};
const calcTxt=()=>{const [i,d]=calc.v.split('.');const n=Number(i);return (Number.isFinite(n)&&Math.abs(n)<1e15?n.toLocaleString('pt-BR'):i).replace(/^0$/,i==='-0'?'-0':'0')+(d!==undefined?','+d:'')};
function calcOp(a,op,b){if(op==='+')return a+b;if(op==='−')return a-b;if(op==='×')return a*b;if(op==='÷'){if(b===0)throw Error('Não dá para dividir por zero.');return a/b}return b}
function calcTecla(k){const c=calc;
 if(k==='C'){calc={v:'0',l:null,op:null,fresh:true};return}
 if(/^\d$/.test(k)){c.v=c.fresh||c.v==='0'?k:(c.v.replace(/[-.]/g,'').length<15?c.v+k:c.v);c.fresh=false;return}
 if(k===','){if(c.fresh){c.v='0.';c.fresh=false}else if(!c.v.includes('.'))c.v+='.';return}
 if(k==='⌫'){c.v=c.fresh?'0':(c.v.slice(0,-1)||'0');if(c.v==='-')c.v='0';return}
 if(k==='±'){c.v=c.v.startsWith('-')?c.v.slice(1):(c.v==='0'?'0':'-'+c.v);return}
 if(k==='%'){c.v=String(Number(c.v)/100);c.fresh=true;return}
 const num=Number(c.v);if(c.op!==null&&(!c.fresh||k==='=')){const r=calcOp(c.l,c.op,num);if(!Number.isFinite(r))throw Error('Resultado grande demais.');c.v=String(Number(r.toPrecision(12)));c.l=Number(c.v)}else c.l=num;
 c.op=k==='='?null:k;c.fresh=true}
function vCalc(){return `<h1 class="page">Calculadora</h1><p class="lead">Contas rápidas sem sair do app. No computador, dá para usar o teclado.</p>
 <div class="card calc"><div class="calc-op" id="calcOp">${calc.op?esc(String(calc.l).replace('.',',')+' '+calc.op):''}</div><output id="calcV" aria-live="polite">${esc(calcTxt())}</output>
 <div class="calc-k">${CALC_K.map(k=>`<button type="button" class="btn ${k==='='?'main':''} ${'÷×−+'.includes(k)?'op':''}" data-calc="${k}" aria-label="${CALC_NOME[k]||k}">${k==='⌫'?svg('apagar',22):k}</button>`).join('')}</div><p class="note" id="calcErr" role="status"></p></div>`}
function calcAperta(k){const e=$('#calcErr');try{calcTecla(k);if(e)e.textContent=''}catch(x){calcTecla('C');if(e)e.textContent=x.message}const v=$('#calcV');if(v)v.textContent=calcTxt();const o=$('#calcOp');if(o)o.textContent=calc.op?String(calc.l).replace('.',',')+' '+calc.op:''}
document.addEventListener('keydown',e=>{if(tab!=='calculadora'||dlg.open||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,select,textarea'))return;const k=({'Enter':'=','Escape':'C','Backspace':'⌫','/':'÷','*':'×','-':'−','.':',',',':','})[e.key]||e.key;if(!CALC_K.includes(k)||k==='±')return;e.preventDefault();calcAperta(k)});

/* ---------- Minhas tarefas ---------- */
const itemTarefa=t=>`<div class="item tar ${t.done?'feita':''}"><button type="button" class="tar-ok" data-tar-ok="${t.id}" aria-label="${t.done?'Desmarcar':'Marcar como feita'}" aria-pressed="${!!t.done}">${t.done?svg('ok',20):''}</button><span class="grow"><b>${esc(t.text)}</b>${t.date?`<small>${dataBR(t.date)}</small>`:''}</span><button type="button" class="tar-del" data-tar-del="${t.id}" aria-label="Excluir tarefa">${svg('trash',18)}</button></div>`;
function vTarefas(){const ts=S.tasks,fl=filtro.tar,list=ts.filter(t=>fl==='todas'||(fl==='feitas'?t.done:!t.done)).sort((a,b)=>(a.done?1:0)-(b.done?1:0)||(b.updatedAt||0)-(a.updatedAt||0));
 return `<h1 class="page">Minhas tarefas</h1><p class="lead">${ts.filter(t=>t.done).length} de ${pl(ts.length,'tarefa concluída','tarefas concluídas')}. Ficam salvas junto com os dados, em todos os aparelhos.</p>
 <form class="row tar-add" id="ftarefa"><input name="t" maxlength="180" placeholder="O que precisa ser feito?" aria-label="Nova tarefa" required><button class="btn main">${svg('plus',18)} Adicionar</button></form>
 <div class="seg">${[['pend','Pendentes'],['feitas','Feitas'],['todas','Todas']].map(([v,l])=>`<button data-seg="tar:${v}" class="${fl===v?'on':''}">${l}</button>`).join('')}</div>
 ${lista(list,itemTarefa,fl==='feitas'?'Nenhuma tarefa feita ainda.':'Nenhuma tarefa pendente.')}`}

/* ---------- Central do projeto ---------- */
function vCentral(){const ps=S.project,dec=ps.filter(x=>x.kind==='Decisão').sort((a,b)=>(b.date||'').localeCompare(a.date||'')),pen=ps.filter(x=>x.kind!=='Decisão').sort((a,b)=>(a.done?1:0)-(b.done?1:0)||(b.date||'').localeCompare(a.date||''));
 return `<h1 class="page">Central do projeto</h1><p class="lead">O que já foi decidido e o que ainda falta resolver na BLESSAINT, num lugar só.</p>
 <div class="row" style="margin-bottom:12px"><button class="btn main" data-mod="dec-nova">${svg('plus',18)} Decisão</button><button class="btn" data-mod="pen-nova">${svg('plus',18)} Pendência</button></div>
 <div class="grid4"><div class="kpi"><small>Decisões</small><strong>${dec.length}</strong><span>registradas</span></div><div class="kpi"><small>Pendências</small><strong>${pen.filter(x=>!x.done).length}</strong><span>em aberto</span></div></div>
 <div class="sec"><h3>Pendências</h3>${lista(pen,x=>`<div class="item tar ${x.done?'feita':''}"><button type="button" class="tar-ok" data-proj-ok="${x.id}" aria-label="${x.done?'Reabrir':'Marcar como resolvida'}" aria-pressed="${!!x.done}">${x.done?svg('ok',20):''}</button><button type="button" class="grow tar-txt" data-ed="project:${x.id}"><b>${esc(x.text)}</b>${x.date?`<small>${dataBR(x.date)}</small>`:''}</button></div>`,'Nenhuma pendência.')}</div>
 <div class="sec"><h3>Decisões</h3>${lista(dec,x=>`<button class="item tar" data-ed="project:${x.id}"><span class="prox-ic">${svg('prancheta',18)}</span><span class="grow"><b>${esc(x.text)}</b><small>${x.date?dataBR(x.date):'Sem data'}</small></span></button>`,'Nenhuma decisão registrada.')}</div>`}
function formCentral(x,kind){const n=!x;x=x||{id:uid(),kind,text:'',date:today(),done:false};
 openDlg((n?'Nova ':'Editar ')+(x.kind==='Decisão'?'decisão':'pendência'),`<label class="field">${x.kind==='Decisão'?'O que foi decidido':'O que falta resolver'}<textarea name="text" maxlength="600" required>${esc(x.text)}</textarea></label><label class="field">Data<input name="date" type="date" value="${x.date||''}"></label>`,
  async f=>{const text=f.text.value.trim();if(!text)return 'Escreva o texto.';upsert('project',{...x,text,date:f.date.value});toast('Salvo.')},
  n?null:()=>{if(!confirm('Excluir?'))return false;remove('project',x.id);toast('Excluído.');return true})}

/* ---------- Busca geral ---------- */
function resultadosBusca(q){q=norm(q).trim();if(q.length<2)return [];const R=[],tem=(...xs)=>norm(xs.join(' ')).includes(q),add=(g,t,s,a)=>R.push({g,t,s,a});
 [...TABS,...MODS].forEach(([id,l,,d])=>{if(tem(l,d||''))add('Telas',l,d||'Aba',`data-go="${id}"`)});
 S.products.forEach(p=>{if(tem(p.name,p.sku,p.collection))add('Peças',p.name,totalStock(p)+' un. · '+money(p.price),`data-edit-prod="${p.id}"`)});
 S.sales.forEach(v=>{if(tem(v.client,v.channel,v.payment,v.notes,v.items.map(i=>prod(i.productId)?.name||'').join(' ')))add('Vendas',v.client||'Cliente não informado',dataBR(v.date)+' · '+money(saleTotal(v)),`data-edit-venda="${v.id}"`)});
 S.budgets.forEach(b=>{if(tem(b.title,b.party,b.details))add('Orçamentos',b.title,(b.party||'')+' · '+money(b.value),`data-edit-orc="${b.id}"`)});
 S.entries.forEach(e=>{if(tem(e.desc,e.category))add('Finanças',e.desc,(e.date?dataBR(e.date)+' · ':'')+money(e.value),`data-edit-ent="${e.id}"`)});
 S.suppliers.forEach(s=>{if(tem(s.name,s.contact,s.phone,s.notes))add('Fornecedores',s.name,s.contact||'Fornecedor',`data-ed="suppliers:${s.id}"`)});
 S.quotes.forEach(x=>{if(tem(x.product,fornNome(x.supplierId),x.notes))add('Preços',x.product,fornNome(x.supplierId)+' · '+money(x.unitPrice),`data-ed="quotes:${x.id}"`)});
 S.purchases.forEach(p=>{if(tem(fornNome(p.supplierId),p.notes,(p.items||[]).map(i=>i.name).join(' ')))add('Compras',fornNome(p.supplierId),(p.date?dataBR(p.date)+' · ':'')+money(compraTotal(p)),`data-ed="purchases:${p.id}"`)});
 S.reservations.forEach(r=>{if(tem(r.client,resNome(r)))add('Pré-vendas',r.client||'Cliente',resNome(r)+' '+(r.size||'')+' · '+r.status,`data-ed="reservations:${r.id}"`)});
 S.tasks.forEach(t=>{if(tem(t.text))add('Tarefas',t.text,t.done?'Feita':'Pendente',`data-go="tarefas"`)});
 S.project.forEach(x=>{if(tem(x.text))add('Central do projeto',x.text,x.kind,`data-ed="project:${x.id}"`)});
 return R}
function htmlBusca(){const q=filtro.busca,R=resultadosBusca(q);if(norm(q).trim().length<2)return vazio('Digite pelo menos 2 letras: nome de cliente, camisa, fornecedor, tarefa…');if(!R.length)return vazio('Nada encontrado para "'+esc(q)+'".');
 const gs=[...new Set(R.map(r=>r.g))];return gs.map(g=>{const rs=R.filter(r=>r.g===g);return `<div class="sec"><h3>${esc(g)} <span class="prox-n">${rs.length}</span></h3><div class="list">${rs.slice(0,20).map(r=>`<button class="item" ${r.a}><span class="grow"><b>${esc(r.t)}</b><small>${esc(r.s)}</small></span><span class="prox-go">›</span></button>`).join('')}</div></div>`}).join('')}
function vBusca(){return `<h1 class="page">Busca geral</h1><p class="lead">Procura em peças, vendas, orçamentos, finanças, fornecedores, compras, pré-vendas, tarefas e na central.</p>
 <input class="search" id="buscaIn" type="search" placeholder="Buscar em tudo…" value="${esc(filtro.busca)}" aria-label="Buscar em tudo" autocomplete="off"><div id="buscaRes">${htmlBusca()}</div>`}

/* ---------- Importar backup ---------- */
const NOMES_K={products:'Peças',sales:'Vendas',budgets:'Orçamentos',entries:'Lançamentos de finanças',goals:'Metas do mês',suppliers:'Fornecedores',quotes:'Preços de fornecedores',purchases:'Compras',reservations:'Pré-vendas',dropPlan:'Grade planejada',settings:'Ajustes do drop',wealth:'Registros de patrimônio',siteStats:'Visitas do site',tasks:'Tarefas',project:'Decisões e pendências'};
function acharPeca(nome){const n=norm(nome);let best=null;for(const p of S.products){const m=norm(modeloDe(p)),c=norm(corDe(p));if(m&&n.includes(m)&&(!c||n.includes(c))&&(!best||m.length>norm(modeloDe(best)).length))best=p}return best}
// converte os dados da versão antiga (Next.js, objeto D) para as listas desta versão. IDs com "v9-" para não duplicar se importar de novo;
// data de mudança bem antiga (1), para que o que você já editou aqui não seja trocado se importar o mesmo arquivo outra vez.
function converterAntigo(D){const t=1,c=v=>Math.round((Number(v)||0)*100),r=Object.fromEntries(KINDS.map(k=>[k,[]])),fid={};
 (D.suppliers||[]).forEach(s=>{const ja=S.suppliers.find(x=>norm(x.name)===norm(s.name));fid[s.id]=ja?ja.id:'v9-'+s.id;if(!ja)r.suppliers.push({id:'v9-'+s.id,name:s.name||'Fornecedor',contact:s.seller||'',phone:s.phone||'',notes:s.notes||'',updatedAt:t})});
 const sid=id=>id?(fid[id]||'v9-'+id):'';
 (D.quotes||[]).forEach(q=>{if(q.product&&Number(q.unitPrice)>0)r.quotes.push({id:'v9-'+q.id,product:q.product,supplierId:sid(q.supplierId),unitPrice:c(q.unitPrice),date:q.date||'',notes:q.notes||'',updatedAt:t})});
 (D.purchases||[]).forEach(p=>{const paid=(p.payments||[]).reduce((a,x)=>a+(Number(x.amount)||0),0);r.purchases.push({id:'v9-'+p.id,supplierId:sid(p.supplierId),date:p.date||'',status:p.status==='Recebido'?'Recebido':'Pedido',items:(p.items||[]).map(i=>({productId:'',name:i.name||'Item',size:'',qty:Number(i.qty)||0,unitCost:c(i.unitCost)})),freight:0,paid:c(paid),reportedTotal:p.reportedTotal!=null?c(p.reportedTotal):null,notes:[p.status&&p.status!=='Recebido'?'Situação na versão antiga: '+p.status:'',p.notes||''].filter(Boolean).join(' · '),stockApplied:true,lancar:false,updatedAt:t})});
 const invNome=id=>(D.inventory||[]).find(i=>i.id===id)?.name||id||'';
 (D.planning?.reservations||[]).forEach(x=>{const nome=invNome(x.model),p=acharPeca(nome);r.reservations.push({id:'v9-'+x.id,client:x.customer||'Cliente',productId:p?.id||'',name:nome,size:SIZES.includes(x.size)?x.size:'M',qty:Number(x.qty)||1,price:c(x.price),received:c(x.received),method:PAGTOS.includes(x.method)?x.method:(x.method==='PIX'?'Pix':'Outro'),date:x.date||'',status:'Reservada',updatedAt:t})});
 Object.entries(D.planning?.sizes||{}).forEach(([id,z])=>{const p=acharPeca(invNome(id));if(p)r.dropPlan.push({id:'plan-'+p.id,productId:p.id,...Object.fromEntries(SIZES.map(s=>[s,Number(z?.[s])||0])),updatedAt:t})});
 if(D.meta?.prices)r.settings.push({...cfgDrop(),normal:c(D.meta.prices.normal)||DROP_PADRAO.normal,presale:c(D.meta.prices.presale)||DROP_PADRAO.presale,updatedAt:t});
 (D.wealth||[]).forEach(w=>r.wealth.push({id:'v9-'+w.id,date:w.date||'',cash:c(w.cash),stock:c(w.stock),receivables:c(w.receivables),equipment:c(w.equipment),other:c(w.other),liabilities:c(w.liabilities),note:w.note||'Versão antiga',updatedAt:t}));
 (D.siteAnalytics||[]).forEach(s=>r.siteStats.push({id:'v9-'+s.id,date:s.date||'',visitors:Number(s.visitors)||0,views:Number(s.views)||0,clicks:Number(s.clicks)||0,updatedAt:t}));
 (D.meta?.studioTasks||[]).forEach(x=>r.tasks.push({id:'v9-'+x.id,text:String(x.text||'').slice(0,180),done:!!x.done,updatedAt:t}));
 if(D.meta?.story)r.project.push({id:'v9-story',kind:'Decisão',text:'Situação registrada na versão antiga: '+D.meta.story,date:'',updatedAt:t});
 (D.expenses||[]).forEach(e=>r.entries.push({id:'v9-'+e.id,date:e.date||'',desc:e.description||e.category||'Despesa',type:'Saída',category:['Estoque','Estampa / produção','Frete','Anúncios','Embalagem','Taxas'].includes(e.category)?e.category:'Outros',value:c(e.value),paid:true,updatedAt:t}));
 const fora=[(D.sales||[]).length?pl(D.sales.length,'venda antiga','vendas antigas'):'',(D.inventory||[]).length?'o estoque antigo (o estoque daqui é o que vale)':''].filter(Boolean);
 r._aviso=fora.length?'Ficam de fora: '+fora.join(' e ')+'. As vendas antigas não têm tamanho e poderiam duplicar as que você já lançou aqui.':'';
 return r}
function avisoCifrado(){openDlg('Backup trancado',`<p class="note">Este arquivo é o backup da versão antiga e está trancado com a senha que você usava lá. Por segurança, esta versão ainda não abre arquivos trancados.</p><p class="note">Nada foi mudado. Guarde o arquivo no Drive e peça ao Studio para fazer essa importação.</p>`,async()=>{},null,null,'Entendi')}
async function importarArquivo(file){if(!file)return;if(file.size>15*1024*1024)return toast('Arquivo grande demais (máximo 15 MB).');let o;try{o=JSON.parse(await file.text())}catch{return toast('Esse arquivo não é um backup válido (.json).')}
 if(o&&((o.payload&&o.payload.cipher)||(o.cipher&&o.iv)))return avisoCifrado();
 let novo=null,origem='';
 if(o&&o.app==='BLESSAINT Business'&&o.dados&&typeof o.dados==='object'){novo=normaliza(o.dados);origem='cópia desta versão'+(o.exportedAt?' de '+new Date(o.exportedAt).toLocaleDateString('pt-BR'):'')}
 else{const d=o?.payload?.inventory?o.payload:o?.data?.inventory?o.data:o;if(d&&Array.isArray(d.inventory)&&(Array.isArray(d.suppliers)||Array.isArray(d.purchases))){novo=converterAntigo(d);origem='versão antiga'}}
 if(!novo)return toast('Não reconheci este arquivo. Use a cópia baixada aqui ou o backup da versão antiga.');
 const aviso=novo._aviso||'';delete novo._aviso;
 // segurança: o id vira atributo no HTML; só letras, números, ponto, hífen e sublinhado
 for(const k of KINDS)novo[k]=(novo[k]||[]).filter(x=>x&&typeof x==='object'&&x.id!=null).map(x=>({...x,id:String(x.id).replace(/[^\w.-]/g,'_')}));const cont=KINDS.map(k=>[k,(novo[k]||[]).length]).filter(x=>x[1]);
 if(!cont.length)return toast('O arquivo não tem nada para importar.');
 openDlg('Importar backup',`<p class="note">Origem: <b>${esc(origem)}</b>. O que já existe continua. Se o mesmo item estiver nos dois, fica a versão mais nova.</p><div class="list">${cont.map(([k,n])=>`<div class="item"><span class="grow"><b>${NOMES_K[k]}</b></span><span class="end"><span class="tag">${n}</span></span></div>`).join('')}</div>${aviso?`<p class="note">${esc(aviso)}</p>`:''}`,
  async()=>{S=merge(S,novo);persist();toast('Backup importado.')},null,null,'Importar')}

/* ---------- ligações dos módulos ---------- */
const EDITA={suppliers:formForn,quotes:formCot,purchases:formCompra,reservations:formReserva,wealth:formPatr,siteStats:formSite,project:x=>formCentral(x)};
function bindMods(m){
 m.querySelectorAll('[data-mod]').forEach(b=>b.onclick=()=>{const a=b.dataset.mod;
  if(a==='forn-novo')formForn();else if(a==='cot-nova')formCot();else if(a==='compra-nova')formCompra();else if(a==='reserva-nova')formReserva();else if(a==='drop-cfg')formDrop();
  else if(a==='patr-novo')formPatr();else if(a==='site-novo')formSite();else if(a==='csv')baixarCSV();else if(a==='dec-nova')formCentral(null,'Decisão');else if(a==='pen-nova')formCentral(null,'Pendência')});
 m.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>{const [k,id]=b.dataset.ed.split(':'),x=(S[k]||[]).find(y=>y.id===id);if(x&&EDITA[k])EDITA[k](x)});
 m.querySelectorAll('[data-plano]').forEach(b=>b.onclick=()=>formPlano(b.dataset.plano));
 m.querySelectorAll('[data-seg]').forEach(b=>b.onclick=()=>{const [k,v]=b.dataset.seg.split(':');filtro[k]=v;render()});
 const fr=m.querySelector('[data-filtro=rel]');if(fr)fr.onchange=()=>{filtro.rel=fr.value;render()};
 const fsim=m.querySelector('#fsim');if(fsim){fsim.addEventListener('input',()=>simular(fsim));fsim.peca.onchange=()=>{const p=prod(fsim.peca.value),cm=S.products.filter(x=>x.cost>0);fsim.custo.value=fromCents(p?p.cost:(cm.length?Math.round(cm.reduce((a,x)=>a+x.cost,0)/cm.length):0));if(p)fsim.preco.value=fromCents(p.price);simular(fsim)};simular(fsim)}
 m.querySelectorAll('[data-calc]').forEach(b=>b.onclick=()=>calcAperta(b.dataset.calc));
 const ft=m.querySelector('#ftarefa');if(ft)ft.onsubmit=e=>{e.preventDefault();const t=ft.t.value.trim();if(!t)return;if(S.tasks.length>=300)return toast('Limite de 300 tarefas.');upsert('tasks',{id:uid(),text:t.slice(0,180),done:false,date:today()});filtro.tar='pend';render();setTimeout(()=>$('#ftarefa input')?.focus(),0)};
 m.querySelectorAll('[data-tar-ok]').forEach(b=>b.onclick=()=>{const t=S.tasks.find(x=>x.id===b.dataset.tarOk);if(t){upsert('tasks',{...t,done:!t.done});render()}});
 m.querySelectorAll('[data-tar-del]').forEach(b=>b.onclick=()=>{const t=S.tasks.find(x=>x.id===b.dataset.tarDel);if(t&&confirm('Excluir a tarefa "'+t.text+'"?')){remove('tasks',t.id);render()}});
 m.querySelectorAll('[data-proj-ok]').forEach(b=>b.onclick=()=>{const x=S.project.find(y=>y.id===b.dataset.projOk);if(x){upsert('project',{...x,done:!x.done});render()}});
 const bi=m.querySelector('#buscaIn');if(bi)bi.oninput=()=>{filtro.busca=bi.value;const r=$('#buscaRes');r.innerHTML=htmlBusca();bindMain(r)};
 const imp=m.querySelector('#impArq');if(imp)imp.onchange=()=>{const f=imp.files?.[0];imp.value='';importarArquivo(f)};
}

/* ---------- vídeos prontos (24/12/2026): enviar o arquivo ou o link da camisa pelo WhatsApp ---------- */
// pronto:false = ainda sem vídeo aprovado. v = troque ao subir um arquivo novo com o mesmo nome.
const VIDEOS=[{id:'another',nome:'Another in the Fire',curto:'Another',v:3,pronto:true},{id:'freedom',nome:'Freedom',curto:'Freedom',v:3,pronto:true},{id:'bege',nome:'Blessaint Bege Escuro',curto:'Bege',v:3,pronto:true},{id:'todomundo',nome:'Você Não É Todo Mundo',curto:'Todo Mundo',v:3,pronto:true},{id:'nuvens',nome:'Nuvens',curto:'Nuvens',v:3,pronto:true}];
const vidArq={},vidSrc=x=>`videos/${x.id}.mp4?v=${x.v}`,vidLink=x=>'https://www.blessaint.com.br/'+x.id;
const vidMsg=x=>`Olha a camisa ${x.nome} da BLESSAINT:\n${vidLink(x)}`;
function vVideos(){return `<h1 class="page">Vídeos prontos</h1><p class="lead">Escolha o vídeo, toque em Enviar vídeo e depois no WhatsApp.</p><div class="vids">${VIDEOS.map(x=>`<section class="card vid" data-vid="${x.id}">${x.pronto?`<video src="${vidSrc(x)}" poster="videos/${x.id}.jpg" preload="none" controls playsinline aria-label="Vídeo ${esc(x.nome)}"></video>`:`<img src="videos/${x.id}.jpg" alt="">`}<div class="vid-t"><b>${esc(x.nome)}</b>${x.pronto?`<button class="btn main full" data-vid-env="${x.id}">Enviar vídeo</button>`:'<p class="note">Falta a música nova. O botão de enviar aparece aqui quando o vídeo ficar pronto.</p>'}<a class="btn full" href="https://wa.me/?text=${encodeURIComponent(vidMsg(x))}" target="_blank" rel="noopener">Enviar link</a></div></section>`).join('')}</div>`}
// peças comuns: a tela Vídeos prontos e o bloco de Vendas usam as mesmas
const vidIndo={},vidNovo=(partes,id)=>new File(partes,`BLESSAINT-${id}.mp4`,{type:'video/mp4'});
// baixa uma vez só e guarda; dois botões pedindo o mesmo vídeo dividem o mesmo download. Só desiste com 90 s sem chegar nada: internet lenta que ainda anda não é cortada
function pegarVideo(x){return vidArq[x.id]?Promise.resolve(vidArq[x.id]):vidIndo[x.id]||(vidIndo[x.id]=(async()=>{const c=new AbortController();let t;const anda=()=>{clearTimeout(t);t=setTimeout(()=>c.abort(),9e4)};anda();
 try{const r=await fetch(vidSrc(x),{signal:c.signal});if(!r.ok)throw Error('rede');
  const partes=[];if(r.body?.getReader){const l=r.body.getReader();for(;;){anda();const {done,value}=await l.read();if(done)break;partes.push(value)}}else{clearTimeout(t);partes.push(await r.blob())}
  return vidArq[x.id]=vidNovo(partes,x.id)}finally{clearTimeout(t);delete vidIndo[x.id]}})())}
const aceitaEnvio=files=>!!(navigator.share&&navigator.canShare&&navigator.canShare({files}));
// devolve: ok, cancelou, toque (o aparelho quer um toque novo), aberto (já tem um envio aberto) ou erro
async function compartilhar(files){try{await navigator.share({files});return 'ok'}catch(e){return ({AbortError:'cancelou',NotAllowedError:'toque',InvalidStateError:'aberto'})[e?.name]||'erro'}}
function baixarArq(f){const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4)}
async function enviarVideo(b){const x=VIDEOS.find(v=>v.id===b.dataset.vidEnv);if(!x||b.disabled)return;const volta=()=>{b.disabled=false;b.textContent='Enviar vídeo'};
 try{if(!vidArq[x.id]){b.disabled=true;b.textContent='Preparando o vídeo…';await pegarVideo(x);volta()}}catch(e){volta();return toast('Não consegui carregar o vídeo. Confira a internet e toque de novo.')}
 const f=vidArq[x.id];
 if(aceitaEnvio([f])){const r=await compartilhar([f]);if(r==='toque'){b.textContent='Pronto. Toque para enviar';toast('Vídeo pronto. Toque de novo para escolher o WhatsApp.')}else{volta();if(r==='erro')toast('Não abriu o envio. Tente de novo.')}return}
 baixarArq(f);toast('Vídeo baixado. Agora é só anexar no WhatsApp.')}

/* 30/12/2026 (Arnold): bloco "Enviar vídeos" dentro de Vendas: todos de uma vez ou uma camisa.
   O andamento mora em VZ, não no botão: a tela pode ser refeita ou trocada no meio que nada se perde.
   Fases: prep (baixando), pronto (falta um toque), falhou, escolha (aparelho não envia vários), salvando. Sem fase = parado. */
const VZ={},vidProntos=()=>VIDEOS.filter(x=>x.pronto),vzLista=k=>vidProntos().filter(x=>k==='todos'||x.id===k);
function blocoVideos(){const L=vidProntos();return L.length?`<section class="vz" aria-label="Enviar vídeos"><h3>Enviar vídeos</h3><button type="button" class="btn full" data-vz="todos"></button><p class="note" id="vzNota" hidden>Este aparelho não envia todos juntos. Baixe todos ou toque em uma camisa.</p><div class="vz-gr" style="--n:${L.length}">${L.map(x=>`<button type="button" class="vz-c" data-vz="${x.id}"><span class="vz-ft"><img src="videos/${x.id}.jpg" alt=""></span><b></b></button>`).join('')}</div></section>`:''}
function pintarVz(){const n=vidProntos().length;document.querySelectorAll('[data-vz]').forEach(b=>{const k=b.dataset.vz,e=VZ[k]||{},f=e.f||'',ocupado=f==='prep'||f==='salvando';
  b.setAttribute('aria-busy',ocupado);b.classList.toggle('pronto',f==='pronto');
  if(k==='todos'){b.classList.toggle('main',f==='pronto');$('#vzNota').hidden=!(f==='escolha'||e.baixar);
   b.innerHTML=svg(f==='escolha'||e.baixar?'baixar':'envia',18)+`<span>${f==='prep'?`Preparando ${e.n} de ${n}…`:f==='salvando'?'Baixando…':f==='pronto'?'Pronto. Toque para enviar':f==='falhou'?`Tentar de novo (${e.n} de ${n})`:f==='escolha'?'Baixar todos os vídeos':'Todos os vídeos'}</span>`}
  else{const x=VIDEOS.find(v=>v.id===k);b.querySelector('b').textContent=f==='pronto'?'Enviar':f==='falhou'?'De novo':x.curto;
   b.setAttribute('aria-label',(f==='prep'?'Preparando o vídeo ':f==='falhou'?'Tentar de novo o vídeo ':'Enviar vídeo ')+x.nome)}})}
async function enviarVz(k){const L=vzLista(k),antes=VZ[k]||{},todos=k==='todos';
 if(!L.length||antes.f==='prep'||antes.f==='salvando')return;
 if(antes.f==='escolha'&&Date.now()-antes.t<600)return; // toque duplo não pode virar download sem querer
 const baixar=antes.f==='escolha'||!!antes.baixar,poe=(f,n)=>{if(f)VZ[k]={f,n,baixar:baixar&&f!=='escolha',t:Date.now()};else delete VZ[k];pintarVz()};
 // pergunta antes de gastar internet: o aparelho aceita essa quantidade de vídeos?
 if(todos&&!baixar&&!aceitaEnvio(L.map(x=>vidNovo(['0'],x.id))))return poe('escolha');
 let baixou=false;
 try{for(let i=0;i<L.length;i++)if(!vidArq[L[i].id]){baixou=true;poe('prep',i+1);await pegarVideo(L[i])}}
 catch(e){poe('falhou',L.filter(x=>vidArq[x.id]).length);return toast('A internet falhou. Toque de novo.')}
 const arqs=L.map(x=>vidArq[x.id]);
 if(baixar){poe('salvando');for(const f of arqs){baixarArq(f);await new Promise(r=>setTimeout(r,700))}poe('escolha');return toast('Baixados. Anexe no WhatsApp.')}
 if(!aceitaEnvio(arqs)){if(todos)return poe('escolha');poe();baixarArq(arqs[0]);return toast('Baixado. Anexe no WhatsApp.')}
 poe('pronto');
 // saiu de Vendas, abriu uma venda ou trocou de app durante o download: não abre nada por cima, só deixa pronto
 if(baixou&&(tab!=='vendas'||dlg.open||document.hidden))return toast(todos?'Vídeos prontos em Vendas.':'Vídeo pronto em Vendas.');
 const r=await compartilhar(arqs);
 if(r==='aberto')return;
 if(r==='toque'&&antes.f!=='pronto')return toast('Pronto. Toque de novo.');
 if(r==='ok'||r==='cancelou')return poe();
 poe(todos?'escolha':'');toast(todos?'Não abriu o envio.':'Não abriu o envio. Tente de novo.')}

/* ---------- ligações ---------- */
function bindMain(m){
 m.querySelectorAll('[data-vid-env]').forEach(b=>b.onclick=()=>enviarVideo(b));
 m.querySelectorAll('[data-vz]').forEach(b=>b.onclick=()=>enviarVz(b.dataset.vz));if(m.querySelector('.vz'))pintarVz();
 m.querySelectorAll('.vid video').forEach(v=>v.onplay=()=>m.querySelectorAll('.vid video').forEach(o=>o!==v&&o.pause()));
 m.querySelectorAll('[data-cor-foto]').forEach(r=>r.onclick=e=>{if(e.target.closest('button'))return;const img=r.closest('.modelo').querySelector('[data-foto]');if(r.dataset.corFoto)img.src=r.dataset.corFoto;r.closest('tbody').querySelectorAll('tr').forEach(x=>x.classList.toggle('sel',x===r))});
 m.querySelectorAll('[data-go]').forEach(b=>b.onclick=e=>{e.stopPropagation();let [t,f]=b.dataset.go.split(':');let mes='';if(t.includes('@'))[t,mes]=t.split('@');if(t==='vendas'&&f)filtro.vendas=f;if(t==='financas')filtro.fin=mes||mesKey(today());tab=t;history.replaceState(null,'','#'+tab);render();scrollTo(0,0)});
 m.querySelectorAll('.prox-item[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;history.replaceState(null,'','#'+tab);render();scrollTo(0,0)});
 m.querySelectorAll('[data-prox]').forEach(d=>d.addEventListener('toggle',()=>{try{localStorage.setItem('bb_prox_aberto',d.open?'1':'0')}catch{}}));
 m.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{const a=b.dataset.act;
  if(a==='nova-venda'){if(!S.products.length)return toast('Cadastre uma peça primeiro.');formVenda()}
  else if(a==='entrada-estoque'){if(!S.products.length)return toast('Cadastre uma peça primeiro.');formEntrada()}
  else if(a==='meta')formMeta();else if(a==='novo-prod')formProd();else if(a==='novo-orc')formOrc();
  else if(a==='nova-saida')formEntradaFin(null,'Saída');else if(a==='nova-entrada')formEntradaFin(null,'Entrada');
  else if(a==='export'){const bl=new Blob([JSON.stringify({app:'BLESSAINT Business',exportedAt:new Date().toISOString(),dados:S},null,2)],{type:'application/json'});const l=document.createElement('a');l.href=URL.createObjectURL(bl);l.download='blessaint-business-'+today()+'.json';l.click();URL.revokeObjectURL(l.href);toast('Cópia baixada.')}
  else if(a==='sair'){if(confirm('Sair deste aparelho? Para voltar, use a senha.'))sair()}});
 m.querySelectorAll('[data-edit-prod]').forEach(b=>b.onclick=()=>formProd(prod(b.dataset.editProd)));
 m.querySelectorAll('[data-pix-venda]').forEach(b=>b.onclick=()=>{const v=S.sales.find(x=>x.id===b.dataset.pixVenda);if(v)window.open('https://wa.me/?text='+encodeURIComponent(pixVenda(v).texto),'_blank','noopener')});
 m.querySelectorAll('[data-edit-venda]').forEach(b=>b.onclick=()=>formVenda(S.sales.find(x=>x.id===b.dataset.editVenda)));
 m.querySelectorAll('[data-edit-orc]').forEach(b=>b.onclick=()=>formOrc(S.budgets.find(x=>x.id===b.dataset.editOrc)));
 m.querySelectorAll('[data-edit-ent]').forEach(b=>b.onclick=()=>formEntradaFin(S.entries.find(x=>x.id===b.dataset.editEnt)));
 m.querySelectorAll('[data-seg-vendas]').forEach(b=>b.onclick=()=>{filtro.vendas=b.dataset.segVendas;render()});
 m.querySelectorAll('[data-seg-orc]').forEach(b=>b.onclick=()=>{filtro.orc=b.dataset.segOrc;render()});
 const fe=m.querySelector('[data-filtro=estoque]');if(fe)fe.oninput=()=>{filtro.estoque=fe.value;const pos=fe.selectionStart;render();const n=$('[data-filtro=estoque]');n.focus();n.setSelectionRange(pos,pos)};
 const ff=m.querySelector('[data-filtro=fin]');if(ff)ff.onchange=()=>{filtro.fin=ff.value;render()};
 bindPw(m);bindMods(m);
 const fs=m.querySelector('#fsenha');if(fs)fs.onsubmit=async e=>{e.preventDefault();const a=$('#ns1').value,b=$('#ns2').value;if(a.length<6)return toast('A senha precisa de pelo menos 6 caracteres.');if(a!==b)return toast('As senhas não são iguais.');
  try{toast('Trocando a senha…');const salt=crypto.getRandomValues(new Uint8Array(16));const k=await deriveKey(a,salt,ITER);const cofre={v:1,salt:b64(salt),iter:ITER,user:COFRE.user,box:await enc(k,{token:SESS.token})};
   await putCofre(cofre);KEY=k;COFRE=cofre;await cacheLocal();if(ls.get(LS.sess))ls.set(LS.sess,{token:SESS.token,key:await exportKey(k)});fs.reset();toast('Senha trocada. Use a nova senha nos outros aparelhos.')}catch{toast('Não consegui trocar a senha. Verifique a internet.')}};
 const ft=m.querySelector('#ftok');if(ft)ft.onsubmit=async e=>{e.preventDefault();const t=$('#ntok').value.trim();if(!/^(github_pat_|ghp_)/.test(t))return toast('Isso não parece uma chave do GitHub.');
  try{await gh(DATA_API,{},t);const cofre={...COFRE,box:await enc(KEY,{token:t})};await putCofre(cofre,t);SESS.token=t;COFRE=cofre;if(ls.get(LS.sess))ls.set(LS.sess,{token:t,key:await exportKey(KEY)});ft.reset();toast('Chave atualizada.')}catch{toast('Chave sem permissão. Confira os dois repositórios com Contents.')}};
}
function openDlg(title,body,onSave,onDelete,onOpen,saveLabel){
 dlg.innerHTML=`<form method="dialog" id="df"><div class="mh"><h2>${esc(title)}</h2><button type="button" class="btn small" data-close aria-label="Fechar">${svg('x',18)}</button></div><div class="mb">${body}<div class="err" id="derr" role="alert"></div></div><div class="mf">${onDelete?`<button type="button" class="btn danger" data-del>${svg('trash',16)} Excluir</button>`:''}<div class="right"><button type="button" class="btn" data-close>Cancelar</button><button class="btn main" type="submit">${esc(saveLabel||'Salvar')}</button></div></div></form>`;
 const f=dlg.querySelector('#df');dlg.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>dlg.close());
 f.onsubmit=async e=>{e.preventDefault();const err=await onSave(f);if(err){dlg.querySelector('#derr').textContent=err;return}dlg.close();render()};
 const d=dlg.querySelector('[data-del]');if(d)d.onclick=()=>{if(onDelete()){dlg.close();render()}};
 if(onOpen)onOpen(f);dlg.showModal()}
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
addEventListener('online',()=>{if(SESS&&syncState==='off')push()});
document.addEventListener('visibilitychange',async()=>{if(document.visibilityState==='visible'&&SESS&&KEY&&!pushing){try{const r=await pull();S=merge(S,r.state);await cacheLocal();if(faltaEnviar(S,r.state))push();else{setSync('ok');enviaEstoque()}if(!dlg.open)render();doSite()}catch{}}});

/* ---------- início ---------- */
(async function boot(){
 if(!crypto.subtle){app.innerHTML='<div class="lock"><div class="lock-box"><h2>Abra pelo endereço seguro</h2><p class="sub">Use https://www.blessaint.com.br/business/</p></div></div>';return}
 app.innerHTML='<div class="lock"><div class="lock-box"><img class="lock-logo" src="'+LOGO+'" alt="BLESSAINT Business"><p class="sub">Carregando…</p></div></div>';
 const cofreP=fetchCofre();const sess=ls.get(LS.sess);
 if(sess?.key){try{KEY=await importKey(sess.key);SESS={token:sess.token};COFRE=ls.get(LS.cofre);await entrar();cofreP.then(c=>{if(c&&c!=='offline')COFRE=c});return}catch{ls.del(LS.sess)}}
 COFRE=await cofreP;
 if(COFRE==='offline'){app.innerHTML='<div class="lock"><div class="lock-box"><h2>Sem internet</h2><p class="sub">Conecte o aparelho e tente de novo.</p><button class="btn main full" onclick="location.reload()">Tentar de novo</button></div></div>';return}
 if(!COFRE)telaSetup();else telaLogin()})();
})();
