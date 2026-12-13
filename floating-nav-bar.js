/* Floating Nav Bar 0.1.2 — Marketplace installation preview */
const VERSION="0.1.2";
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
function resolve(settings={},config={}) {
 const profile=config.profile||"top"; const p={...(DEFAULTS.profiles[profile]||(settings.profiles?.[profile]?{position:"inline",reserve:0,buttons:[]}:DEFAULTS.profiles.top)),...(settings.profiles?.[profile]||{})};
 const x={...DEFAULTS.appearance,...DEFAULTS.motion,...settings.appearance,...settings.motion,...p,...config.overrides};
 const n=(key,min,max,fallback)=>x[key]=Number.isFinite(Number(x[key]))?Math.min(max,Math.max(min,Number(x[key]))):fallback;
 for(const [k,a,b,c] of [["width",100,2400,510],["opacity",0,1,1],["hiddenOpacity",0,1,0],["backgroundOpacity",0,1,.92],["radius",0,80,24],["padding",0,32,3],["gap",0,40,4],["iconSize",12,64,23],["buttonHeight",28,100,40],["hideMs",0,5000,250],["showMs",0,5000,400],["idleMs",100,10000,1500],["slidePx",0,300,60],["offset",0,400,0],["reserve",0,300,52]])n(k,a,b,c);
 n("xOffset",-400,400,0);
 if(!["left","center","right"].includes(x.align))x.align="center";
 if(!["top","bottom","inline"].includes(x.position))x.position="inline";
 if(!["linear","ease","ease-in","ease-out","ease-in-out"].includes(x.easing))x.easing="ease-in-out";
 const color=(v,f)=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:f;
 for(const k of ["background","darkBackground","borderColor"])x[k]=color(x[k],DEFAULTS.appearance[k]);
 const keys=new Set([...Object.keys(DEFAULTS.buttons),...Object.keys(settings.buttons||{}),...Object.keys(config.button_overrides||{})]);
 const buttons=Object.fromEntries([...keys].map(k=>[k,{...DEFAULTS.buttons[k],...settings.buttons?.[k],...config.button_overrides?.[k]}]));
 x.items=(Array.isArray(x.buttons)?x.buttons:[]).filter(k=>typeof k==="string"&&buttons[k]).map(k=>({key:k,...DEFAULTS.buttons[k],...buttons[k]}));
 return x;
}
function safeButton(b,states,opts,i) {
 const {key,activeColor,inactiveColor,activeState,doorEntity,spinWhenActive,entityRegistryId,doorRegistryId,...raw}=b;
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
 for(const [stable,mutable] of [["entityRegistryId","entity"],["doorRegistryId","doorEntity"]])if(b[stable]){const e=entries?.find(x=>x.id===b[stable]);copy[mutable]=e?.entity_id;}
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
   const cards=[];
   function walk(x){if(!x||typeof x!=="object")return;if(x.type==="custom:floating-nav-settings")cards.push(x);for(const v of Object.values(x))if(typeof v==="object")walk(v);}
   walk(d);
   if(cards.length!==1)throw Error("Expected exactly one floating-nav-settings card");
   const next=cards[0].settings||{};
   if(JSON.stringify(next)!==JSON.stringify(settings)||error){settings=next;error="";subscribers.forEach(fn=>fn(settings,error));}
  }catch(e){const msg=String(e.message||e);if(msg!==error){error=msg;subscribers.forEach(fn=>fn(settings,error));}}
  finally{pending=false;}
 }
 const store={setHass(h){hass=h;},subscribe(fn){subscribers.add(fn);fn(settings,error);if(!timer)timer=setInterval(refresh,30000);refresh();return()=>{subscribers.delete(fn);if(!subscribers.size){clearInterval(timer);timer=null;}}},refresh};
 registry.set(path,store);return store;
}
const watchers=new Set(), roots=new Map();
function rootChain(el){
 const found=new Set([window,document]);
 let n=el;
 while(n){const root=n.getRootNode?.();if(root)found.add(root);n=n.assignedSlot||n.parentNode||(n instanceof ShadowRoot?n.host:null);}
 return found;
}
function scrolled(e){
 const t=e.target;
 if(t instanceof Element&&[...watchers].some(w=>w.contains(t)||w.shadowRoot?.contains(t)))return;
 for(const w of watchers)w.onScroll();
}
function register(w){
 if(watchers.has(w))return;
 watchers.add(w);w._roots=rootChain(w);
 for(const root of w._roots){const count=roots.get(root)||0;if(!count)root.addEventListener("scroll",scrolled,{capture:true,passive:true});roots.set(root,count+1);}
}
function unregister(w){
 watchers.delete(w);for(const root of w._roots||[]){const count=(roots.get(root)||1)-1;if(!count){root.removeEventListener("scroll",scrolled,true);roots.delete(root);}else roots.set(root,count);}w._roots=null;
}
class FloatingNavBar extends HTMLElement{
 constructor(){
  super();this.attachShadow({mode:"open"});this._settings={};this._signature="";this._hidden=false;
  this.shadowRoot.innerHTML='<style>:host{display:block;min-width:0} .bar{box-sizing:border-box;display:block;min-width:0;pointer-events:auto;isolation:isolate;overflow:visible} .bar.fixed{position:fixed;left:50%;width:calc(100% - 12px);z-index:10} .bar.inline{position:relative;width:100%;margin-inline:auto} .bar[inert]{pointer-events:none} .message{font-size:12px;color:var(--secondary-text-color);padding:4px} @media(prefers-reduced-motion:reduce){.bar{transition:none!important;transform:var(--base-transform)!important}}</style><div class="bar"><div class="message">Loading navigation…</div></div>';
  this.bar=this.shadowRoot.querySelector(".bar");
 }
 setConfig(c){this.config={...c};this._signature="";this._settings={};if(this.isConnected)this.bind();this.update();}
 set hass(h){this._hass=h;this.store?.setHass(h);if(this.child)this.child.hass=h;if(this.isConnected&&!this.unsubscribe)this.bind();this.update();}
 getCardSize(){return 1;}
 getGridOptions(){return {columns:12,rows:"auto",min_columns:3,min_rows:1};}
 connectedCallback(){this.bind();register(this);this.update();}
 disconnectedCallback(){unregister(this);this.unsubscribe?.();this.unsubscribe=null;clearTimeout(this._idle);this._hidden=false;}
 bind(){if(!this.config||!this._hass)return;this.unsubscribe?.();this.store=settingsStore(this.config.settings_dashboard||"floating-nav-settings");this.store.setHass(this._hass);this.unsubscribe=this.store.subscribe((s,e)=>{this._settings=s;this._error=e;this.update();});}
 get editing(){return this.config?.preview===true||this._editMode===true;}
 set editMode(v){this._editMode=v;this.setHidden(false);this.update();}
 onScroll(){if(!this.opts?.hideOnScroll||this.opts.position==="inline"||this.editing||!this.isConnected||this.bar.matches(":focus-within"))return;this.setHidden(true);clearTimeout(this._idle);this._idle=setTimeout(()=>this.setHidden(false),this.opts.idleMs);}
 setHidden(v){this._hidden=!!v;this.paint();}
 paint(){
  const o=this.opts;if(!o)return;
  const fixed=o.position!=="inline"&&!this.editing,hidden=this._hidden&&fixed&&o.hideOnScroll;
  const b=this.bar;b.className="bar "+(fixed?"fixed":"inline");b.style.maxWidth=o.width+"px";
  b.style.top=fixed&&o.position==="top"?o.offset+"px":"";
  b.style.bottom=fixed&&o.position==="bottom"?"calc("+o.offset+"px + env(safe-area-inset-bottom, 0px))":"";
  const align=o.align||"center",base=align==="left"?"0%":align==="right"?"-100%":"-50%";
  b.style.left=fixed?"calc("+(align==="left"?"6px":align==="right"?"100% - 6px":"50%")+" + "+o.xOffset+"px)":"";
  b.style.marginInline=fixed?"":align==="left"?"0 auto":align==="right"?"auto 0":"auto";
  b.style.setProperty("--base-transform",fixed?"translateX("+base+")":"none");
  const slide=hidden?(o.position==="top"?-o.slidePx:o.slidePx):0;
  b.style.transform=fixed?"translate("+base+", "+slide+"px)":"none";
  b.style.opacity=String(hidden?o.hiddenOpacity:o.opacity);
  b.style.transition="opacity "+(hidden?o.hideMs:o.showMs)+"ms "+o.easing+", transform "+(hidden?o.hideMs:o.showMs)+"ms "+o.easing;
  b.inert=!!hidden;b.setAttribute("aria-hidden",String(hidden));
  b.style.border="1px solid "+o.borderColor;b.style.borderRadius=o.radius+"px";b.style.padding=o.padding+"px";
  b.style.background=hexRGBA(matchMedia("(prefers-color-scheme: dark)").matches?o.darkBackground:o.background,o.backgroundOpacity);
  this.style.minHeight=fixed?o.reserve+"px":"0";
 }
 async update(){
  if(!this.config||!this._hass||!this.isConnected)return;
  this.opts=resolve(this._settings,this.config);this.paint();
  const o=this.opts,states=this._hass.states||{};
  const run=this._run=(this._run||0)+1;
  const needsRegistry=o.items.some(b=>b.entityRegistryId||b.doorRegistryId);
  const entries=needsRegistry?await registryEntries(this._hass):[];
  if(run!==this._run||!this.isConnected)return;
  const items=o.items.map(b=>bindIdentity(b,entries));
  const sub=items.map((x,i)=>safeButton(x,states,o,i));
  // Keep CSS templates free of unsafe entity dereferences and user-supplied code.
  const rules=items.map((b,i)=>{
   const sel=".fnb-item-"+i,st=states[b.entity]?.state;
   const valid=c=>typeof c==="string"&&/^#[0-9a-f]{6}$/i.test(c);
   const c=st===b.activeState?b.activeColor:b.inactiveColor;
   return (valid(c)&&st&&!["unavailable","unknown"].includes(st)?sel+" ha-icon {color:"+c+" !important;}":"")+(b.spinWhenActive&&st===b.activeState?sel+" ha-icon {animation:fnb-spin 3s linear infinite;}":"")+
    (b.doorEntity&&states[b.doorEntity]?.state==="on"?sel+" {background-color:#efc340 !important;}":"");
  }).join("\n");
  const bubble={type:"custom:bubble-card",card_type:"sub-buttons",hide_main_background:true,footer_mode:false,card_layout:"normal",sub_button:{main:[],bottom:[{group:sub,buttons_layout:"inline",justify_content:"fill"}]},styles:"@keyframes fnb-spin{to{transform:rotate(360deg)}} @media(prefers-reduced-motion:reduce){.bubble-sub-button ha-icon{animation:none!important}} .bubble-sub-button {min-width:0!important;min-height:"+o.buttonHeight+"px!important;} .bubble-sub-button ha-icon {--mdc-icon-size:"+o.iconSize+"px!important;} .bubble-sub-button-container {gap:"+o.gap+"px!important;}\n"+rules};
  const sig=JSON.stringify(bubble);
  if(sig===this._signature&&this.child){this.title=this._error?"Global settings unavailable; using last known settings: "+this._error:"Floating Nav Bar "+VERSION;return;}
  const serial=this._serial=(this._serial||0)+1;
  try{
   const helpers=await window.loadCardHelpers();
   if(serial!==this._serial||!this.isConnected)return;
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
 motion:[["hideOnScroll","Hide on scroll"],["hideMs","Hide duration (ms)"],["showMs","Return duration (ms)"],["idleMs","Idle delay (ms)"],["slidePx","Slide distance (px)"],["easing","Easing"]]
};
class FloatingNavSettings extends HTMLElement{
 constructor(){super();this.attachShadow({mode:"open"});}
 setConfig(c){this.config=c;this.render();}
 set hass(h){this._hass=h;}
 render(){this.shadowRoot.innerHTML='<ha-card header="Floating Nav Bar — Global settings"><div style="padding:16px">Version '+VERSION+'<p>Edit this card using Home Assistant’s dashboard editor, then save the dashboard. All bars reading this dashboard pick up changes within 30 seconds while active.</p><p>Appearance • motion • profiles • button catalog</p><p>Each profile can be reused on multiple dashboards, including inline desktop bars.</p></div></ha-card>';}
 getCardSize(){return 3;}
 static getStubConfig(){return {settings:{}};}
 static getConfigElement(){return document.createElement("floating-nav-settings-editor");}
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
