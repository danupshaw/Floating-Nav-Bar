/* Floating Nav Bar 0.2.3 — Navigation Management Center */
const VERSION="0.2.3";
const DEFAULTS={
  "appearance": {
    "width": 510,
    "opacity": 1,
    "hiddenOpacity": 0,
    "backgroundOpacity": 0.92,
    "background": "#ffffff",
    "darkBackground": "#111111",
    "borderColor": "#610000",
    "radius": 24,
    "padding": 3,
    "gap": 4,
    "iconSize": 23,
    "buttonHeight": 40,
    "showLabels": false,
    "buttonBackground": true,
    "align": "center",
    "xOffset": 0
  },
  "motion": {
    "hideOnScroll": true,
    "hideMs": 250,
    "showMs": 400,
    "idleMs": 1500,
    "slidePx": 60,
    "easing": "ease-in-out"
  },
  "profiles": {
    "top": {
      "position": "top",
      "offset": 56,
      "reserve": 52,
      "buttons": [
        "overview",
        "energy",
        "settings"
      ]
    },
    "bottom": {
      "position": "bottom",
      "offset": 0,
      "reserve": 58,
      "buttons": [
        "overview",
        "energy",
        "settings"
      ]
    },
    "desktop_top": {
      "position": "inline",
      "hideOnScroll": false,
      "reserve": 0,
      "buttons": [
        "overview",
        "energy",
        "settings"
      ]
    },
    "desktop_bottom": {
      "position": "inline",
      "hideOnScroll": false,
      "reserve": 0,
      "buttons": [
        "overview",
        "energy",
        "settings"
      ]
    }
  },
  "buttons": {
    "overview": {
      "name": "Overview",
      "icon": "mdi:home",
      "tap_action": {
        "action": "navigate",
        "navigation_path": "/lovelace"
      }
    },
    "energy": {
      "name": "Energy",
      "icon": "mdi:lightning-bolt",
      "tap_action": {
        "action": "navigate",
        "navigation_path": "/energy"
      }
    },
    "settings": {
      "name": "Settings",
      "icon": "mdi:cog",
      "tap_action": {
        "action": "navigate",
        "navigation_path": "/config"
      }
    }
  }
};

