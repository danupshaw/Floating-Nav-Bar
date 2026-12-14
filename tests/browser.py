"""Run with BUBBLE_JS pointing to Bubble Card 3.4.3 and CHROMIUM to Chromium."""
import os
import subprocess
import yaml
from playwright.sync_api import sync_playwright

old = subprocess.check_output(["git","show",os.environ.get("PREVIOUS_REF", "7a9d06d")+":floating-nav-bar.js"], text=True)
errors=[]
fixture = """
() => {
 window.data=JSON.parse(localStorage.saved||'null')||{
  appearance:{width:310,blur:12}, screenDefaults:{mobile:{width:264}},
  buttons:{star:{icon:'mdi:star',name:'Star',activeColor:'#ffaa00',entity:'sensor.before',entityRegistryId:'stable',
  tap_action:{action:'navigate',navigation_path:'/test'},visibleWhen:{registryId:'stable',entity:'sensor.before',state:'on'}}},
  bars:{'true':{name:'Saved',buttons:['star','energy'],position:'top',distribution:'manual',
    buttonOverrides:{star:{anchorPercent:25,offsetX:4,offsetY:3}},height:80,borderTop:4,radiusTL:13,
    screens:{mobile:{visible:true}}},second:{name:'Secondary',position:'bottom',buttons:['settings']}}};
 window.dashboard=()=>({views:[{path:'one',title:'One',cards:[{type:'custom:floating-nav-settings',settings:structuredClone(data)}]}]});
 window.h={states:{'sensor.after':{state:'on'},'sensor.before':{state:'off'}},config:{},themes:{darkMode:false},language:'en',locale:{language:'en'},localize:x=>x,connection:{},panels:{test:{component_name:'lovelace'},demo:{title:'Demo'},private:{require_admin:true}},callWS:async({type,url_path,config})=>{
 if(type==='config/entity_registry/list')return [{id:'stable',entity_id:'sensor.after'},{id:'other',entity_id:'sensor.before'}];
 if(type==='lovelace/dashboards/list')return [{id:'durable',url_path:'test',title:'Test'}];
 if(url_path!=='test')throw Error('Invalid dashboard');
 if(type==='lovelace/config/save'){window.data=config.views[0].cards[0].settings;localStorage.saved=JSON.stringify(data)}
 return dashboard()}};
 window.loadCardHelpers=async()=>({createCardElement:c=>{let x=document.createElement('bubble-card');x.setConfig(c);return x}});
 window.add=c=>{const a=document.createElement('floating-nav-bar');a.setConfig(c);a.hass=h;document.body.append(a);return a};
 window.m=document.createElement('floating-nav-settings');m.hass=h;document.body.append(m);m.setConfig({settings:data});
 window.tab=name=>{m._tab=name;m.render()};
 window.btn=label=>[...m.shadowRoot.querySelectorAll('button')].find(b=>b.textContent===label);
 window.q=s=>m.shadowRoot.querySelector(s);
 window.box=n=>n.getBoundingClientRect().toJSON();
 window.item=i=>a.child.shadowRoot.querySelector('.fnb-item-'+i);
 window.wait=()=>new Promise(r=>setTimeout(r,90));
 window.paint=async o=>{a.setConfig({...cfg,overrides:o});await wait();return box(a.bar)};
}
"""
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=["--no-sandbox"])
    t=browser.new_page(permissions=["clipboard-read","clipboard-write"])
    t.on("pageerror",lambda e:errors.append(str(e)))
    t.on("dialog",lambda d:d.accept())
    t.route("**/*",lambda r:r.fulfill(body="<html><body style='margin:0'></body></html>",content_type="text/html"))
    ev=t.evaluate
    def load(previous=False):
        t.goto("http://localhost/test/one")
        t.add_script_tag(path=os.environ["BUBBLE_JS"],type="module")
        if previous:
            t.add_script_tag(content=old)
        else:
            t.add_script_tag(path="floating-nav-bar.js")
        ev(fixture)
    load(True)
    saved=ev("async()=>{m.dirty();await m.save();return data}")
    load()
    assert ev("data")==saved
    ev("btn('Copy card YAML').click()")
    t.wait_for_timeout(150)
    cfg=yaml.safe_load(ev("navigator.clipboard.readText()"))
    assert cfg["bar_id"]=="true" and cfg["settings_dashboard"]=="test"
    assert ev("""c=>{window.cfg=c;window.a=add(c);window.b=add({...c,bar_id:'second'});return a.bar.textContent.includes('Loading')}""",cfg)
    t.wait_for_timeout(400)
    assert ev("item(0).classList.contains('star')&&b.child.shadowRoot.querySelector('.settings')!==null")
    assert ev("a.opts.name==='Saved'&&a.opts.items.length===2")
    assert ev("async()=>{m.draft.bars.true.name='Renamed';m.dirty();await m.save();await wait();return a.opts.name}")=="Renamed"
    assert ev("async()=>{const bad=add({...cfg,settings_dashboard:'missing'});await wait();return !bad.child&&bad.bar.textContent.includes('Invalid dashboard')}")
    assert ev("async()=>{const bad=add({...cfg,bar_id:'deleted'});await wait();return !bad.child&&bad.bar.textContent.includes('not found')}")
    assert ev("getComputedStyle(a.bar).backdropFilter==='blur(12px)'&&getComputedStyle(a.bar).borderTopWidth==='4px'&&getComputedStyle(a.bar).borderTopLeftRadius==='13px'")
    assert ev("box(a.bar).height===80&&box(item(0)).width===40")
    assert ev("Math.abs(box(item(0)).x+20-box(a.bar).x-4-(310-8)*.25-4)<1")
    assert ev("async()=>{h.states['sensor.after'].state='unavailable';a.hass=h;await wait();return !item(1)&&item(0).classList.contains('energy')}")
    ev("h.states['sensor.after'].state='on';a.hass=h")
    for width,height in [(390,844),(844,390),(820,1180),(1280,720)]:
        t.set_viewport_size({"width":width,"height":height})
        for position in ["inline","top"]:
            left,center,right=ev("""async pos=>{let xs=[];for(const align of ['left','center','right'])xs.push((await paint({position:pos,align})).x);return xs}""",position)
            assert left<center<right,(position,left,center,right)
        assert round(ev("(async()=>{return (await paint({widthMode:'full'})).width})()"))==width-12
        assert round(ev("(async()=>{return (await paint({widthMode:'fixed'})).width})()"))==(264 if width<768 else 310)
        content=ev("(async()=>{return (await paint({widthMode:'content',distribution:'center',height:0})).width})()")
        assert 60<=content<260,content
        slider=ev("""()=>{tab('bars');let i=q('[aria-label="Manual horizontal position (%)"]');for(let n=i;n;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;return box(i).width}""")
        assert slider>180,slider
        assert ev("m.shadowRoot.querySelector('ha-card').scrollWidth<=innerWidth+1")
        print(width,height,round(slider),content)
    assert ev("""async()=>{await paint({position:'bottom',distribution:'center',buttonOverrides:{}});a.onScroll(120);b.onScroll(120);return a.bar.inert&&b.bar.inert}""")
    ev("tab('buttons');m._button='star';m.render()")
    assert ev("m.shadowRoot.querySelectorAll('.preview-item').length===3")
    assert ev("""()=>{const i=q('[aria-label="Preview theme"]');i.value='dark';i.onchange();return m.preview.style.background.includes('32, 36, 41')&&h.themes.darkMode===false}""")
    assert ev("""()=>{const i=q('[aria-label="Action"]');i.scrollIntoView({block:'center'});i.focus();const y=scrollY;i.value='toggle';i.onchange();return y>0&&Math.abs(y-scrollY)<2&&i.closest('details').open&&i.isConnected}""")
    assert ev("""async()=>{const ds=await destinations(h);return ds.some(d=>d.path==='/test/one')&&ds.some(d=>d.path==='/demo')&&!ds.some(d=>d.path==='/private')&&followDashboard({action:'navigate',dashboardId:'durable',navigation_path:'/old/one'},await listDashboards(h)).navigation_path==='/test/one'}""")
    assert ev("""()=>{tab('lab');btn('Scroll down').click();let ok=m.lab.hidden;btn('Reset to visible').click();return ok&&!m.lab.hidden}""")
    assert ev("""()=>{tab('bars');btn('Pin floating preview').click();scrollTo(0,document.documentElement.scrollHeight);return box(m.saveBtn).bottom<box(q('.preview-dock')).top}""")
    assert ev("""()=>{const bar=m.draft.bars.true,old=JSON.stringify([bar.buttons,bar.screens,bar.buttonOverrides]);restoreAppearance(bar,true);return !bar.height&&old===JSON.stringify([bar.buttons,bar.screens,bar.buttonOverrides])}""")
    ev("""()=>{tab('advanced');q('textarea').value=JSON.stringify({bars:{third:{name:'Imported',buttons:['energy']}}});btn('Merge & Save').click()}""")
    t.wait_for_timeout(100)
    load()
    assert ev("data.bars.third.name==='Imported'&&data.bars.true.name==='Renamed'")
    ev("""()=>{tab('advanced');const copy=structuredClone(data);delete copy.bars.third;q('textarea').value=JSON.stringify(copy);btn('Restore & Save').click()}""")
    t.wait_for_timeout(100)
    load()
    assert ev("!data.bars.third&&data.bars.true.name==='Renamed'")
    assert ev("""()=>{customElements.define('ha-selector',class extends HTMLElement{});tab('buttons');m._button='star';m.render();const select=type=>[...m.shadowRoot.querySelectorAll('ha-selector')].find(n=>type in n.selector&&!n.disabled);select('icon').dispatchEvent(new CustomEvent('value-changed',{detail:{value:'mdi:test'}}));select('color_rgb').dispatchEvent(new CustomEvent('value-changed',{detail:{value:[1,2,3]}}));return m.draft.buttons.star.icon==='mdi:test'&&m.draft.buttons.star.activeColor==='#010203'&&!!select('ui_action')&&!!select('entity')}""")
    ev("window.cfg="+__import__("json").dumps(cfg))
    ev("""()=>{window.a=add(cfg);window.b=add({...cfg,bar_id:'second'});window.nested=document.createElement('div');nested.style='overflow:auto;height:80px';nested.innerHTML='<div style="height:500px"></div>';document.body.append(nested)}""")
    t.wait_for_timeout(200)
    ev("nested.scrollTop=110")
    t.wait_for_timeout(100)
    assert ev("a.bar.inert&&b.bar.inert")
    ev("a.remove();b.remove()")
    assert ev("!watchers.size&&!roots.size")
    t.emulate_media(reduced_motion="reduce")
    ev("window.a=add(cfg)")
    t.wait_for_timeout(150)
    assert ev("()=>{a.onScroll(120);return a.bar.inert&&getComputedStyle(a.bar).transitionDuration==='0s'}")
    assert ev("""()=>{tab('bars');const toggle=btn('Customize for this bar');const sec=toggle.closest('details');sec.open=true;sec.parentElement.open=true;toggle.scrollIntoView();const y=scrollY;toggle.click();toggle.click();return sec.open&&toggle.isConnected&&Math.abs(scrollY-y)<2}""")
    assert ev("""async()=>{const original=h.callWS;h.callWS=async req=>req.type==='lovelace/config/save'?{}:original(req);m.draft.bars.true.name='Conflict';m.dirty();await m.save();return m._dirty&&m._status.startsWith('Save failed')}""")
    assert not errors,errors
    print("Browser checks passed")
