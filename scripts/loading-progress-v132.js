/** FVTT Loading Progress 1.3.2 — early library overlay for Foundry v13/v14. */
const ID = "fvtt-loading-progress", SOCKET = `module.${ID}`;
const STYLES = {bar:"Standard progress bar",spinner:"Spinner",circle:"Progress circle",hourglass:"Hourglass",milestones:"Progress bar with stages",gauge:"Radial gauge",countdown:"Circular countdown"};
const DEFAULT = {titleText:"Foundry Virtual Tabletop",iconImage:"",accentColor:"#d8a657",progressColor:"#d8a657",backgroundColor:"#040507",panelColor:"#0f1115",textColor:"#f0eee8",mutedColor:"#aaa59a",progressStyle:"bar",showETA:true,showDetails:true};
const STAGES = [
  ["modules", "Modules", 6], ["init", "Initialize", 42], ["i18nInit", "Localization", 50], ["setup", "World setup", 70], ["canvasInit", "Scene setup", 82], ["canvasReady", "Scene ready", 94], ["ready", "Ready", 100]
];
// Inline SVGs keep early loading independent of icon fonts and external assets.
const FALLBACK_DIE = '<svg class="flp-mark-icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><path d="M32 3 58 18 58 46 32 61 6 46 6 18Z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M32 3 17 21 47 21Z M6 18 17 21 6 46Z M58 18 47 21 58 46Z M32 61 17 21 47 21Z" fill="currentColor" fill-opacity=".24"/><path d="M32 3 17 21 6 18 M32 3 47 21 58 18 M17 21 6 46 32 61 58 46 47 21 M17 21 47 21 32 61Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><text x="32" y="36" fill="currentColor" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="middle">20</text></svg>';
const DIE = '<img class="flp-mark-icon flp-default-die" src="modules/fvtt-loading-progress/assets/d20-v132.webp" alt="" draggable="false">';
const STEP_ICONS = {
  modules:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  init:'<path d="M12 2v10 M6 5a9 9 0 1 0 12 0"/>',
  i18nInit:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  setup:'<path d="m3 10 9-7 9 7v10H3z M9 20v-7h6v7"/>',
  canvasInit:'<path d="m12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5"/>',
  canvasReady:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 5"/>',
  ready:'<path d="m5 12 4 4L19 6"/>'
};
const STATUS_TEXT = {done:"Complete",active:"Current",pending:"Pending",skipped:"Not observed"};
function stageStatus(i){
  return i===state.stage?(state.finished?"done":"active"):i<state.stage?(state.seen.has(i)?"done":"skipped"):"pending";
}
function stepMarkup([key,label]){
  return `<li data-stage="${key}" data-status="pending" title="${label}: Pending"><span class="flp-step-light" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false">${STEP_ICONS[key]}</svg></span><span class="flp-step-label">${label}</span><span class="flp-step-status">Pending</span></li>`;
}
const start = performance.now();
const state = {current:2,target:2,label:"Starting Foundry Virtual Tabletop…",detail:"Preparing the game client",stage:-1,seen:new Set(),assets:new Map(),completed:new Set(),modules:[],latest:"",finished:false,hidden:false,warning:"",deadline:null,estimateBase:null,theme:readStartupTheme()};
let root, observer, attempts=0, broadcastTimer, slowTimer, trackTimer, lastClock=-Infinity;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
function worldId(){ return globalThis.game?.world?.id ?? globalThis.game?.data?.world?.id ?? globalThis.game?.data?.worldId; }
function cacheKey(){ return `${ID}.theme.v2.${worldId() ?? location.pathname}`; }
function historyKey(){ return worldId() ? `${ID}.eta.v1.${worldId()}.${game?.system?.id ?? "unknown"}.${game?.version ?? "unknown"}.${game?.user?.isGM ? "gm" : "player"}` : null; }
function read(key){ try {return JSON.parse(localStorage.getItem(key));} catch{return null;} }
function write(key,value){ try{localStorage.setItem(key,JSON.stringify(value));}catch{} }
function color(v,fallback){ if(typeof v!=="string")return fallback; const s=v.trim(); return /^#[0-9a-f]{6}$/i.test(s)?s:/^#[0-9a-f]{3}$/i.test(s)?"#"+[...s.slice(1)].map(x=>x+x).join(""):fallback; }
function sanitize(raw={}){
  const t={...DEFAULT};
  for(const k of Object.keys(t)){
    const v=raw[k];
    if(k.endsWith("Color"))t[k]=color(v,t[k]);
    else if(k==="progressStyle")t[k]=Object.hasOwn(STYLES,v)?v:t[k];
    else if(typeof t[k]==="boolean")t[k]=typeof v==="boolean"?v:t[k];
    else if(typeof v==="string")t[k]=v.trim();
  }
  return t;
}
function worldTheme(){
  try{
    const storage=game?.settings?.storage?.get?.("world"); if(!storage?.getItem)return null;
    const t={};
    for(const k of Object.keys(DEFAULT)){
      let v=storage.getItem(`${ID}.${k}`); if(v==null)continue;
      if(typeof v==="object" && "value" in v)v=v.value;
      if(typeof v==="string"){try{v=JSON.parse(v);}catch{}}
      t[k]=v;
    }
    return Object.keys(t).length?sanitize(t):null;
  }catch{return null;}
}
function readStartupTheme(){try{return worldTheme()??sanitize(read(cacheKey())??read(`${ID}.theme.v2.last`)??{});}catch{return {...DEFAULT};}}
function saveTheme(t){try{write(cacheKey(),t);write(`${ID}.theme.v2.last`,t);}catch{}}
function settingsTheme(){const t={};for(const k of Object.keys(DEFAULT)){try{t[k]=game.settings.get(ID,k);}catch{}}return sanitize(t);}
function syncTheme(t=settingsTheme()){state.theme=sanitize(t);saveTheme(state.theme);applyTheme();}
function registerSettings(){
  const fields=globalThis.foundry?.fields??globalThis.foundry?.data?.fields;
  const names={titleText:"Header Label",iconImage:"Icon / Logo Image",accentColor:"Accent Color",progressColor:"Progress Bar Color",backgroundColor:"Background Color",panelColor:"Panel Color",textColor:"Main Text Color",mutedColor:"Secondary Text Color",progressStyle:"Progress Style",showETA:"Show Estimated Time Remaining",showDetails:"Show Detailed Load Steps"};
  const hints={titleText:"Leave blank to hide the heading.",iconImage:"Leave blank for the rotating default d20.",progressStyle:"Choose the loading indicator for all players.",showETA:"Show an approximate countdown based on observed startup progress and previous loads.",showDetails:"Show observed lifecycle steps and module resource counts."};
  for(const [key,value] of Object.entries(DEFAULT)){
    let type=typeof value==="boolean"?Boolean:String;
    try{if(key.endsWith("Color")&&fields?.ColorField)type=new fields.ColorField({required:true,nullable:false,blank:false});if(key==="iconImage"&&fields?.FilePathField)type=new fields.FilePathField({required:false,nullable:false,blank:true,categories:["IMAGE"]});}catch{}
    game.settings.register(ID,key,{name:`Loading Screen: ${names[key]}`,hint:hints[key]??"World-wide loading screen appearance.",scope:"world",config:true,requiresReload:false,type,default:value,...(key==="progressStyle"?{choices:STYLES}:{}),onChange:()=>queueMicrotask(()=>{syncTheme();if(game.user?.isGM&&game.socket){clearTimeout(broadcastTimer);broadcastTimer=setTimeout(()=>game.socket.emit(SOCKET,{type:"theme",theme:settingsTheme()}),100);}})});
  }
}
const q=s=>root?.querySelector(s);
function applyTheme(){
  if(!root)return;const t=state.theme;
  for(const k of ["accent","progress","background","panel","text","muted"])root.style.setProperty(`--flp-${k}`,t[`${k}Color`]);
  root.dataset.style=t.progressStyle;root.dataset.eta=String(t.showETA);root.dataset.details=String(t.showDetails);
  q(".flp-world").textContent=t.titleText;q(".flp-world").hidden=!t.titleText;
  const image=q(".flp-mark-image"),icon=q(".flp-mark-icon");
  if(t.iconImage){if(image.getAttribute("src")!==t.iconImage){image.hidden=false;icon.setAttribute("hidden","");image.src=t.iconImage;}}else{image.hidden=true;icon.removeAttribute("hidden");image.removeAttribute("src");}
  render();
}
function mount(){
  if(state.finished||state.hidden||root)return;if(!document.body){requestAnimationFrame(mount);return;}
  root=document.createElement("div");root.id=ID;root.dataset.release="1.3.2";
  root.innerHTML=`<div class="flp-backdrop"></div><main class="flp-card" aria-label="Foundry loading progress">
    <div class="flp-mark" aria-hidden="true">${DIE}<img class="flp-mark-image" alt="" hidden></div>
    <div class="flp-world"></div><h1 class="flp-label" role="status"></h1><div class="flp-detail"></div>
    <div class="flp-visual" role="progressbar" aria-label="Estimated loading progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="2">
      <div class="flp-track"><div class="flp-bar"></div><div class="flp-shimmer"></div></div><div class="flp-spinner"></div>
      <div class="flp-ring"><span></span></div><div class="flp-hourglass"><i></i></div><div class="flp-gauge"><span></span></div>
      <div class="flp-milestones" aria-hidden="true">${STAGES.map(s=>`<span data-stage="${s[0]}">${s[1]}</span>`).join("")}</div>
    </div><div class="flp-meta"><span class="flp-count"></span><span class="flp-percent">2%</span></div>
    <div class="flp-eta"></div><ol class="flp-steps flp-dashboard">${STAGES.map(stepMarkup).join("")}</ol>
    <div class="flp-warning" role="status"></div><button type="button" class="flp-dismiss">Hide</button></main>`;
  document.body.append(root);q(".flp-dismiss").addEventListener("click",()=>close(false));
  q(".flp-mark-image").addEventListener("error",()=>{q(".flp-mark-image").hidden=true;q(".flp-mark-icon").removeAttribute("hidden");console.warn(`${ID} | Custom logo failed to load`);});
  q(".flp-default-die").addEventListener("error",()=>{const old=q(".flp-default-die");if(!old)return;const hidden=old.hasAttribute("hidden");old.outerHTML=FALLBACK_DIE;if(hidden)q(".flp-mark-icon").setAttribute("hidden","");});
  applyTheme();requestAnimationFrame(animate);
}
function render(){
  if(!root||state.hidden)return;
  q(".flp-label").textContent=state.label;q(".flp-detail").textContent=state.detail;q(".flp-warning").textContent=state.warning;
  q(".flp-count").textContent=state.stage===0?`${state.completed.size}/${state.assets.size} resources observed · ${state.modules.length} active modules`:"";
  for(const el of root.querySelectorAll("[data-stage]")){
    const i=STAGES.findIndex(s=>s[0]===el.dataset.stage);
    const status=stageStatus(i);
    el.dataset.status=status;const text=el.querySelector(".flp-step-status");
    if(text){text.textContent=STATUS_TEXT[status];el.title=`${STAGES[i][1]}: ${STATUS_TEXT[status]}`;}
    if(text){if(status==="active")el.setAttribute("aria-current","step");else el.removeAttribute("aria-current");}
  }
}
function history(){try{const k=historyKey(),v=k?read(k):null;return Number.isFinite(v)&&v>=1&&v<=1800?v:null;}catch{return null;}}
function updateEstimate(){
  const elapsed=(performance.now()-start)/1000, prior=history();
  if(state.target>=100){state.deadline=performance.now();return;}
  if(prior===null&&(elapsed<1||state.target<20))return;
  const live=elapsed/Math.max(.05,state.target/100);
  const total=prior===null?live:state.target<20?prior:.65*prior+.35*live;
  const remain=clamp(total-elapsed,0,1800);state.estimateBase=Math.max(1,remain);state.deadline=performance.now()+remain*1000;
}
function setProgress(value,title,detail,stage){
  if(state.finished)return;const previous=state.target;state.target=Math.max(previous,clamp(value,0,100));
  if(stage!==undefined){state.seen.add(stage);if(stage<state.stage){render();return;}state.stage=stage;}
  state.label=title;state.detail=detail;if(state.target>previous||state.deadline===null)updateEstimate();render();
}
function clock(){
  if(!root)return;const remaining=state.deadline===null?null:Math.max(0,Math.ceil((state.deadline-performance.now())/1000));
  const display=remaining===null?"—":`${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,"0")}`;
  q(".flp-eta").textContent=state.finished?"Ready":remaining===null?"Estimating time remaining…":remaining===0?"Estimate exceeded · still loading…":`Estimated time remaining: ${display}`;
  root.style.setProperty("--flp-time",`${remaining===null?0:clamp(remaining/(state.estimateBase??1)*100,0,100)}%`);
  q(".flp-ring span").textContent=state.theme.progressStyle==="countdown"&&state.theme.showETA?(state.finished?"0:00":remaining===0?"…":display):`${Math.floor(state.current)}%`;
}
function animate(now){
  if(!root||state.hidden)return;
  state.current=state.finished?100:Math.min(state.target,state.current+Math.max(.08,(state.target-state.current)*.075));
  const pct=Math.floor(state.current);root.style.setProperty("--flp-pct",`${state.current}%`);root.style.setProperty("--flp-angle",`${state.current*2.7}deg`);
  q(".flp-percent").textContent=`${pct}%`;q(".flp-gauge span").textContent=`${pct}%`;q(".flp-visual").setAttribute("aria-valuenow",String(pct));
  if(now-lastClock>=200||state.finished){if(state.deadline===null)updateEstimate();clock();lastClock=now;}if(!state.finished)requestAnimationFrame(animate);
}
function close(success){
  if(state.hidden)return;if(success){state.finished=true;state.current=state.target=100;render();animate(performance.now());}
  state.hidden=true;clearTimeout(slowTimer);clearTimeout(trackTimer);observer?.disconnect();window.removeEventListener("error",startupError);if(root)setTimeout(()=>{root?.classList.add("flp-finished");setTimeout(()=>{root?.remove();root=null;},500);},success?350:0);
}
function assetPath(id,source){const s=typeof source==="string"?source:source?.src??source?.path;if(!s||/^(?:https?:)?\/\//i.test(s))return null;return `/modules/${id}/${s.replace(/^\.\//,"").replace(/^\//,"").split(/[?#]/)[0]}`;}
function observeEntry(entry){
  let path;try{path=decodeURIComponent(new URL(entry.name,location.href).pathname);}catch{return;}
  for(const [fragment,title] of state.assets){if(!state.completed.has(fragment)&&path.endsWith(fragment)){state.completed.add(fragment);state.latest=`${title} · ${fragment.split("/").pop()}`;moduleProgress();break;}}
}
function moduleProgress(){const n=state.assets.size;setProgress(6+(n?30*state.completed.size/n:0),"Loading modules…",state.latest?`Last observed: ${state.latest}`:"Waiting for manifest-declared module resources",0);}
function track(){
  if(state.stage>0||state.finished||state.hidden)return;if(!globalThis.game?.modules&&attempts++<25){trackTimer=setTimeout(track,10);return;}
  state.modules=[...(globalThis.game?.modules?.values?.()??[])].filter(m=>m.active&&m.id!==ID);
  for(const m of state.modules)for(const s of [...(m.scripts??[]),...(m.esmodules??[]),...(m.styles??[])]){const p=assetPath(m.id,s);if(p)state.assets.set(p,m.title??m.id);}
  moduleProgress();for(const e of performance.getEntriesByType("resource"))observeEntry(e);
  try{observer=new PerformanceObserver(list=>{if(state.stage===0)for(const e of list.getEntries())observeEntry(e);});observer.observe({type:"resource",buffered:true});}catch{}
}
mount();queueMicrotask(track);
Hooks.once("init",()=>{clearTimeout(trackTimer);observer?.disconnect();registerSettings();const t=worldTheme();if(t)syncTheme(t);setProgress(42,"Initializing Foundry…","Registering game system, modules and settings",1);});
Hooks.once("i18nInit",()=>setProgress(50,"Loading localization…","Preparing translated interface resources",2));
Hooks.once("setup",()=>{syncTheme();setProgress(70,"Preparing world…","World documents loaded; building the interface",3);});
Hooks.once("canvasInit",()=>setProgress(82,"Preparing scene…","Initializing canvas, layers and scene resources",4));
Hooks.once("canvasReady",()=>setProgress(94,"Finishing scene…","Canvas ready; completing client startup",5));
Hooks.once("ready",()=>{
  observer?.disconnect();game.socket?.on(SOCKET,p=>{if(p?.type==="theme"&&p.theme)syncTheme(p.theme);});syncTheme();
  const elapsed=(performance.now()-start)/1000,k=historyKey(),prior=history();if(k&&elapsed>=1&&elapsed<=1800)write(k,prior===null?elapsed:.65*prior+.35*elapsed);
  setProgress(100,"Ready","Entering the world…",6);state.finished=true;close(true);
});
slowTimer=setTimeout(()=>{if(!state.finished&&!state.hidden){state.warning="Startup is taking longer than expected. You can hide this overlay and check the browser console.";render();}},30000);
function startupError(e){if(!state.finished&&!state.hidden){console.error(`${ID} | Startup error`,e.error??e.message);state.warning="A client error occurred during startup. Check the browser console.";render();}}
window.addEventListener("error",startupError);