function migrateSettings(input={}){
 const out=JSON.parse(JSON.stringify(input||{}));
 out.schemaVersion=2;
 if(!out.bars){
  out.bars={};
  for(const id of new Set([...Object.keys(DEFAULTS.profiles),...Object.keys(out.profiles||{})])){
   const p={...(DEFAULTS.profiles[id]||{position:"inline",reserve:0,buttons:[]}),...out.profiles?.[id]};
   out.bars[id]={...p,name:p.name||id.replace(/_/g," ").replace(/\b\w/g,x=>x.toUpperCase()),screens:p.screens||{}};
  }
 }
 out.buttons??={};out.appearance??={};out.motion??={};out.screenDefaults??={};out.breakpoints??={mobileMax:767,tabletMax:1023};
 return out;
}
function screenClass(settings,width){
 const mobile=Math.max(240,Math.min(3000,Number(settings.breakpoints?.mobileMax)||767));
 const tablet=Math.max(mobile+1,Math.min(6000,Number(settings.breakpoints?.tabletMax)||1023));
 return width<=mobile?"mobile":width<=tablet?"tablet":"desktop";
}
function catalog(settings){const entries={...DEFAULTS.buttons};for(const [k,v] of Object.entries(settings.buttons||{})){if(v===null)delete entries[k];else entries[k]={...entries[k],...v};}return entries;}
function chooseBar(settings,config,width){
 const id=config.bar_id||config.profile||"top";
 const migrated=migrateSettings(settings);
 const bar=migrated.bars[id];
 if(!bar)return {name:"Unknown bar",buttons:[],position:"inline",visible:false,missing:true};
 const screen=screenClass(migrated,width);
 const scoped=bar.screens?.[screen]||{};const effective={...bar,...scoped};if(Object.hasOwn(scoped,"hideOnScroll")&&!Object.hasOwn(scoped,"scrollMode"))delete effective.scrollMode;return {...effective,buttonOverrides:Object.fromEntries([...new Set([...Object.keys(bar.buttonOverrides||{}),...Object.keys(scoped.buttonOverrides||{})])].map(k=>[k,{...bar.buttonOverrides?.[k],...scoped.buttonOverrides?.[k]}])),screen};
}
function findSettingsCards(x){
 const cards=[];
 function walk(n){if(!n||typeof n!=="object")return;if(n.type==="custom:floating-nav-settings"){cards.push(n);return;}for(const v of Object.values(n))if(v&&typeof v==="object")walk(v);}
 walk(x);return cards;
}
function applySettingsSave(dashboard,baseline,draft){
 const next=JSON.parse(JSON.stringify(dashboard)),cards=findSettingsCards(next);
 if(cards.length!==1)throw Error("Expected exactly one settings card in this dashboard.");
 if(JSON.stringify(cards[0].settings||{})!==JSON.stringify(baseline||{}))throw Error("Settings changed elsewhere. Reload before saving.");
 cards[0].settings=JSON.parse(JSON.stringify(draft));return next;
}
function mergePresetSettings(current,incoming){
 if(!incoming||typeof incoming!=="object"||Array.isArray(incoming))throw Error("Settings object required");
 const result=JSON.parse(JSON.stringify(current)),source=incoming.bars?incoming:migrateSettings(incoming);
 for(const group of ["buttons","bars"]){result[group]??={};for(const [key,value] of Object.entries(source[group]||{}))if(!Object.hasOwn(result[group],key))Object.defineProperty(result[group],key,{value:JSON.parse(JSON.stringify(value)),enumerable:true,writable:true,configurable:true});}
 return result;
}
function previewClearance(height,pinned){return pinned?Math.max(0,Math.ceil(Number(height)||0))+32:0;}
function newId(){return globalThis.crypto?.randomUUID?.()||("bar-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2));}


function scrollMode(o){return o.position==="inline"||o.visible===false||o.missing?"always":(["always","idle","direction"].includes(o.scrollMode)?o.scrollMode:o.hideOnScroll===false?"always":"idle");}
class VisibilityController{
 constructor(paint,clock={set:(f,n)=>setTimeout(f,n),clear:t=>clearTimeout(t)}){this.paint=paint;this.clock=clock;this.hidden=false;this.options={};this.distance=0;this.direction=0;this.timer=null;}
 cancel(){if(this.timer!==null)this.clock.clear(this.timer);this.timer=null;}
 show(value){if(this.hidden!==value){this.hidden=value;this.paint(value);}}
 reset(){this.cancel();this.distance=0;this.direction=0;this.show(false);}
 configure(o,blocked=false){const next={mode:blocked?"always":scrollMode(o),delay:o.idleMs??1500,threshold:o.scrollThreshold??0};if(JSON.stringify(next)!==JSON.stringify(this.options)){this.options=next;this.reset();}}
 scroll(delta){const {mode,delay,threshold}=this.options;if(mode==="always"||!Number.isFinite(delta)||!delta)return;const direction=Math.sign(delta);if(direction!==this.direction){this.distance=0;this.direction=direction;}this.distance+=Math.abs(delta);if(this.distance<threshold&&!this.hidden)return;
 if(mode==="direction"){if(direction>0){this.cancel();this.show(true);}else if(this.hidden&&this.timer===null)this.timer=this.clock.set(()=>{this.timer=null;this.show(false);},delay);return;}
 this.show(true);this.cancel();this.timer=this.clock.set(()=>{this.timer=null;this.distance=0;this.show(false);},delay);
 }
 dispose(){this.reset();}
}
function scrollDelta(previous,current){return Number.isFinite(previous)&&Number.isFinite(current)?current-previous:0;}
function buttonPlacement(b){
 const bound=(v,min,max,def=0)=>typeof v==="number"&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):def;
 return {before:bound(b.spaceBefore,0,160),after:bound(b.spaceAfter,0,160),x:bound(b.offsetX,-100,100),y:bound(b.offsetY,-50,50),anchor:typeof b.anchorPercent==="number"?bound(b.anchorPercent,0,100):null};
}
function placementCSS(b,manual){const p=buttonPlacement(b);return (manual&&p.anchor!==null?"position:absolute!important;left:"+p.anchor+"%!important;top:50%!important;translate:-50% -50%;":"")+"margin-inline-start:"+p.before+"px!important;margin-inline-end:"+p.after+"px!important;transform:translate("+p.x+"px,"+p.y+"px)!important;";}

function resolve(settings={},config={},width=1024) {
 const p=chooseBar(settings,config,width);
 const layers=[DEFAULTS.appearance,DEFAULTS.motion,settings.appearance,settings.motion,settings.screenDefaults?.[p.screen],p,config.overrides];const x=Object.assign({},...layers.filter(Boolean));for(const layer of layers){if(!layer)continue;if(Object.hasOwn(layer,"scrollMode"))x.scrollMode=layer.scrollMode;else if(Object.hasOwn(layer,"hideOnScroll"))x.scrollMode=layer.hideOnScroll===false?"always":"idle";}x.scrollMode=scrollMode(x);
 const n=(key,min,max,fallback)=>x[key]=Number.isFinite(Number(x[key]))?Math.min(max,Math.max(min,Number(x[key]))):fallback;
 for(const [k,a,b,c] of [["width",100,2400,510],["opacity",0,1,1],["hiddenOpacity",0,1,0],["backgroundOpacity",0,1,.92],["radius",0,80,24],["padding",0,32,3],["gap",0,40,4],["iconSize",12,64,23],["buttonHeight",28,100,40],["hideMs",0,5000,250],["showMs",0,5000,400],["idleMs",100,10000,1500],["slidePx",0,300,60],["offset",0,400,0],["reserve",0,300,52]])n(k,a,b,c);
 n("xOffset",-400,400,0);n("borderWidth",0,12,1);for(const k of ["radiusTL","radiusTR","radiusBR","radiusBL"])n(k,0,100,x.radius);for(const k of ["borderTop","borderRight","borderBottom","borderLeft"])n(k,0,12,x.borderWidth);n("height",0,180,0);n("edgeMargin",0,60,6);n("buttonPadding",0,30,0);if(!["full","fixed","content"].includes(x.widthMode))x.widthMode="fixed";if(!["start","center","end","space-evenly","space-between","space-around","manual"].includes(x.distribution))x.distribution="space-evenly";n("blur",0,40,0);n("scrollThreshold",0,100,0);
 if(!["left","center","right"].includes(x.align))x.align="center";
 if(!["top","bottom","inline"].includes(x.position))x.position="inline";
 if(!["linear","ease","ease-in","ease-out","ease-in-out"].includes(x.easing))x.easing="ease-in-out";
 const color=(v,f)=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:f;
 for(const k of ["background","darkBackground","borderColor"])x[k]=color(x[k],DEFAULTS.appearance[k]);x.darkBorderColor=color(x.darkBorderColor,x.borderColor);n("darkBackgroundOpacity",0,1,x.backgroundOpacity);
 const buttons=catalog(settings);for(const overrides of [p.buttonOverrides,config.button_overrides])for(const [k,v] of Object.entries(overrides||{}))if(buttons[k])buttons[k]={...buttons[k],...v};
 x.items=(Array.isArray(x.buttons)?x.buttons:[]).filter(k=>typeof k==="string"&&buttons[k]).map(k=>({key:k,...buttons[k]}));if(x.distribution==="manual")x.items=x.items.map((b,i,a)=>({...b,anchorPercent:typeof b.anchorPercent==="number"?b.anchorPercent:100*(i+.5)/a.length}));
 return x;
}
function safeButton(b,states,opts,i) {
 const {key,activeColor,inactiveColor,activeState,doorEntity,spinWhenActive,entityRegistryId,doorRegistryId,visibleWhen,iconSize,iconColor,buttonWeight,spaceBefore,spaceAfter,offsetX,offsetY,anchorPercent,...raw}=b;
 const out={tap_action:{action:"none"},hold_action:{action:"none"},double_tap_action:{action:"none"},show_name:opts.showLabels,show_icon:true,force_icon:true,show_background:opts.buttonBackground,state_background:false,...raw,css_class:"fnb-item-"+i,fill_width:true};
 const exists=typeof raw.entity==="string"&&!!states[raw.entity]&&!["unknown","unavailable"].includes(states[raw.entity].state);
 if(!exists&&(raw.entity||entityRegistryId)){delete out.entity;for(const k of ["tap_action","hold_action","double_tap_action"])if(out[k]&&!["navigate","url","none"].includes(out[k].action))out[k]={action:"none"};out.icon=out.icon||"mdi:alert-circle-outline";}
 return out;
}

const clone=x=>JSON.parse(JSON.stringify(x));
const hexRGBA=(hex,a)=>'rgba('+[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(',')+','+a+')';
const NONE={action:"none"};
const registry=new Map();
const identityCache=new WeakMap();
function bindIdentity(b,entries){
 const copy={...b};
 if(b.visibleWhen?.registryId){const e=entries?.find(x=>x.id===b.visibleWhen.registryId);copy.visibleWhen={...b.visibleWhen,entity:e?.entity_id};}
 for(const [stable,mutable] of [["entityRegistryId","entity"],["doorRegistryId","doorEntity"]])if(b[stable]){const e=entries?.find(x=>x.id===b[stable]);copy[mutable]=e?.entity_id;}
 if(b.entityRegistryId&&copy.entity&&b.entity&&copy.entity!==b.entity){for(const k of ["tap_action","hold_action","double_tap_action"]){const a=b[k];if(!a?.target)continue;const old=a.target.entity_id;const next=Array.isArray(old)?old.map(x=>x===b.entity?copy.entity:x):old===b.entity?copy.entity:old;copy[k]={...a,target:{...a.target,entity_id:next}};}}
 return copy;
}
async function registryEntries(hass){
 const key=hass.connection||hass;const old=identityCache.get(key);if(old&&Date.now()-old.time<30000)return old.promise;
 const promise=hass.callWS({type:"config/entity_registry/list"}).then(x=>Array.isArray(x)?x:[]).catch(()=>[]);
 identityCache.set(key,{time:Date.now(),promise});return promise;
}
function settingsStore(path){
 if(registry.has(path))return registry.get(path);
 let hass, timer, pending=false, settings={}, subscribers=new Set(), error="";
 async function refresh(){
  if(pending||!hass||!subscribers.size)return;
  pending=true;
  try{
   const d=await hass.callWS({type:"lovelace/config",url_path:path});
   const cards=findSettingsCards(d);
   if(cards.length!==1)throw Error("Expected exactly one floating-nav-settings card");
   const next=cards[0].settings||{};
   if(JSON.stringify(next)!==JSON.stringify(settings)||error){settings=next;error="";subscribers.forEach(fn=>fn(settings,error));}
  }catch(e){const msg=String(e.message||e);if(msg!==error){error=msg;subscribers.forEach(fn=>fn(settings,error));}}
  finally{pending=false;}
 }
 const store={setHass(h){hass=h;},subscribe(fn){subscribers.add(fn);fn(settings,error);if(!timer)timer=setInterval(refresh,30000);refresh();return()=>{subscribers.delete(fn);if(!subscribers.size){clearInterval(timer);timer=null;}}},refresh};
 registry.set(path,store);return store;
}

const watchers=new Set(), roots=new Map(), scrollPositions=new WeakMap(), handledEvents=new WeakSet();
let discoveryTimer=null;
function rootChain(el){
 const found=new Set([window,document]);let n=el;
 while(n){const root=n.getRootNode?.();if(root)found.add(root);n=n.assignedSlot||n.parentNode||(n instanceof ShadowRoot?n.host:null);}
 return found;
}
function dashboardRoot(w){let n=w;while(n){if(n.localName==="hui-root"||n.localName==="hui-view")return n;n=n.assignedSlot||n.parentNode||(n instanceof ShadowRoot?n.host:null);}return null;}
function discover(w){
 const found=rootChain(w),dashboard=dashboardRoot(w);
 if(dashboard){const seen=new Set();function visit(node){if(!node||seen.has(node))return;seen.add(node);if(node===w||node.localName==="ha-dialog"||node.localName==="ha-more-info-dialog"||node.getAttribute?.("role")==="dialog")return;if(node.shadowRoot){found.add(node.shadowRoot);visit(node.shadowRoot);}for(const child of node.children||[])visit(child);}visit(dashboard);}
 return found;
}
function syncRoots(w){const next=discover(w),old=w._roots||new Set();for(const root of old)if(!next.has(root))releaseRoot(root);for(const root of next)if(!old.has(root)){const count=roots.get(root)||0;if(!count)root.addEventListener("scroll",scrolled,{capture:true,passive:true});roots.set(root,count+1);}w._roots=next;}
function releaseRoot(root){const count=(roots.get(root)||1)-1;if(!count){root.removeEventListener("scroll",scrolled,true);roots.delete(root);}else roots.set(root,count);}
function scrolled(e){
 if(handledEvents.has(e))return;handledEvents.add(e);
 const path=e.composedPath?.()||[e.target];if(path.some(n=>n?.localName==="ha-dialog"||n?.localName==="ha-more-info-dialog"||n?.getAttribute?.("role")==="dialog"||watchers.has(n)||n?.localName==="floating-nav-settings"))return;
 const target=(e.target===document?document.scrollingElement:e.target)||window;
 const y=target===window?window.scrollY:target.scrollTop;if(!Number.isFinite(y))return;
 const old=scrollPositions.get(target);scrollPositions.set(target,y);const delta=scrollDelta(old??0,y);if(!delta)return;
 for(const w of watchers){if(!w.isConnected)continue;const dashboard=dashboardRoot(w);if(dashboard&&target!==window&&target!==document.scrollingElement&&!path.includes(dashboard)&&!w._roots?.has(target.getRootNode?.()))continue;w.onScroll(delta);}
}
function register(w){if(watchers.has(w))return;watchers.add(w);syncRoots(w);if(!discoveryTimer)discoveryTimer=setInterval(()=>{for(const bar of watchers)if(bar.isConnected)syncRoots(bar);},1000);}
function unregister(w){watchers.delete(w);for(const root of w._roots||[])releaseRoot(root);w._roots=null;if(!watchers.size&&discoveryTimer!==null){clearInterval(discoveryTimer);discoveryTimer=null;}}
class FloatingNavBar extends HTMLElement{
 constructor(){
  super();this.attachShadow({mode:"open"});this._settings={};this._signature="";this._hidden=false;this.visibilityController=new VisibilityController(v=>{this._hidden=v;this.paint();});
  this.shadowRoot.innerHTML='<style>:host{display:block;min-width:0} .bar{box-sizing:border-box;display:block;min-width:0;pointer-events:auto;isolation:isolate;overflow:visible} .bar.fixed{position:fixed;left:50%;width:calc(100% - 12px);z-index:10} .bar.inline{position:relative;width:100%;margin-inline:auto} .bar[inert]{pointer-events:none} .message{font-size:12px;color:var(--secondary-text-color);padding:4px} @media(prefers-reduced-motion:reduce){.bar{transition:none!important;transform:var(--base-transform)!important}}</style><div class="bar"><div class="message">Loading navigation…</div></div>';
  this.bar=this.shadowRoot.querySelector(".bar");
 }
 setConfig(c){this.config={...c};this._signature="";this._settings={};if(this.isConnected)this.bind();this.update();}
 set hass(h){this._hass=h;this.store?.setHass(h);if(this.child)this.child.hass=h;if(this.isConnected&&!this.unsubscribe)this.bind();this.update();}
 getCardSize(){return 1;}
 getGridOptions(){return {columns:12,rows:"auto",min_columns:3,min_rows:1};}
 connectedCallback(){this.bind();register(this);this._resize=()=>this.update();window.addEventListener("resize",this._resize,{passive:true});this.update();}
 disconnectedCallback(){window.removeEventListener("resize",this._resize);unregister(this);this.unsubscribe?.();this.unsubscribe=null;this.visibilityController.dispose();this._hidden=false;this._run=(this._run||0)+1;this._serial=(this._serial||0)+1;}
 bind(){if(!this.config||!this._hass)return;this.unsubscribe?.();this.store=settingsStore(this.config.settings_dashboard||"floating-nav-settings");this.store.setHass(this._hass);this.unsubscribe=this.store.subscribe((s,e)=>{this._settings=s;this._error=e;this.update();});}
 get editing(){return this.config?.preview===true||this._editMode===true;}
 set editMode(v){this._editMode=v;this.visibilityController.reset();this.update();}
 onScroll(delta){if(!this.isConnected||this.bar.matches(":focus-within"))return;this.visibilityController.scroll(delta);}
 setHidden(v){this.visibilityController.show(v);}
 paint(){
  const o=this.opts;if(!o)return;
  const visible=o.visible!==false&&!o.missing;this.style.display=visible||this.editing?"block":"none";
  const fixed=o.position!=="inline"&&!this.editing,hidden=this._hidden&&fixed&&scrollMode(o)!=="always";
  const b=this.bar;b.className="bar "+(fixed?"fixed":"inline");b.style.maxWidth=o.widthMode==="full"?"none":o.width+"px";b.style.width=o.widthMode==="content"?"max-content":fixed?"calc(100% - "+(2*o.edgeMargin)+"px)":"100%";b.style.maxWidth=o.widthMode==="full"?"100%":o.width+"px";b.style.height=o.height?o.height+"px":"";
  b.style.top=fixed&&o.position==="top"?o.offset+"px":"";
  b.style.bottom=fixed&&o.position==="bottom"?"calc("+o.offset+"px + env(safe-area-inset-bottom, 0px))":"";
  const align=o.align||"center",base=align==="left"?"0%":align==="right"?"-100%":"-50%";
  b.style.left=fixed?"calc("+(align==="left"?o.edgeMargin+"px":align==="right"?"100% - "+o.edgeMargin+"px":"50%")+" + "+o.xOffset+"px)":"";
  b.style.marginInline=fixed?"":align==="left"?"0 auto":align==="right"?"auto 0":"auto";
  b.style.setProperty("--base-transform",fixed?"translateX("+base+")":"none");
  const slide=hidden?(o.position==="top"?-o.slidePx:o.slidePx):0;
  b.style.transform=fixed?"translate("+base+", "+slide+"px)":"none";
  b.style.opacity=String(hidden?o.hiddenOpacity:o.opacity);
  b.style.transition="opacity "+(hidden?o.hideMs:o.showMs)+"ms "+o.easing+", transform "+(hidden?o.hideMs:o.showMs)+"ms "+o.easing;
  b.inert=!!hidden;b.style.pointerEvents=hidden?"none":"auto";b.setAttribute("aria-hidden",String(hidden));
  const dark=matchMedia("(prefers-color-scheme: dark)").matches;b.style.borderStyle="solid";b.style.borderColor=dark?o.darkBorderColor:o.borderColor;b.style.borderWidth=[o.borderTop,o.borderRight,o.borderBottom,o.borderLeft].map(v=>v+"px").join(" ");b.style.backdropFilter=o.blur?"blur("+o.blur+"px)":"";b.style.borderRadius=[o.radiusTL,o.radiusTR,o.radiusBR,o.radiusBL].map(v=>v+"px").join(" ");b.style.padding=o.padding+"px";
  b.style.background=hexRGBA(matchMedia("(prefers-color-scheme: dark)").matches?o.darkBackground:o.background,dark?o.darkBackgroundOpacity:o.backgroundOpacity);
  this.style.minHeight=fixed?o.reserve+"px":"0";
 }
 async update(){
  if(!this.config||!this._hass||!this.isConnected)return;
  this.opts=resolve(this._settings,this.config,window.innerWidth);this.visibilityController.configure(this.opts,this.editing);this.paint();
  const o=this.opts,states=this._hass.states||{};
  const run=this._run=(this._run||0)+1;
  const needsRegistry=o.items.some(b=>b.entityRegistryId||b.doorRegistryId||b.visibleWhen?.registryId);
  const entries=needsRegistry?await registryEntries(this._hass):[];
  if(run!==this._run||!this.isConnected)return;
  const items=o.items.map(b=>bindIdentity(b,entries)).filter(b=>!b.visibleWhen||!!b.visibleWhen.entity&&states[b.visibleWhen.entity]?.state===b.visibleWhen.state);
  const sub=items.map((x,i)=>safeButton(x,states,o,i));
  // Keep CSS templates free of unsafe entity dereferences and user-supplied code.
  const rules=items.map((b,i)=>{
   const sel=".fnb-item-"+i,st=states[b.entity]?.state;
   const valid=c=>typeof c==="string"&&/^#[0-9a-f]{6}$/i.test(c);
   const c=(st===b.activeState?b.activeColor:b.inactiveColor)||b.iconColor;
   return sel+" {"+placementCSS(b,o.distribution==="manual")+"}"+(Number.isFinite(b.buttonWeight)?sel+" {flex:"+Math.max(.2,Math.min(8,b.buttonWeight))+"!important;}":"")+(valid(c)&&(b.iconColor||st&&!["unavailable","unknown"].includes(st))?sel+" ha-icon {color:"+c+" !important;}":"")+(Number.isFinite(b.iconSize)?sel+" ha-icon {--mdc-icon-size:"+Math.max(12,Math.min(64,b.iconSize))+"px!important;}":"")+(b.spinWhenActive&&st===b.activeState?sel+" ha-icon {animation:fnb-spin 3s linear infinite;}":"")+
    (b.doorEntity&&states[b.doorEntity]?.state==="on"?sel+" {background-color:#efc340 !important;}":"");
  }).join("\n");
  if(!sub.length){this.child=null;this._signature="";const msg=document.createElement("div");msg.className="message";msg.textContent=o.missing?"Navigation bar not found":"No visible buttons";this.bar.replaceChildren(msg);return;}
  const bubble={type:"custom:bubble-card",card_type:"sub-buttons",hide_main_background:true,footer_mode:false,card_layout:"normal",sub_button:{main:[],bottom:[{group:sub,buttons_layout:"inline",justify_content:({start:"start",center:"center",end:"end",manual:"start"})[o.distribution]||"fill"}]},styles:"@keyframes fnb-spin{to{transform:rotate(360deg)}} @media(prefers-reduced-motion:reduce){.bubble-sub-button ha-icon{animation:none!important}} .bubble-sub-button {min-width:0!important;padding-inline:"+o.buttonPadding+"px!important;min-height:"+o.buttonHeight+"px!important;} .bubble-sub-button ha-icon {--mdc-icon-size:"+o.iconSize+"px!important;} .bubble-sub-button-container {position:relative;justify-content:"+(o.distribution==="manual"?"start":o.distribution)+"!important;min-height:"+o.buttonHeight+"px;gap:"+o.gap+"px!important;}\n"+rules};
  const sig=JSON.stringify(bubble);
  if(sig===this._signature&&this.child){this.title=this._error?"Global settings unavailable; using last known settings: "+this._error:"Floating Nav Bar "+VERSION;return;}
  const serial=this._serial=(this._serial||0)+1;
  try{
   const helpers=await window.loadCardHelpers();
   if(serial!==this._serial||run!==this._run||!this.isConnected)return;
   // Reuse existing child on state-only color or configuration updates.
   if(!this.child){this.child=helpers.createCardElement(bubble);this.bar.replaceChildren(this.child);}
   else this.child.setConfig(bubble);
   this.child.hass=this._hass;this._signature=sig;
   this.title=this._error?"Global settings unavailable; using last known settings: "+this._error:"Floating Nav Bar "+VERSION;
  }catch(e){if(serial!==this._serial)return;this._signature="";this.child=null;const msg=document.createElement("div");msg.className="message";msg.textContent="Floating Nav Bar: "+(e.message||e);this.bar.replaceChildren(msg);}
 }
 static getStubConfig(){return {profile:"top"};}
}
const FIELD_GROUPS={
 appearance:[["width","Max width (px)"],["opacity","Visible opacity (0–1)"],["hiddenOpacity","Hidden opacity (0–1)"],["backgroundOpacity","Background opacity (0–1)"],["background","Light background"],["darkBackground","Dark background"],["borderColor","Border color"],["radius","Corner radius (px)"],["padding","Padding (px)"],["gap","Button gap (px)"],["iconSize","Icon size (px)"],["buttonHeight","Button height (px)"],["showLabels","Show labels"],["buttonBackground","Button backgrounds"],["align","Horizontal alignment"],["xOffset","Horizontal offset (px)"]],
 motion:[["scrollMode","Scroll visibility behavior"],["hideMs","Hide duration (ms)"],["showMs","Return duration (ms)"],["idleMs","Idle delay (ms)"],["slidePx","Slide distance (px)"],["easing","Easing"]]
};

class FloatingNavSettings extends HTMLElement{
 constructor(){super();this.attachShadow({mode:"open"});this._tab="bars";this._status="";}
 setConfig(c){this.config=clone(c);if(!this._dirty){this.baseline=clone(c.settings||{});this.draft=migrateSettings(this.baseline);this.render();}}
 set hass(h){const first=!this._hass;this._hass=h;if(first&&this.config)this.render();else this.status();}
 connectedCallback(){if(this.config)this.render();}
 disconnectedCallback(){this._previewObserver?.disconnect();this._previewObserver=null;}
 get path(){return this.config?.settings_dashboard||decodeURIComponent(location.pathname.split("/").filter(Boolean)[0]||"floating-nav-settings");}
 getCardSize(){return 10;}
 getGridOptions(){return {columns:12,rows:"auto",min_columns:6,min_rows:3};}
 static getStubConfig(){return {settings:{}};}
 static getConfigElement(){return document.createElement("floating-nav-settings-editor");}
 dirty(){this._dirty=true;this._status="Unsaved changes";this.status();}
 status(){if(this.statusEl)this.statusEl.textContent=this._status||"All changes saved";if(this.saveBtn)this.saveBtn.disabled=!!this._saving||!!this._binding||!this._dirty||!this._hass;}
 async save(){
  if(this._saving||this._binding||!this._dirty||!this._hass)return;
  this._saving=true;this._status="Saving…";this.status();
  try{
   const path=this.path,hass=this._hass,draft=clone(this.draft);
   const dashboard=await hass.callWS({type:"lovelace/config",url_path:path});
   const next=applySettingsSave(dashboard,this.baseline,draft);
   await hass.callWS({type:"lovelace/config/save",url_path:path,config:next});
   const verified=await hass.callWS({type:"lovelace/config",url_path:path});
   if(JSON.stringify(findSettingsCards(verified)[0]?.settings)!==JSON.stringify(draft))throw Error("Save could not be verified; reload before retrying.");
   this.baseline=draft;this.config.settings=clone(draft);this._dirty=JSON.stringify(this.draft)!==JSON.stringify(draft);
   this._status=this._dirty?"Saved previous changes; newer edits unsaved":"Saved and verified";
   registry.get(path)?.refresh();
  }catch(e){this._status="Save failed: "+(e.message||e);}
  finally{this._saving=false;this.status();}
 }
 async reload(){
  if(this._dirty&&!window.confirm("Discard unsaved changes?"))return;
  try{const d=await this._hass.callWS({type:"lovelace/config",url_path:this.path});const cards=findSettingsCards(d);if(cards.length!==1)throw Error("Expected exactly one settings card");this.baseline=clone(cards[0].settings||{});this.draft=migrateSettings(this.baseline);this.config.settings=clone(this.baseline);this._dirty=false;this._status="Reloaded saved settings";this.render();}
  catch(e){this._status="Reload failed: "+(e.message||e);this.status();}
 }
 render(){
  if(!this.draft)return;
  const root=this.shadowRoot;this._previewObserver?.disconnect();this._previewObserver=null;const scope=this._tab+":"+ (this._tab==="bars"?this._selected||"":this._tab==="buttons"?this._button||"":this._globalScope||"");this._sectionStates??=new Map();if(this._renderedScope!==undefined){const old=new Map();for(const d of root.querySelectorAll("details[data-section-key]"))old.set(d.dataset.sectionKey,d.open);this._sectionStates.set(this._renderedScope,old);}this._renderedScope=scope;const prior=this._sectionStates.get(scope);root.replaceChildren();
  const el=(tag,parent,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;parent?.append(n);return n;};
  el("style",root,":host{display:block}ha-card{padding:18px}h2,h3{margin:0 0 8px}p{margin:6px 0 12px;color:var(--secondary-text-color)}.row{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:8px 0}.grow{flex:1}.block{border:1px solid var(--divider-color);border-radius:12px;padding:14px;margin:12px 0}.tab,button{font:inherit;border:1px solid var(--divider-color);border-radius:8px;padding:8px 12px;background:var(--secondary-background-color);color:var(--primary-text-color);cursor:pointer}button.active,.primary{background:var(--primary-color);color:var(--text-primary-color,#fff)}button:disabled{opacity:.45;cursor:default}label{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:9px 0}input:not([type=checkbox]),select,textarea{box-sizing:border-box;max-width:60%;min-width:0;padding:7px;border:1px solid var(--divider-color);border-radius:6px;color:var(--primary-text-color);background:var(--card-background-color);font:inherit}input[type=range]{padding:0;flex:1}textarea{max-width:100%;width:100%}details{margin:8px 0}summary{cursor:pointer;font-weight:600;padding:6px 0}.preview{display:flex;align-items:center;justify-content:space-evenly;flex-wrap:nowrap;overflow:hidden;margin:12px auto;box-sizing:border-box}.preview-item{display:flex;align-items:center;justify-content:center;flex-direction:column;min-width:0;text-align:center;font-size:11px}.muted{color:var(--secondary-text-color);font-size:12px}.status{white-space:pre-wrap;font-size:13px}.danger{color:var(--error-color)}@media(max-width:480px){ha-card{padding:12px}label{flex-wrap:wrap}input:not([type=checkbox]),select{max-width:100%}}");
  el("style",root,".preview-dock{position:sticky;top:0;z-index:5;background:var(--card-background-color);padding:6px 0}.preview-dock.pinned{position:fixed;top:auto;bottom:calc(8px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);width:min(90vw,620px);padding:10px;border:1px solid var(--divider-color);border-radius:12px;box-shadow:0 4px 20px #0005;z-index:20}");const card=el("ha-card",root),head=el("div",card,undefined,"row");el("h2",head,"Floating Nav Bar");el("span",head,"v"+VERSION,"muted");
  el("p",card,"Navigation Management Center — configure, preview and save without dashboard edit mode.");
  const tabs=el("div",card,undefined,"row");
  const button=(p,t,fn,cls)=>{const b=el("button",p,t,cls);b.type="button";b.onclick=fn;return b;};
  for(const [id,name] of [["bars","Nav Bars"],["buttons","Buttons"],["global","Global defaults"],["advanced","Backup & restore"]])button(tabs,name,()=>{this._tab=id;this.render();},this._tab===id?"active":"");
  const dock=el("div",card,undefined,"preview-dock");if(["bars","global"].includes(this._tab)){const pin=el("button",dock,this._pinned?"Unpin preview":"Pin floating preview");pin.type="button";pin.onclick=()=>{this._pinned=!this._pinned;this.render();};if(this._pinned)dock.classList.add("pinned");}const body=el("div",card);
  const row=p=>el("div",p,undefined,"row");
  const block=(p,title)=>{const d=el("details",p,undefined,"block");const parent=p.closest?.("details[data-section-key]");const prefix=(parent?.dataset.sectionKey||"root")+"/"+title;const count=[...p.children].filter(n=>n.dataset?.sectionKey?.startsWith(prefix+"#")).length;d.dataset.sectionKey=prefix+"#"+count;el("summary",d,title);return d;};
  const field=(p,title,val,fn,choices,range,transient=false)=>{
   const l=el("label",p);el("span",l,title);
   let i=el(choices?"select":"input",l);
   if(choices){for(const [v,t] of choices.map(x=>Array.isArray(x)?x:[x,x])){const o=el("option",i,t);o.value=v;}i.value=val??"";}
   else{i.type=typeof val==="boolean"?"checkbox":range?"range":typeof val==="number"?"number":"text";if(i.type==="checkbox")i.checked=val;else i.value=val??"";if(i.type==="number")i.step="any";if(range){i.min=range[0];i.max=range[1];i.step=range[2];const out=el("span",l,String(val),"muted");i.oninput=()=>{out.textContent=i.value;fn(Number(i.value));this.dirty();this.drawPreview();};}}
   i.onchange=()=>{fn(i.type==="checkbox"?i.checked:i.type==="number"||i.type==="range"?Number(i.value):i.value);if(!transient)this.dirty();this.drawPreview();};return i;
  };
  const choice=(k)=>k==="align"?["left","center","right"]:k==="easing"?["linear","ease","ease-in","ease-out","ease-in-out"]:k==="position"?["top","bottom","inline"]:k==="widthMode"?["fixed","full","content"]:k==="distribution"?["start","center","end","space-evenly","space-between","space-around",["manual","Manual percentage placement"]]:k==="scrollMode"?[["always","Always visible"],["idle","Hide while scrolling"],["direction","Hide down, show up"]]:undefined;
  const range=k=>/opacity/i.test(k)?[0,1,.01]:k==="hideMs"||k==="showMs"?[0,5000,50]:k==="idleMs"?[100,10000,100]:k==="slidePx"?[0,300,5]:k==="gap"?[0,40,1]:k==="radius"?[0,80,1]:k==="padding"?[0,32,1]:k==="iconSize"?[12,64,1]:k==="anchorPercent"?[0,100,1]:k==="offsetX"?[-100,100,1]:k==="offsetY"?[-50,50,1]:k==="spaceBefore"||k==="spaceAfter"?[0,160,1]:undefined;
  const extraFields=[["widthMode","Width mode"],["height","Bar height (0 = automatic)"],["edgeMargin","Screen edge margin"],["distribution","Button distribution"],["buttonPadding","Button padding"],["radiusTL","Top left radius"],["radiusTR","Top right radius"],["radiusBR","Bottom right radius"],["radiusBL","Bottom left radius"],["borderTop","Top border"],["borderRight","Right border"],["borderBottom","Bottom border"],["borderLeft","Left border"],["darkBorderColor","Dark border color"],["darkBackgroundOpacity","Dark background opacity"]];const visualFields=[...FIELD_GROUPS.appearance,...extraFields,["borderWidth","Border thickness (px)"],["blur","Background blur (px)"],...FIELD_GROUPS.motion,["scrollThreshold","Scroll sensitivity threshold (px)"]];
  const baseFields={...DEFAULTS.appearance,...DEFAULTS.motion,scrollMode:"idle",borderWidth:1,blur:0,scrollThreshold:0,widthMode:"fixed",height:0,edgeMargin:6,distribution:"space-evenly",buttonPadding:0,radiusTL:24,radiusTR:24,radiusBR:24,radiusBL:24,borderTop:1,borderRight:1,borderBottom:1,borderLeft:1,darkBorderColor:"#610000",darkBackgroundOpacity:.92};
  const overrideFields=(p,target,inherited,fields)=>{
   for(const [k,label] of fields){
    const r=row(p);const inherit=button(r,(Object.hasOwn(target,k)||(k==="scrollMode"&&Object.hasOwn(target,"hideOnScroll")))?"Use shared setting":"Customize",()=>{if(Object.hasOwn(target,k)||(k==="scrollMode"&&Object.hasOwn(target,"hideOnScroll"))){delete target[k];if(k==="scrollMode")delete target.hideOnScroll;}else target[k]=inherited[k]??baseFields[k];this.dirty();refreshInheritance();this.drawPreview();});inherit.title="Customize this value here, or use the shared default: "+label;
    const val=k==="scrollMode"?target.scrollMode??(Object.hasOwn(target,"hideOnScroll")?(target.hideOnScroll?"idle":"always"):inherited.scrollMode??(inherited.hideOnScroll===false?"always":"idle")):target[k]??inherited[k]??baseFields[k];const holder=el("div",r,undefined,"grow");const input=field(holder,label,val,v=>{target[k]=v;if(k==="scrollMode")delete target.hideOnScroll;},choice(k),range(k));const refreshInheritance=()=>{const custom=Object.hasOwn(target,k)||(k==="scrollMode"&&Object.hasOwn(target,"hideOnScroll"));inherit.textContent=custom?"Use shared setting":"Customize";input.disabled=!custom;const effective=target[k]??(k==="scrollMode"&&Object.hasOwn(target,"hideOnScroll")?(target.hideOnScroll?"idle":"always"):inherited[k]??baseFields[k]);if(input.type==="checkbox")input.checked=!!effective;else input.value=effective??"";if(input.type==="range"&&input.nextElementSibling)input.nextElementSibling.textContent=input.value;};refreshInheritance();
   }
  };
  const catalogNow=()=>catalog(this.draft);
  const barIds=Object.keys(this.draft.bars);
  if(!barIds.includes(this._selected))this._selected=barIds[0];
  if(this._tab==="bars"){
   const top=row(body);el("h3",top,"Navigation bars","grow");button(top,"+ Create bar",()=>{const id=newId();this.draft.bars[id]={name:"New navigation bar",position:"inline",reserve:0,buttons:[],screens:{}};this._selected=id;this.dirty();this.render();},"primary");
   if(barIds.length)field(body,"Select a bar",this._selected,v=>{this._selected=v;this.render();},barIds.map(id=>[id,this.draft.bars[id].name||id]),undefined,true);
   const b=this.draft.bars[this._selected];
   if(b){
    const id=this._selected;
    field(body,"Name",b.name||id,v=>{b.name=v;});
    const actions=row(body);button(actions,"Duplicate",()=>{const key=newId();this.draft.bars[key]={...clone(b),name:(b.name||id)+" copy"};this._selected=key;this.dirty();this.render();});
    button(actions,"Copy card YAML",async()=>{const yaml="type: custom:floating-nav-bar\nbar_id: "+id+"\nsettings_dashboard: "+this.path+"\n";try{await navigator.clipboard.writeText(yaml);this._status="Card YAML copied";}catch{window.prompt("Copy this card YAML",yaml);this._status="Card YAML shown";}this.status();});
    button(actions,"Delete",()=>{if(!window.confirm("Delete this bar? Existing cards referencing it will no longer render."))return;delete this.draft.bars[id];this._selected=null;this.dirty();this.render();},"danger");
    const preview=row(body);field(preview,"Preview screen",this._previewScreen||"mobile",v=>{this._previewScreen=v;this.drawPreview();},["mobile","tablet","desktop"],undefined,true);button(preview,"Test hide / return",()=>{this._simulate=true;this.drawPreview();});this.preview=el("div",dock);
    const p=block(body,"Position & layout");p.open=true;for(const [key,label] of [["position","Position"],["offset","Vertical offset (px)"],["reserve","Reserved space (px)"]])field(p,label,b[key]??(key==="position"?"inline":0),v=>b[key]=v,choice(key));field(p,"Visible",b.visible!==false,v=>b.visible=v);
    const buttons=block(body,"Buttons & order");buttons.open=true;b.buttons??=[];
    for(let i=0;i<b.buttons.length;i++){const key=b.buttons[i],r=row(buttons);el("span",r,catalogNow()[key]?.name||key,"grow");button(r,"↑",()=>{if(i){[b.buttons[i-1],b.buttons[i]]=[b.buttons[i],b.buttons[i-1]];this.dirty();this.render();}}).disabled=i===0;button(r,"↓",()=>{if(i<b.buttons.length-1){[b.buttons[i+1],b.buttons[i]]=[b.buttons[i],b.buttons[i+1]];this.dirty();this.render();}}).disabled=i===b.buttons.length-1;button(r,"Remove",()=>{b.buttons.splice(i,1);this.dirty();this.render();});}
    const add=row(buttons),sel=el("select",add);for(const [key,value] of Object.entries(catalogNow())){const opt=el("option",sel,value.name||key);opt.value=key;}button(add,"Add button",()=>{if(sel.value){b.buttons.push(sel.value);this.dirty();this.render();}}).disabled=!sel.options.length;
    const perButton=block(body,"Individual button placement & appearance");el("p",perButton,"Adjust spacing before or after each button, or nudge it horizontally or vertically. For exact placement, select Manual percentage placement in Appearance and set each button’s horizontal percentage. Avoid overlapping touch targets.");
    for(const key of new Set(b.buttons)){const shared=catalogNow()[key];if(!shared)continue;const d=block(perButton,shared.name||key);const o=(b.buttonOverrides??={})[key]??={};overrideFields(d,o,{...shared,icon:shared.icon||"mdi:gesture-tap",name:shared.name||key,show_name:shared.show_name??this.draft.appearance.showLabels??false,iconSize:shared.iconSize??this.draft.appearance.iconSize??23,iconColor:shared.iconColor||"",show_background:shared.show_background??true,buttonWeight:shared.buttonWeight??1,spaceBefore:shared.spaceBefore??0,spaceAfter:shared.spaceAfter??0,offsetX:shared.offsetX??0,offsetY:shared.offsetY??0,anchorPercent:shared.anchorPercent??100*(b.buttons.indexOf(key)+.5)/b.buttons.length},[["name","Label"],["icon","Icon"],["show_name","Show label"],["iconSize","Icon size"],["iconColor","Icon color"],["show_background","Button background"],["buttonWeight","Relative button width"],["spaceBefore","Space before (px)"],["spaceAfter","Space after (px)"],["offsetX","Horizontal adjustment (px)"],["offsetY","Vertical adjustment (px)"],["anchorPercent","Manual horizontal position (%)"]]);const t=el("textarea",d);t.rows=3;t.value=JSON.stringify(o,null,2);button(d,"Apply override JSON",()=>{try{const v=JSON.parse(t.value);if(!v||typeof v!=="object"||Array.isArray(v))throw Error("Override object required");if(["entity","entityRegistryId","doorEntity","doorRegistryId","tap_action","hold_action","double_tap_action"].some(k=>Object.hasOwn(v,k)))throw Error("Entity bindings and actions belong in the shared catalog.");b.buttonOverrides[key]=v;this.dirty();this.render();}catch(e){this._status=e.message;this.status();}});}
    const visual=block(body,"Appearance & animation overrides");overrideFields(visual,b,{...baseFields,...this.draft.appearance,...this.draft.motion},visualFields);
    const screens=block(body,"Screen-specific visibility and behavior");screens.open=true;b.screens??={};
    for(const screen of ["mobile","tablet","desktop"]){const d=block(screens,screen[0].toUpperCase()+screen.slice(1));const t=b.screens[screen]??={};field(d,"Visible",t.visible??b.visible??true,v=>t.visible=v);const order=field(d,"Button IDs (comma separated)",(t.buttons||b.buttons||[]).join(", "),v=>t.buttons=v.split(",").map(x=>x.trim()).filter(Boolean));order.title=Object.keys(catalogNow()).join(", ");button(d,"Inherit button order",()=>{delete t.buttons;this.dirty();this.render();});overrideFields(d,t,{...baseFields,...this.draft.appearance,...this.draft.motion,...this.draft.screenDefaults?.[screen],...b,position:b.position||"inline",offset:b.offset??0,reserve:b.reserve??0},[["position","Position"],["offset","Vertical offset (px)"],["reserve","Reserved space (px)"],...visualFields]);button(d,"Reset screen overrides",()=>{delete b.screens[screen];this.dirty();this.render();});}
    this.drawPreview();
   }else el("p",body,"Create a navigation bar to begin.");
  }else if(this._tab==="buttons"){
   const top=row(body);el("h3",top,"Shared button catalog","grow");
   button(top,"+ New button",()=>{const id=newId();this.draft.buttons[id]={name:"New button",icon:"mdi:gesture-tap",tap_action:{action:"none"}};this._button=id;this.dirty();this.render();},"primary");
   const cats=catalogNow(),keys=Object.keys(cats);if(!keys.includes(this._button))this._button=keys[0];
   if(keys.length){field(body,"Select button",this._button,v=>{this._button=v;this.render();},keys.map(k=>[k,cats[k].name||k]),undefined,true);const id=this._button,cur=cats[id];const write=(k,v)=>{this.draft.buttons[id]??={};this.draft.buttons[id][k]=v;};
    field(body,"Label",cur.name||"",v=>write("name",v));field(body,"Icon (mdi:…)",cur.icon||"",v=>write("icon",v));field(body,"Show label",cur.show_name??false,v=>write("show_name",v));
    const entity=field(body,"Entity ID",cur.entity||"",async v=>{write("entity",v);write("entityRegistryId",v?"unresolved":"");if(v&&this._hass){this._binding=(this._binding||0)+1;this.status();const draft=this.draft;try{const entries=await registryEntries(this._hass);const match=entries.find(e=>e.entity_id===v&&e.id);if(this.draft===draft&&draft.buttons[id]?.entity===v){if(match){write("entityRegistryId",match.id);this.dirty();}else{this._status="Entity registry binding unavailable; device actions disabled until resolved.";this.status();}}}finally{this._binding--;this.status();}}});
    const dl=el("datalist",body);dl.id="fnb-entities";for(const key of Object.keys(this._hass?.states||{})){const o=el("option",dl);o.value=key;}entity.setAttribute("list",dl.id);
    field(body,"Stable entity registry ID",cur.entityRegistryId||"",v=>write("entityRegistryId",v));field(body,"Active state",cur.activeState||"on",v=>write("activeState",v));for(const k of ["iconColor","activeColor","inactiveColor"])field(body,k,cur[k]||"",v=>write(k,v));field(body,"Icon size override",cur.iconSize??23,v=>write("iconSize",v));field(body,"Relative button width",cur.buttonWeight??1,v=>write("buttonWeight",v));field(body,"Spin when active",cur.spinWhenActive??false,v=>write("spinWhenActive",v));
    const vis=block(body,"Optional: show button only in a specific state");el("p",vis,"Leave the entity blank to always show this button. Example: show a garage shortcut only while the garage door is open.");field(vis,"Show only when entity",cur.visibleWhen?.entity||"",async v=>{const draft=this.draft;write("visibleWhen",v?{entity:v,state:cur.visibleWhen?.state||"on",registryId:"unresolved"}:null);if(v&&this._hass){this._binding=(this._binding||0)+1;this.status();try{const match=(await registryEntries(this._hass)).find(e=>e.entity_id===v&&e.id);if(this.draft===draft&&draft.buttons[id]?.visibleWhen?.entity===v&&match){write("visibleWhen",{...draft.buttons[id].visibleWhen,registryId:match.id});this.dirty();}}finally{this._binding--;this.status();}}});field(vis,"Required state",cur.visibleWhen?.state||"on",v=>{const current=this.draft.buttons[id]?.visibleWhen||cur.visibleWhen;if(current?.entity)write("visibleWhen",{...current,state:v});});
    const actions=block(body,"Tap, hold & double-tap actions");actions.open=true;
    for(const [k,label] of [["tap_action","Tap"],["hold_action","Hold"],["double_tap_action","Double tap"]]){
     const existing=cur[k]||{action:"none"};const d=block(actions,label);d.open=true;
     field(d,"Action",existing.action||"none",v=>{write(k,{action:v});this.render();},["none","navigate","url","more-info","toggle","perform-action","call-service"]);
     if(existing.action==="navigate")field(d,"Navigation path",existing.navigation_path||"",v=>write(k,{...existing,navigation_path:v}));
     if(existing.action==="url")field(d,"URL",existing.url_path||"",v=>write(k,{...existing,url_path:v}));
     if(["perform-action","call-service"].includes(existing.action)){const key=existing.action==="call-service"?"service":"perform_action";field(d,"Action name",existing[key]||"",v=>write(k,{...existing,[key]:v}));}
     const t=el("textarea",d);t.rows=3;t.value=JSON.stringify(existing,null,2);button(d,"Apply action JSON",()=>{try{const v=JSON.parse(t.value);if(!v||typeof v!=="object"||Array.isArray(v)||typeof v.action!=="string")throw Error("Action object required");write(k,v);this.dirty();this.render();}catch(e){this._status=e.message;this.status();}});
    }
    button(body,"Delete button",()=>{if(!window.confirm("Remove this button from the shared catalog and all bars?"))return;this.draft.buttons[id]=null;for(const b of Object.values(this.draft.bars)){b.buttons=(b.buttons||[]).filter(k=>k!==id);for(const t of Object.values(b.screens||{}))if(Array.isArray(t.buttons))t.buttons=t.buttons.filter(k=>k!==id);}this._button=null;this.dirty();this.render();},"danger");
   }
  }else if(this._tab==="global"){this.preview=el("div",dock);const screens=["all","mobile","tablet","desktop"];const scope=this._globalScope||"all";field(body,"Settings for screen",scope,v=>{this._globalScope=v;if(v!=="all")this._previewScreen=v;this.render();},screens,undefined,true);if(scope!=="all"){const target=this.draft.screenDefaults[scope]??={};const copy=row(body);const select=el("select",copy);for(const k of screens.filter(k=>k!==scope)){const o=el("option",select,k);o.value=k;}button(copy,"Copy settings from selected screen",()=>{const source=select.value;const effective={...baseFields,...this.draft.appearance,...this.draft.motion,...(this.draft.screenDefaults[source]||{})};this.draft.screenDefaults[scope]=clone(effective);this.dirty();this.render();});const section=block(body,"Screen defaults (all bars inherit these unless customized)");section.open=true;overrideFields(section,target,{...baseFields,...this.draft.appearance,...this.draft.motion},visualFields);this.drawPreview();}else{
   for(const [section,fields] of [["appearance",[...FIELD_GROUPS.appearance,...extraFields,["borderWidth","Border thickness (px)"],["blur","Blur (px)"]]],["motion",[...FIELD_GROUPS.motion,["scrollThreshold","Scroll sensitivity (px)"]]]]){const d=block(body,section);d.open=true;for(const [k,label] of fields)field(d,label,this.draft[section][k]??(k==="scrollMode"&&this.draft[section].hideOnScroll===false?"always":baseFields[k]),v=>{this.draft[section][k]=v;if(k==="scrollMode")delete this.draft[section].hideOnScroll;},choice(k),range(k));button(d,"Restore "+section+" defaults",()=>{this.draft[section]={};this.dirty();this.render();});}
   this.drawPreview();}const bp=block(body,"Screen breakpoints");bp.open=true;field(bp,"Mobile maximum (px)",this.draft.breakpoints.mobileMax,v=>this.draft.breakpoints.mobileMax=v);field(bp,"Tablet maximum (px)",this.draft.breakpoints.tabletMax,v=>this.draft.breakpoints.tabletMax=v);
  }else{
   el("p",body,"Back up your bars and buttons, transfer them to another installation, or restore a previous design. Merge adds new designs without replacing existing ones. Restore replaces the draft only; nothing is saved until you select Save changes.");const t=el("textarea",body);t.rows=16;t.value=JSON.stringify(this.draft,null,2);const upload=el("input",body);upload.type="file";upload.accept=".json,application/json";upload.setAttribute("aria-label","Load preset or backup JSON file");upload.onchange=async()=>{try{const file=upload.files?.[0];if(!file)return;const parsed=JSON.parse(await file.text());if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw Error("Settings object required");t.value=JSON.stringify(parsed,null,2);this._status="File loaded. Choose Merge presets or Restore backup.";this.status();}catch(e){this._status="Could not load file: "+e.message;this.status();}};const importSettings=async(merge,persist)=>{try{if(this._saving||this._binding)return;const parsed=JSON.parse(t.value);if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw Error("Settings object required");if(!merge&&!window.confirm("Replace all current bars and settings"+(persist?" and save immediately":" in the draft")+"? Merge is safer if you want to keep existing bars."))return;if(merge)this.draft=mergePresetSettings(this.draft,parsed);else this.draft=migrateSettings(parsed);this.dirty();this.render();if(persist)await this.save();}catch(e){this._status=e.message;this.status();}};button(body,"Restore backup to draft",()=>importSettings(false,false));button(body,"Restore & Save",()=>importSettings(false,true),"primary");button(body,"Merge presets into draft",()=>importSettings(true,false));button(body,"Merge & Save",()=>importSettings(true,true),"primary");button(body,"Download backup",()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(this.draft,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="floating-nav-settings.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});button(body,"Copy settings JSON",async()=>{try{await navigator.clipboard.writeText(JSON.stringify(this.draft,null,2));this._status="Copied settings";}catch{t.select();this._status="Select and copy settings manually";}this.status();});
  }
  const footer=row(card);this.saveBtn=button(footer,"Save changes",()=>this.save(),"primary");button(footer,"Reload / discard",()=>this.reload());this.statusEl=el("div",card,undefined,"status");for(const d of root.querySelectorAll("details[data-section-key]"))if(prior?.has(d.dataset.sectionKey))d.open=prior.get(d.dataset.sectionKey);const clearance=el("div",card);clearance.setAttribute("aria-hidden","true");const resize=()=>{clearance.style.height=previewClearance(dock.getBoundingClientRect().height,this._pinned&&dock.classList.contains("pinned"))+"px";};resize();if(typeof ResizeObserver!=="undefined"){this._previewObserver=new ResizeObserver(resize);this._previewObserver.observe(dock);}this.status();
 }
 drawPreview(){
  if(!this.preview?.isConnected||!this._selected)return;const bp=this.draft.breakpoints||{},screen=this._previewScreen||"mobile";const w=screen==="mobile"?Math.min(390,Number(bp.mobileMax)||767):screen==="tablet"?(Number(bp.mobileMax)||767)+1:Math.max((Number(bp.tabletMax)||1023)+1,(Number(bp.mobileMax)||767)+2);
  const o=resolve(this.draft,{bar_id:this._selected},w);const dark=matchMedia("(prefers-color-scheme:dark)").matches;this.preview.replaceChildren();const note=document.createElement("div");note.className="muted";note.textContent=o.visible===false?"Hidden on this screen":"Preview · "+o.position+" · "+o.items.length+" buttons";this.preview.append(note);if(o.visible===false)return;
  const bar=document.createElement("div");bar.className="preview";bar.style.cssText="width:"+(o.widthMode==="content"?"max-content":"100%")+";max-width:"+(o.widthMode==="full"?"100%":o.width+"px")+";border-style:solid;border-color:"+(dark?o.darkBorderColor:o.borderColor)+";border-width:"+[o.borderTop,o.borderRight,o.borderBottom,o.borderLeft].map(v=>v+"px").join(" ")+";border-radius:"+[o.radiusTL,o.radiusTR,o.radiusBR,o.radiusBL].map(v=>v+"px").join(" ")+";justify-content:"+o.distribution+";padding:"+o.padding+"px;gap:"+o.gap+"px;background:"+hexRGBA(matchMedia("(prefers-color-scheme:dark)").matches?o.darkBackground:o.background,dark?o.darkBackgroundOpacity:o.backgroundOpacity)+";opacity:"+o.opacity+";min-height:"+(o.height||o.buttonHeight)+"px";
  for(const b of o.items){const item=document.createElement("div");item.className="preview-item";item.style.cssText=placementCSS(b,o.distribution==="manual");bar.style.position="relative";if(o.distribution==="manual")bar.style.justifyContent="start";if(Number.isFinite(b.buttonWeight))item.style.flex=String(b.buttonWeight);item.style.color=b.iconColor||"var(--primary-text-color)";const icon=document.createElement("ha-icon");icon.icon=b.icon||"mdi:gesture-tap";icon.style.setProperty("--mdc-icon-size",(b.iconSize||o.iconSize)+"px");item.append(icon);if(b.show_name??o.showLabels){const label=document.createElement("span");label.textContent=b.name||b.key;item.append(label);}bar.append(item);}this.preview.append(bar);
  if(this._simulate){this._simulate=false;if(o.position!=="inline"&&scrollMode(o)!=="always"){bar.animate([{opacity:o.opacity,transform:"translateY(0)"},{opacity:o.hiddenOpacity,transform:"translateY("+(o.position==="top"?-o.slidePx:o.slidePx)+"px)"}],{duration:o.hideMs,fill:"forwards"});setTimeout(()=>{if(bar.isConnected)bar.animate([{opacity:o.hiddenOpacity,transform:"translateY("+(o.position==="top"?-o.slidePx:o.slidePx)+"px)"},{opacity:o.opacity,transform:"translateY(0)"}],{duration:o.showMs,fill:"forwards"});},o.hideMs+o.idleMs);}}
 }
}
class FloatingNavSettingsEditor extends HTMLElement{
 constructor(){super();this.attachShadow({mode:"open"});}
 setConfig(c){this.config=clone(c);if(!this.rendered)this.render();}
 set hass(h){this._hass=h;}
 emit(){this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:clone(this.config)},bubbles:true,composed:true}));}
 render(){
  this.rendered=true;const root=this.shadowRoot;root.innerHTML='<style>:host{display:block} fieldset{border:1px solid var(--divider-color);margin:12px 0;padding:10px;border-radius:8px} label{display:flex;gap:10px;align-items:center;justify-content:space-between;margin:8px 0} input,select,textarea{max-width:65%;font:inherit;color:var(--primary-text-color);background:var(--card-background-color);border:1px solid var(--divider-color);padding:6px;border-radius:4px} textarea{max-width:100%;width:100%;box-sizing:border-box} details{margin:10px 0} small{color:var(--secondary-text-color)} button{font:inherit;margin:4px}</style>';
  const settings=this.config.settings||{};
  const group=(title,parent=root)=>{const el=document.createElement("fieldset"),legend=document.createElement("legend");legend.textContent=title;el.append(legend);parent.append(el);return el;};
  const field=(parent,label,value,change,choices)=>{const l=document.createElement("label");l.textContent=label;let i;
   if(choices){i=document.createElement("select");for(const x of choices){const opt=document.createElement("option");opt.value=x;opt.textContent=x;i.append(opt);}i.value=value;}
   else{i=document.createElement("input");i.type=typeof value==="boolean"?"checkbox":typeof value==="number"?"number":"text";if(i.type==="checkbox")i.checked=value;else i.value=value??"";if(i.type==="number")i.step="any";}
   i.addEventListener("change",()=>{const v=i.type==="checkbox"?i.checked:i.type==="number"?Number(i.value):i.value;change(v);this.emit();});l.append(i);parent.append(l);
  };
  const write=(section,key,v)=>{this.config.settings??={};this.config.settings[section]??={};this.config.settings[section][key]=v;};
  for(const [section,fields] of Object.entries(FIELD_GROUPS)){const g=group(section);for(const [key,label] of fields)field(g,label,settings[section]?.[key]??DEFAULTS[section][key],v=>write(section,key,v),key==="easing"?["linear","ease","ease-in","ease-out","ease-in-out"]:key==="align"?["left","center","right"]:undefined);}
  const pgroup=group("Profiles (position, placement and button order)");
  const profiles={...DEFAULTS.profiles,...settings.profiles};
  for(const name of Object.keys(profiles)){const p={...DEFAULTS.profiles[name],...profiles[name]};const g=group(name,pgroup);const set=(k,v)=>{this.config.settings??={};this.config.settings.profiles??={};this.config.settings.profiles[name]??={};this.config.settings.profiles[name][k]=v;};
   field(g,"Position",p.position||"inline",v=>set("position",v),["top","bottom","inline"]);
   field(g,"Offset (px)",p.offset??0,v=>set("offset",v));
   field(g,"Hide on scroll",p.hideOnScroll??settings.motion?.hideOnScroll??DEFAULTS.motion.hideOnScroll,v=>set("hideOnScroll",v));
   field(g,"Reserve space (px)",p.reserve??0,v=>set("reserve",v));
   field(g,"Button IDs, comma-separated",(p.buttons||[]).join(", "),v=>set("buttons",v.split(",").map(s=>s.trim()).filter(Boolean)));
  }
  const bgroup=group("Shared button catalog");
  for(const [key,b] of Object.entries({...DEFAULTS.buttons,...settings.buttons})){const item={...DEFAULTS.buttons[key],...b};const g=group(key,bgroup);const set=(k,v)=>{this.config.settings??={};this.config.settings.buttons??={};this.config.settings.buttons[key]??={};this.config.settings.buttons[key][k]=v;};
   field(g,"Label",item.name||"",v=>set("name",v));field(g,"Icon",item.icon||"",v=>set("icon",v));field(g,"Entity ID",item.entity||"",v=>{set("entity",v);set("entityRegistryId","");if(v&&this._hass){const current=v;registryEntries(this._hass).then(entries=>{if(this.config.settings?.buttons?.[key]?.entity!==current)return;const match=entries.find(e=>e.entity_id===current&&e.id);if(match){set("entityRegistryId",match.id);this.emit();}});}});field(g,"Stable entity registry ID (optional)",item.entityRegistryId||"",v=>set("entityRegistryId",v));field(g,"Show label",item.show_name??false,v=>set("show_name",v));
   field(g,"Navigation path (only for navigation buttons)",item.tap_action?.navigation_path||"",v=>{if(v)set("tap_action",{action:"navigate",navigation_path:v});else if(item.tap_action?.action==="navigate")set("tap_action",{action:"none"});});
   field(g,"Active icon color",item.activeColor||"",v=>set("activeColor",v));field(g,"Inactive icon color",item.inactiveColor||"",v=>set("inactiveColor",v));field(g,"Active state",item.activeState||"on",v=>set("activeState",v));field(g,"Spin when active",item.spinWhenActive??false,v=>set("spinWhenActive",v));
  }
  const adv=group("Advanced settings (complete JSON overrides)");
  const t=document.createElement("textarea");t.rows=12;t.value=JSON.stringify(settings,null,2);adv.append(t);
  const status=document.createElement("small"),apply=document.createElement("button");apply.type="button";apply.textContent="Apply JSON to editor";apply.onclick=()=>{try{const next=JSON.parse(t.value);if(!next||Array.isArray(next)||typeof next!=="object")throw Error("Object required");this.config.settings=next;this.emit();this.render();}catch(e){status.textContent=e.message;}};adv.append(apply,status);
  const hint=document.createElement("small");hint.textContent="Use the normal dashboard Save button to persist changes. Advanced JSON supports additional profiles, button actions, state colors and per-profile overrides.";root.append(hint);
 }
}
for(const [tag,cls] of [["floating-nav-bar",FloatingNavBar],["floating-nav-settings",FloatingNavSettings],["floating-nav-settings-editor",FloatingNavSettingsEditor]])if(!customElements.get(tag))customElements.define(tag,cls);
window.customCards=window.customCards||[];
for(const [type,name,description] of [["floating-nav-bar","Floating Nav Bar","Reusable Bubble Card navigation toolbar"],["floating-nav-settings","Floating Nav Bar Settings","Global shared configuration editor"]])if(!window.customCards.some(c=>c.type===type))window.customCards.push({type,name,description});
console.info("Floating Nav Bar "+VERSION);
