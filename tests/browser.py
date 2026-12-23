"""Run with BUBBLE_JS pointing to Bubble Card 3.4.3 and CHROMIUM to Chromium."""
import os
import subprocess
from pathlib import Path
import yaml
from playwright.sync_api import sync_playwright

old = Path(os.environ["PREVIOUS_JS"]).read_text() if "PREVIOUS_JS" in os.environ else subprocess.check_output(["git","show",os.environ.get("PREVIOUS_REF", "v0.3.1")+":floating-nav-bar.js"], text=True)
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
 window.fillRecovery=JSON.parse(localStorage.getItem('fillRecovery')||'null');
 window.dashboard=()=>({views:[{path:'one',title:'One',cards:[{type:'custom:floating-nav-settings',settings:structuredClone(data),...(fillRecovery?{button_fill_recovery:structuredClone(fillRecovery)}:{})}]}]});
 window.recoveryStore=JSON.parse(localStorage.recoveryStore||'{}');
 window.h={user:{id:'admin',is_admin:true},states:{'sensor.after':{state:'on'},'sensor.before':{state:'off'}},config:{},themes:{darkMode:false},language:'en',locale:{language:'en'},localize:x=>x,connection:{},panels:{test:{component_name:'lovelace'},demo:{title:'Demo'},private:{require_admin:true}},callWS:async({type,url_path,config,key,value})=>{
 if(type==='frontend/get_user_data')return {value:structuredClone(key?recoveryStore[key]??null:recoveryStore)};
 if(type==='frontend/set_user_data'){recoveryStore[key]=structuredClone(value);localStorage.recoveryStore=JSON.stringify(recoveryStore);return}

 if(type==='config/entity_registry/list')return [{id:'stable',entity_id:'sensor.after'},{id:'other',entity_id:'sensor.before'}];
 if(type==='lovelace/dashboards/list')return [{id:'durable',url_path:'test',title:'Test',mode:'storage'}];
 if(url_path!=='test')throw Error('Invalid dashboard');
 if(type==='lovelace/config/save'){window.data=config.views[0].cards[0].settings;window.fillRecovery=config.views[0].cards[0].button_fill_recovery||null;localStorage.fillRecovery=JSON.stringify(fillRecovery);localStorage.saved=JSON.stringify(data)}
 return dashboard()}};
 window.loadCardHelpers=async()=>({createCardElement:c=>{let x=document.createElement('bubble-card');x.setConfig(c);return x}});
 window.add=c=>{const a=document.createElement('floating-nav-bar');a.setConfig(c);a.hass=h;document.body.append(a);return a};
 window.m=document.createElement('floating-nav-settings');m.hass=h;document.body.append(m);m.setConfig({settings:data});
 window.tab=name=>{m._tab=name;m.render()};
 window.btn=label=>[...m.shadowRoot.querySelectorAll('button')].find(b=>b.textContent===label||b.getAttribute("aria-label")===label);
 window.confirmEdit=()=>q('dialog[open] [data-confirm]').click();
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
    def load(previous=False, clean=False):
        t.goto("http://localhost/test/one")
        if clean: ev("localStorage.clear();sessionStorage.clear()")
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
    # Actual fixed card boxes in Chromium, independent of editor previews.
    assert ev("""async()=>{
      await paint({height:73,offset:19,reserveMode:'auto',position:'top'});
      const sibling=add({...cfg,overrides:{height:44,offset:12,reserveMode:'auto'}});await wait();
      const total=()=>box(a).height+box(sibling).height;
      if(total()!==92)return false;
      a.onScroll(120);if(total()!==92||!a.bar.inert)return false;
      sibling.remove();await paint({reserveMode:'manual',reserve:68});if(box(a).height!==68)return false;
      await paint({reserveMode:'none'});if(box(a).height!==0)return false;
      await paint({visible:false,reserveMode:'auto'});if(box(a).height!==0)return false;
      await paint({position:'inline',reserveMode:'manual',reserve:210});return box(a).height===box(a.bar).height
    }""")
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
    action_position=ev("""()=>{const i=q('[aria-label="Action type"]');i.scrollIntoView({block:'center'});i.focus();const y=scrollY;i.value='toggle';i.onchange();return [Math.min(y,document.scrollingElement.scrollHeight-innerHeight),scrollY,i.closest('details').open,i.isConnected]}""")
    assert action_position[0]>0 and abs(action_position[0]-action_position[1])<5 and all(action_position[2:]),action_position
    assert ev("""async()=>{const ds=await destinations({...h,user:{is_admin:false}});return ds.some(d=>d.path==='/test/one')&&ds.some(d=>d.path==='/demo')&&!ds.some(d=>d.path==='/private')&&followDashboard({action:'navigate',dashboardId:'durable',navigation_path:'/old/one'},await listDashboards(h)).navigation_path==='/test/one'}""")
    assert ev("""()=>{tab('lab');btn('Scroll down').click();let ok=m.lab.hidden;btn('Reset to visible').click();return ok&&!m.lab.hidden}""")
    assert ev("""()=>{tab('bars');scrollTo(0,0);const dock=q('.preview-dock'),before=box(dock).top;scrollTo(0,before+80);m._updateDock();return Math.abs(box(dock).top)<2&&!btn('Pin floating preview')}""")
    assert ev("""()=>{const bar=m.draft.bars.true,old=JSON.stringify([bar.buttons,bar.placements,bar.exceptions]);tab('appearance');btn('Reset appearance settings').click();confirmEdit();return !bar.height&&old===JSON.stringify([bar.buttons,bar.placements,bar.exceptions])}""")
    ev("""()=>{tab('advanced');q('textarea').value=JSON.stringify({bars:{third:{name:'Imported',buttons:['energy']}}});btn('Merge & Save').click();confirmEdit()}""")
    t.wait_for_timeout(100)
    load()
    assert ev("data.bars.third.name==='Imported'&&data.bars.true.name==='Renamed'")
    ev("""()=>{tab('advanced');const copy=structuredClone(data);delete copy.bars.third;q('textarea').value=JSON.stringify(copy);btn('Restore & Save').click();confirmEdit()}""")
    t.wait_for_timeout(100)
    load()
    assert ev("!data.bars.third&&data.bars.true.name==='Renamed'")
    assert ev("""()=>{customElements.define('ha-selector',class extends HTMLElement{});tab('buttons');m._button='star';m.render();const select=type=>[...m.shadowRoot.querySelectorAll('ha-selector')].find(n=>type in n.selector&&!n.disabled);select('icon').dispatchEvent(new CustomEvent('value-changed',{detail:{value:'mdi:test'}}));q('.field:has([aria-label="Active color"]) .color-choice').click();const hex=q('dialog [aria-label="Hex color value"]');hex.value='#010203';hex.oninput();btn('Use color').click();return m.draft.buttons.star.icon==='mdi:test'&&m.draft.buttons.star.activeColor==='#010203'&&!!select('ui_action')&&!!select('entity')}""")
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
    assert ev("""()=>{tab('appearance');const w=q('[aria-label="Max width (px)"]');w.scrollIntoView();const y=scrollY;w.value=290;w.onchange();return w.closest('details').open&&w.isConnected&&Math.abs(scrollY-y)<2}""")
    assert ev("""async()=>{const original=h.callWS;h.callWS=async req=>req.type==='lovelace/config/save'?{}:original(req);m.draft.bars.true.name='Conflict';m.dirty();await m.save();return m._dirty&&m._status.startsWith('Save failed')}""")
    # The standard Sections view sets a 500px cap in the surrounding host.
    load()
    assert ev("""async()=>{
      const host=document.createElement('hui-sections-view'),outer=host.attachShadow({mode:'open'});
      outer.innerHTML='<div style="max-width:var(--ha-view-sections-column-max-width,500px)"></div>';
      document.body.append(host);let card=document.createElement('floating-nav-settings');
      const view={path:'one',type:'sections',max_columns:1,sections:[{cards:[{type:'custom:floating-nav-settings'}]}]};
      card.hass={...h,callWS:async()=>({views:[view]})};card.setConfig({settings:data});
      const col=outer.firstChild;col.append(card);await wait();
      const w=box(card).width;card.remove();const original=box(col).width;
      view.sections[0].cards.push({type:'markdown'});col.append(card);await wait();
      const mixed=box(card).width;host.remove();return w>1000&&original===500&&mixed===500
    }""")
    ev("""()=>{window.all=s=>[...m.shadowRoot.querySelectorAll(s)];window.fieldBy=title=>all('input,select').find(n=>n.getAttribute('aria-label')===title);
    window.setField=(title,value)=>{let n=fieldBy(title);n.value=value;(n.onchange||n.oninput)()};
    window.snapshot=JSON.stringify(m.draft);btn('Appearance').click();setField('Select a bar','second');btn('Motion Lab').click();btn('Test hide').click();btn('Reset to visible').click();btn('Button Library').click();btn('Nav Bars').click()}""")
    assert ev("m._selected==='second'&&m._tab==='lab'&&JSON.stringify(m.draft)===snapshot")
    assert ev("""()=>{tab('appearance');setField('Select a bar','');const w=fieldBy('Max width (px)');if(w.disabled)return false;setField('Max width (px)','440');
    setField('Settings for screen','tablet');
    setField('Max width (px)','390');const effective=()=>resolve(m.draft,{bar_id:'second'},820).width;
    if(effective()!==390)return false;fieldBy('Max width (px)').closest('.field').querySelector('.restore').click();confirmEdit();return effective()===440&&!m.draft.bars.second.width}""")
    ev("""()=>{for(let i=0;i<80;i++)h.panels['panel-'+i]={title:'Example '+i};
    const b=m.draft.buttons.star;b.tap_action={action:'navigate',navigation_path:'/test'};Object.assign(b,{darkButtonColor:'#071829',spinWhenActive:true,hold_action:{...b.tap_action},double_tap_action:{...b.tap_action}});
    m._button='star';tab('buttons')}""")
    assert ev("""()=>{const i=fieldBy('Entity ID'),label=i.closest('.field').querySelector('label'),help=label.nextElementSibling;
     return box(help).left-box(label).right<9&&q('.gestures summary .info').getAttribute('aria-label')==='About Tap action'&&!fieldBy('Active color').disabled&&!btn('Customize for this button')}""")
    for index,gesture in enumerate(['tap_action','double_tap_action','hold_action']):
        search=t.locator('input[aria-label="Search destinations"]').nth(index)
        search.evaluate("n=>n.scrollIntoView({block:'center'})",timeout=2000)
        before=ev("box(m).height")
        search.click(timeout=3000)
        t.wait_for_timeout(60)
        assert ev("""()=>{const list=q('[role=listbox]:not([hidden])');return list&&list.scrollHeight>list.clientHeight&&list.clientHeight<=320}"""),gesture
        assert ev("box(m).height")==before
        search.fill("Example 72")
        search.press("ArrowDown")
        search.press("Enter")
        assert ev("k=>m.draft.buttons.star[k].navigation_path",gesture)=='/panel-72'
    assert ev("""()=>{btn('Duplicate').click();confirmEdit();const a=m.draft.buttons.star,b=m.draft.buttons[m._button];
     return m._button!=='star'&&a!==b&&b.tap_action!==a.tap_action&&JSON.stringify({...b,name:a.name})===JSON.stringify(a)}""")
    assert ev("""()=>{btn('Rename').click();q('dialog[open] input').value='Replica';confirmEdit();window.copyId=m._button;tab('bars');setField('Settings for screen','all');setField('Select a bar','second');const add=q('select[aria-label="Add button"]');add.value=copyId;btn('Add button').click();
      const o=all('details').find(x=>x.dataset.sectionKey?.includes('settings overrides')&&x.querySelector('summary').textContent==='Replica');const size=o.querySelector('input[aria-label="Icon size (px)"]');size.value='35';size.oninput();
      return m.draft.bars.second.buttons.includes(copyId)&&m.draft.bars.second.exceptions[m.draft.bars.second.placements.at(-1).id].iconSize===35&&!m.draft.buttons[copyId].iconSize}""")
    assert ev("""()=>{tab('buttons');btn('Delete button').click();const warning=q('dialog[open]').textContent;btn('Cancel').click();return warning.includes('Secondary')&&!!m.draft.buttons[copyId]}""")
    assert ev("""()=>{const input=fieldBy('Icon color');input.closest('.field').querySelector('.color-choice').click();
      const dialog=q('.color-dialog[open]'),search=dialog.querySelector('input[type="search"]');
      search.value='red';search.oninput();
      [...dialog.querySelectorAll('.palette-row')].find(n=>n.textContent==='red').click();
      const hex=dialog.querySelector('[aria-label="Hex color value"]');
      if(hex.value!=='#ff0000'||dialog.querySelector('[type="color"]').value!=='#ff0000')return false;
      hex.value='#incorrect';hex.oninput();if(!btn('Use color').disabled)return false;
      hex.value='#ff0000';hex.oninput();btn('Use color').click();
      return m.draft.buttons[copyId].iconColor==='#ff0000'}""")
    assert ev("""()=>{customElements.define('ha-selector',class extends HTMLElement{});
      m.style.setProperty('--primary-color','#123456');m.render();
      const original=m.draft.buttons[copyId].activeColor;
      fieldBy('Active color').closest('.field').querySelector('.color-choice').click();
      const dialog=q('.color-dialog[open]');
      [...dialog.querySelectorAll('.palette-row')].find(n=>n.textContent==='primary').click();
      dialog.querySelector('input[type=color]').value='#654321';
      dialog.querySelector('input[type=color]').oninput();
      if(dialog.querySelector('[aria-label="Hex color value"]').value!=='#654321')return false;
      [...dialog.querySelectorAll('button')].find(n=>n.textContent==='Cancel').click();
      return m.draft.buttons[copyId].activeColor===original}""")
    for width,height in [(320,660),(390,844),(844,390),(820,1180),(1280,720)]:
        t.set_viewport_size({'width':width,'height':height})
        for name in ['bars','buttons','lab','appearance','advanced']:
            dimensions=ev("""name=>{tab(name);const compact=all('details:not([open])').filter(x=>box(x).height>0)[0];const height=compact?box(compact).height:0;
            const card=q('ha-card');const overflow=card.scrollWidth-card.clientWidth;const pane=q('.paired');
            return [overflow,height,pane&&box(pane.children[0]).top===box(pane.children[1]).top]}""",name)
            assert dimensions[0]<=1 and dimensions[1]<=56,(name,width,dimensions)
            if name=='bars': assert dimensions[2]==(width>=800)
    print("Management center checks passed")
    assert ev("""()=>{tab('bars');setField('Select a bar','');
      if(btn('Duplicate')||btn('Delete')||m.copyButton)return false;
      setField('Settings for screen','all');const original=JSON.stringify(m.draft);
      btn('+ Create bar').click();q('dialog[open] button').click();
      if(original!==JSON.stringify(m.draft))return false;
      btn('+ Create bar').click();q('dialog[open] input').value='Layout';confirmEdit();
      const bar=m.draft.bars[m._selected];window.testBar=bar;
      if(bar.name!=='Layout'||bar.placements[0].id===m.draft.configure.placements[0].id)return false;
      for(let n=0;n<2;n++){fieldBy('Add button').value='star';btn('Add button').click()}
      const [first,second]=bar.placements.slice(-2);if(first.id===second.id)return false;
      const panel=all('.gestures').at(-1);let input=panel.querySelector('[aria-label="Action type"]');
      input.value='none';input.onchange();
      const items=()=>resolve(m.draft,{bar_id:m._selected}).items.slice(-2);
      if(items()[0].tap_action.action!=='navigate'||items()[1].tap_action.action!=='none')return false;
      panel.querySelector('.restore').click();confirmEdit();
      m.draft.buttons.star.tap_action={action:'url',url_path:'https://example.org'};
      if(!items().every(i=>i.tap_action.action==='url'))return false;
      btn('Duplicate').click();confirmEdit();
      const copy=m.draft.bars[m._selected];
      return copy.placements.every((p,i)=>p.id!==bar.placements[i].id&&p.key===bar.placements[i].key)
    }""")
    assert ev("""()=>{tab('appearance');
      const labels=all('.paired details').map(d=>[...d.querySelectorAll('label')].map(l=>l.textContent));
      if(labels.length!==2||JSON.stringify(labels[0])!==JSON.stringify(labels[1]))return false;
      const input=fieldBy('Background opacity (0–1)'),reset=input.closest('.field').querySelector('.restore');
      if(!reset.disabled||reset.firstChild.icon!=='mdi:restore')return false;
      input.oninput();if(reset.disabled)return false;
      reset.click();q('dialog[open] button').click();if(reset.disabled)return false;
      reset.click();confirmEdit();m.draft.appearance.backgroundOpacity=.75;
      return resolve(m.draft,{bar_id:m._selected}).backgroundOpacity===.75
    }""")
    assert ev("""()=>{btn('Application Settings').click();setField('Mobile maximum (px)',1200);
      if(m.draft.breakpoints.mobileMax!==767)return false;
      setField('Mobile maximum (px)',650);setField('Tablet maximum (px)',900);
      if(screenClass(m.draft,651)!=='tablet'||screenClass(m.draft,901)!=='desktop')return false;
      btn('Restore screen defaults').click();confirmEdit();return m.draft.breakpoints.tabletMax===1023
    }""")
    assert ev("""async()=>{tab('lab');setField('Settings for screen','tablet');setField('Hide duration (ms)',900);
      const old=JSON.stringify(data);
      btn('Test hide').click();if(!m.lab.hidden||JSON.stringify(data)!==old)return false;
      btn('Save motion settings as global default').click();if(JSON.stringify(data)!==old)return false;
      confirmEdit();await wait();return data.screenDefaults.tablet.hideMs===900&&!data.motion.hideMs&&!m._dirty
    }""")
    assert ev("""async()=>{tab('appearance');setField('Settings for screen','all');setField('Max width (px)',501);
      const motion=JSON.stringify(data.motion),template=JSON.stringify(data.configure);
      btn('Save appearance as global default').click();confirmEdit();await wait();
      return data.appearance.width===501&&JSON.stringify(data.motion)===motion&&JSON.stringify(data.configure)===template&&data.bars[m._selected].width===501
    }""")
    assert ev("""async()=>{tab('bars');const existing=JSON.stringify(data.bars),original=JSON.stringify(data.appearance);
      btn('Save configuration as global default').click();confirmEdit();await wait();
      return JSON.stringify(data.bars)===existing&&JSON.stringify(data.appearance)===original&&data.configure.buttons.at(-1)==='star'
    }""")
    for width,height in [(320,660),(390,844),(844,390),(820,1180),(1280,720)]:
        t.set_viewport_size({'width':width,'height':height})
        assert ev("""()=>{tab('lab');scrollTo(0,0);const node=q('.preview-dock');scrollTo(0,box(node).top+100);m._updateDock();
          const dock=box(node),tools=box(q('.transport'));
          return dock.top>=-1&&dock.top<=2&&tools.bottom<=dock.bottom+1&&box(m.preview).top>=dock.top-1&&q(".bar-tools").parentNode!==node
        }"""),width
    # A dialog element double exercises the registered Home Assistant branch.
    assert ev("""async()=>{
      customElements.define('ha-dialog',class extends HTMLElement{
       set open(v){this.toggleAttribute('open',v);if(!v)this.dispatchEvent(new Event('closed'))}
      });
      tab('bars');const before=JSON.stringify(m.draft);
      btn('Delete').click();await wait();const prompt=q('ha-dialog[open]');
      if(prompt.headerTitle!=='Delete bar'||prompt.type!=='alert')return false;
      prompt.querySelector('button').click();return !q('ha-dialog')&&JSON.stringify(m.draft)===before
    }""")
    # Test both theme schemas expanded with the active client theme.
    for dark in [True,False]:
        for width,height in [(390,844),(844,390),(1280,720)]:
            t.set_viewport_size({'width':width,'height':height})
            assert ev("""dark=>{
              h.themes.darkMode=dark;m._theme='auto';tab('appearance');
              const pair=all('.paired details');pair.forEach(n=>n.open=true);
              const sizes=n=>[...n.querySelectorAll('.field')].map(f=>[box(f).width,box(f).height]);
              const equal=JSON.stringify(sizes(pair[0]))===JSON.stringify(sizes(pair[1]));
              return equal&&m.preview.style.background.includes(dark?'32, 36, 41':'238, 242, 246')&&q('ha-card').scrollWidth<=innerWidth+1;
            }""",dark),(dark,width)
    load(clean=True)
    ev("""()=>{window.data={starter:'original'};m.setConfig({settings:data});
      window.a=add({bar_id:'top',settings_dashboard:'test'});
      window.b=add({bar_id:'bottom',settings_dashboard:'test'})}""")
    for width in [320,390,767,768,1280]:
        t.set_viewport_size({'width':width,'height':844})
        t.wait_for_timeout(250)
        assert ev("a.opts.items.length===7&&b.opts.items.length===4")
        assert ev("a.opts.position===(innerWidth<768?'top':'inline')&&b.opts.position===(innerWidth<768?'bottom':'inline')")
        if width<768:
            assert ev("box(a.bar).height===47&&box(b.bar).height===65&&getComputedStyle(b.bar).borderTopLeftRadius==='25px'")
            assert ev("""()=>[a,b].every(card=>{
              const rects=[...card.child.shadowRoot.querySelectorAll('.bubble-sub-button')].map(box).filter(x=>x.width);
              return rects.length===card.opts.items.length&&rects.every((r,i)=>r.left>=0&&r.right<=innerWidth+1&&(!i||r.left>=rects[i-1].right-.5))
            })"""),width
    t.set_viewport_size({'width':390,'height':844})
    t.wait_for_timeout(200)
    assert ev("""()=>{a.onScroll(8.5);a.onScroll(8);if(a.bar.inert)return false;a.onScroll(-9);return a.bar.inert&&!b.bar.inert}""")
    t.wait_for_timeout(1550)
    assert ev("!a.bar.inert")
    load()
    assert ev("""async()=>{
      const select=(value)=>{const c=q('[aria-label="Select preset"]');c.value=value;c.onchange()};
      const switchBar=(value)=>{const c=q('[aria-label="Select a bar"]');c.value=value;c.onchange()};
      const before=JSON.stringify(m.draft);
      tab('appearance');select('original-mobile-bottom');btn('Preview').click();
      if(m.labOptions.height!==65||JSON.stringify(m.draft)!==before)return false;
      btn('Apply preset').click();q('dialog[open] button').click();if(JSON.stringify(m.draft)!==before)return false;
      btn('Apply preset').click();confirmEdit();const b=m.draft.bars.true;
      if(b.height!==65||!b.transparentButtons||!b.screens.mobile.visible||b.buttons[0]!=='star')return false;
      btn('Save as preset').click();q('dialog[open] input').value='Personal look';confirmEdit();
      const appearanceId=Object.keys(m.draft.presets)[0];
      tab('lab');switchBar('');select('original-mobile-motion');btn('Preview').click();
      if(m.labOptions.hideMs!==1000||m.draft.motion.hideMs===1000)return false;
      btn('Apply preset').click();confirmEdit();
      if(m.draft.motion.hideMs!==1000||b.hideMs||!m.draft.presets[appearanceId])return false;
      tab('bars');switchBar('true');
      btn('Save as preset').click();q('dialog[open] input').value='Portable arrangement';confirmEdit();
      const configureId=Object.keys(m.draft.presets).find(k=>k!==appearanceId);
      if(m.draft.presets[configureId].category!=='configure'||m.draft.presets[configureId].base.height)return false;
      switchBar('second');select(configureId);
      const second=m.draft.bars.second;
      btn('Apply preset').click();confirmEdit();
      if(second.buttons[0]!=='star'||second.height!==undefined||second.position!=='bottom')return false;
      if(second.placements[0].id===b.placements[0].id)return false;
      if(!missingPresetButtons({...m.draft,buttons:{...m.draft.buttons,star:null}},m.draft.presets[configureId]).includes('star'))return false;
      tab('lab');select('original-stationary');
      if(!btn('Delete preset').disabled||!btn('Update preset').disabled)return false;
      btn('Duplicate preset').click();confirmEdit();
      const copy=Object.keys(m.draft.presets).find(id=>m.draft.presets[id].category==='motion');
      btn('Rename preset').click();q('dialog[open] input').value='Still';confirmEdit();
      if(m.draft.presets[copy].name!=='Still'||m.draft.presets[copy].base.scrollMode!=='always')return false;
      const merged=mergePresetSettings({buttons:{},bars:{}},m.draft);
      if(Object.keys(merged.presets).length!==3)return false;
      await m.save();await m.reload();
      const exports=JSON.parse(JSON.stringify(m.draft));tab('advanced');
      q('textarea').value=JSON.stringify(exports);btn('Restore to draft').click();confirmEdit();
      return m.draft.presets[appearanceId].name==='Personal look'&&Object.keys(data.presets).length===3&&m.draft.presets[copy].name==='Still';
    }""")
    assert ev("""async()=>{
      tab('lab');const repeat=btn('Repeat animation');
      repeat.click();if(repeat.getAttribute('aria-pressed')!=='true')return false;
      btn('Stop repeating animation').click();
      if(m._repeat||m.lab.hidden||repeat.getAttribute('aria-pressed')!=='false')return false;
      tab('bars');m._selected='true';m.render();
      const panel=[...m.shadowRoot.querySelectorAll('details')].find(x=>x.querySelector('summary').textContent==='Button spacing');
      const distribution=panel.querySelector('select[aria-label="Button distribution"]');distribution.value='manual';distribution.onchange();
      const exact=panel.querySelector('input[aria-label="Manual horizontal position (%) exact"]');exact.value='15';exact.onchange();
      const bar=m.draft.bars.true,pid=bar.placements[0].id;
      const order=[...m.shadowRoot.querySelectorAll('details')].find(x=>x.querySelector('summary').textContent==='Button Order');
      if(order.querySelector('[aria-label="Manual horizontal position (%)"]')||bar.exceptions[pid].anchorPercent!==15)return false;
      order.scrollIntoView();const y=scrollY;btn('Move 1 down').click();
      return Math.abs(scrollY-y)<5&&bar.placements[1].id===pid&&bar.exceptions[pid].anchorPercent===15;
    }""")
    assert ev("""async()=>{
      const target={mode:'storage',url_path:'sample-panel',title:'Sample',id:'abc'};
      const rows=[target],before={views:[{cards:[{type:'markdown',content:'keep'}]}]},after=structuredClone(before);
      after.views[0].cards.push({type:'custom:floating-nav-bar',bar_id:'top'});
      const docs={'sample-panel':structuredClone(before)}, storage={};let blocked=true,writes=0;
      const admin={user:{is_admin:true},callWS:async req=>{
        if(req.type==='lovelace/dashboards/list')return rows;
        if(req.type==='frontend/get_user_data')return {value:structuredClone(req.key?storage[req.key]??null:storage)};
        if(req.type==='frontend/set_user_data'){if(!blocked)storage[req.key]=structuredClone(req.value);return}
        if(req.type==='lovelace/config/save'){writes++;docs[req.url_path]=structuredClone(req.config);return}
        return structuredClone(docs[req.url_path])
      }};
      try{await changeDashboard(admin,target,before,after,'add');return false}catch{}
      if(writes||!sameConfig(docs[target.url_path],before))return false;
      blocked=false;await changeDashboard(admin,target,before,after,'add');
      let history=await dashboardHistory(admin);
      if(!sameConfig(history.records[0].before,before)||history.records[0].status!=='pending')return false;
      try{await changeDashboard(admin,target,before,after,'conflict');return false}catch{}
      await acceptDashboard(admin,history.records[0].id);
      await changeDashboard(admin,target,after,before,'restore',history.records[0].id);
      history=await dashboardHistory(admin);
      return sameConfig(history.records[0].before,after)&&sameConfig(docs[target.url_path],before)
    }""")
    assert ev("""()=>{m.hass=h;tab('lab');m.rememberSession();
      const panel=document.createElement('floating-nav-settings');panel.hass=h;panel.setConfig({settings:data});document.body.append(panel);
      const ok=panel._tab==='lab'&&panel._dirty&&panel.draft.motion.hideMs===1000;panel.remove();return ok}""")
    load(clean=True)
    assert ev("""async()=>{
      const target={mode:'storage',url_path:'sample-panel',title:'Sample',id:'abc'};
      const rows=[target],original=h.callWS;
      const docs={'sample-panel':{views:[{type:'sections',sections:[{type:'grid',cards:[{type:'markdown',content:'keep'}]}]}]}};
      const list=()=>docs['sample-panel'].views[0].sections[0].cards;
      h.user={is_admin:true,id:'admin'};
      h.callWS=async req=>{
        if(req.type==='lovelace/dashboards/list')return rows;
        if(req.type==='lovelace/dashboards/create'){rows.push({...req,id:'vault'});return rows.at(-1)}
        if(req.type==='lovelace/config/save'){docs[req.url_path]=structuredClone(req.config);return}
        if(req.url_path in docs)return structuredClone(docs[req.url_path]);
        return original(req)
      };
      tab('bars');
      const pause=()=>new Promise(r=>setTimeout(r,180));
      const inspect=async (value='abc')=>{
        btn('Install on dashboard…').click();await pause();
        const select=q('[aria-label="Destination dashboard"]');
        if(!select)throw Error("Missing dashboard selector: "+q("ha-card").innerText.slice(-850));
        select.value=value;select.onchange();
      };
      const install=async()=>{
        btn('Install').click();await wait();confirmEdit();await pause();
      };
      await inspect();
      const check=q('[aria-label^="Install in "]');check.checked=true;
      btn('Install').click();await wait();if(rows.length!==1||list().length!==1)return false;
      confirmEdit();await pause();
      if(list()[0].bar_id!=='true'||list()[1].content!=='keep')return false;
      if(q('a[target="_blank"]').href!=='http://localhost/sample-panel')return false;
      if(!btn('Restore previous dashboard'))return false;
      m._selected='second';m.render();await inspect();
      q('[aria-label="Operation"]').value='replace';await install();
      if(list()[0].bar_id!=='second')return false;
      m.render();await inspect();
      btn('Remove installation').click();confirmEdit();await pause();
      if(list().length!==1||list()[0].content!=='keep')return false;
      tab('advanced');btn('Load recovery history').click();await pause();
      btn('Undo change').click();await pause();confirmEdit();await pause();
      const history=await dashboardHistory(h);
      if(list()[0].bar_id!=='second'||list()[1].content!=='keep'||history.records.length!==4)return false;
      if(JSON.stringify(recoveryStore).includes('markdown'))return false;
      const independent={...h,connection:{}};
      if((await dashboardHistory(independent)).records.length!==4)return false;
      const added=history.records.at(-1),edited=structuredClone(added.after);
      edited.views[0].sections[0].cards[1].content='independent change';
      const reverted=surgicalUndo(added.before,added.after,edited);
      if(reverted.views[0].sections[0].cards[0].content!=='independent change')return false;
      rows.push({mode:'storage',url_path:'another-panel',id:'xyz',title:'Another'});
      docs['another-panel']={views:[{path:'one',cards:[]},{path:'two',cards:[]},{path:'panel',type:'panel',cards:[{type:'markdown'}]}]};
      m._selected='true';tab('bars');await inspect('*');
      const operations=[...m.shadowRoot.querySelectorAll('[aria-label="Operation"]')];
      const views=[...m.shadowRoot.querySelectorAll('[aria-label^="Install in "]')];
      if(operations.length!==1||views.length!==2)return false;
      operations[0].value='replace';
      views.forEach(x=>x.checked=true); await install();
      return (await dashboardHistory(h)).records.length===6&&docs['another-panel'].views.slice(0,2).every(v=>v.cards[0]?.type==='custom:floating-nav-bar')&&docs['another-panel'].views[2].cards[0].type==='markdown';
    }""")
    assert ev("""async()=>{
      const history=await dashboardHistory(h), pending=history.records.find(r=>r.status==='pending');
      if(!pending)return false;
      try{await deleteRecovery(h,[pending.id]);return false}catch{}
      for(const record of history.records) await updateRecovery(h,record.id,r=>r.status='resolved');
      await updateRecovery(h,pending.id,r=>r.protected=true);
      tab('advanced');btn('Load recovery history').click();await wait();
      if(!btn('Delete all backups').disabled)return false;
      const purge=[...m.shadowRoot.querySelectorAll('details')].find(d=>d.querySelector('summary').textContent==='Purge dashboard backups');
      purge.open=true;
      const checks=purge.querySelectorAll('input[type=checkbox]');
      for(const check of [...checks].slice(0,2)){check.checked=true;check.onchange()}
      btn('Delete selected').click();btn('Cancel').click();
      if((await dashboardHistory(h)).records.length!==history.records.length)return false;
      btn('Delete selected').click();confirmEdit();await wait();
      if((await dashboardHistory(h)).records.length!==history.records.length-2)return false;
      await updateRecovery(h,pending.id,r=>r.protected=false);
      btn('Load recovery history').click();await wait();
      btn('Delete all backups').click();confirmEdit();await wait();
      return (await dashboardHistory(h)).records.length===0;
    }""")
    assert ev("""async()=>{
      const phrase='a disposable fixture passphrase';
      const {records}=await dashboardHistory(h);
      if(records.length)return false;
      const original=h.callWS,legacy={id:'legacy-vault',mode:'storage',url_path:vaultPath,require_admin:true};
      const material=await crypto.subtle.importKey("raw",new TextEncoder().encode(phrase),"PBKDF2",false,["deriveKey"]);
      const earlier={
        id:'legacy-id',target:{id:'abc',url_path:'sample-panel',title:'Sample'},version:'0.4.1',
        before:{views:[{cards:[]}]},after:{views:[{cards:[{type:'custom:floating-nav-bar',bar_id:'true'}]}]},
        date:'2026-01-01T00:00:00.000Z',description:'Earlier install',status:'accepted'
      };
      const vault={views:[],floatingNavEncrypted:await sealHistory({material},[earlier],crypto.getRandomValues(new Uint8Array(16)))};
      let vaultWrites=0;
      h.callWS=async req=>{
        if(req.type==='lovelace/dashboards/list')return [...await original(req),legacy];
        if(req.url_path===vaultPath){
          if(req.type!=='lovelace/config')vaultWrites++;
          return structuredClone(vault);
        }
        return original(req);
      };
      try{await previousDashboardBackups(h,'wrong fixture passphrase');return false}catch{}
      tab('advanced');btn('Load recovery history').click();await wait();
      q('[aria-label="Previous recovery passphrase"]').value=phrase;
      btn('Import backups').click();
      for(let i=0;i<10&&!Object.values(recoveryStore).some(Boolean);i++)await wait();
      const imported=(await dashboardHistory(h)).records;
      return !vaultWrites&&imported.length===1&&sameConfig(imported[0],earlier);
    }""")
    print("Dashboard installation, restoration and purge checks passed")
    # Verify rendered controls, dropdown geometry and actual buttons, across responsive sizes.
    load()
    for width,height in [(320,660),(820,1000),(1280,740)]:
        t.set_viewport_size({"width":width,"height":height})
        for dark in [False,True]:
            t.emulate_media(color_scheme="dark" if dark else "light")
            check = ev("""async dark=>{
              h.themes.darkMode=dark;
              m.hass=h;
              for(const page of ['bars','appearance','lab','buttons','advanced','settings']){
                tab(page);
                const card=q('ha-card');
                if(card.scrollWidth>card.clientWidth+2)return [page,'overflow'];
                for(const button of m.shadowRoot.querySelectorAll('button')){
                  const r=box(button);if(!r.height||!r.width)continue;
                  const radius=getComputedStyle(button).borderTopLeftRadius;
                  if(radius!=='50%'&&parseFloat(radius)<r.height/2)return [page,button.textContent,radius];
                  if(button.classList.contains('icon-action')&&Math.abs(r.width-r.height)>1)return [page,'icon geometry',r.width,r.height];
                }
              }
              tab('buttons');
              m._button='star';m.render();
              const pick=btn('Select button');if(box(pick).width<150)return ['narrow picker'];
              pick.click();const search=q('.button-picker[open] input');
              if(!search||box(search).width<140)return ['narrow search'];
              search.value='energy';search.oninput();search.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
              if(m._button!=='energy')return ['search selection'];
              tab('bars');
              const number=q('input[aria-label="Manual horizontal position (%) exact"]');
              if(!number?.closest('.manual-positions'))return ['anchor location'];
              const bar=m.draft.bars.true, id=bar.placements[0].id;
              number.value='62.5';number.onchange();
              if(bar.exceptions[id].anchorPercent!==62.5)return ['anchor storage'];
              await m.save();
              const card=add({bar_id:'true',settings_dashboard:'test'});
              const first=()=>card.child?.shadowRoot.querySelector('.fnb-item-0');
              for(let attempt=0;attempt<12&&(!first()||getComputedStyle(first()).position!=='absolute');attempt++) await wait();
              const item=first();
              const area=item?.offsetParent;
              const left=item?parseFloat(getComputedStyle(item).left):0;
              const expected=area?.clientWidth*.625;
              const preview=m.preview.querySelector('.preview-item');
              const previewArea=preview?.offsetParent;
              const previewLeft=preview?parseFloat(getComputedStyle(preview).left):0;
              const ok=area&&previewArea&&Math.abs(left-expected)<1.5&&Math.abs(previewLeft-previewArea.clientWidth*.625)<1.5;
              const report=[left,expected,previewLeft,previewArea?.clientWidth,card.bar.textContent,card.opts?.items?.length,m._status];
              card.remove();
              return ok?true:report;
            }""",dark)
            assert check is True,(width,dark,check)
    # Existing fills are migrated once, then explicit customizations survive.
    assert ev("""()=>{
      const old=originalStarter();
      old.buttons.lights.show_background=true;
      const starter=resolve(old,{bar_id:'top'},390);
      if(starter.items.find(b=>b.key==='lights').show_background)return false;
      old.bars={top:{...old.profiles.top},custom:{name:'Custom',buttons:['lights']}};
      if(resolve(old,{bar_id:'custom'},390).items[0].show_background)return false; old.buttonFillMigration=1;
      old.bars.top.buttonOverrides={lights:{show_background:true}};
      if(!resolve(old,{bar_id:'top'},390).items.find(b=>b.key==='lights').show_background)return false;
      old.bars.top.transparentButtons=true;
      const options=resolve(old,{bar_id:'top'},390);
      const button=options.items.find(b=>b.key==='lights');
      return [false,true].every(dark=>['inactive','active','unavailable'].every(state=>buttonStyle(button,options,dark,state,'.test').includes('background:transparent!important')));
    }""")
    load()
    t.set_viewport_size({"width":390,"height":844})
    ev("scrollTo(0,document.documentElement.scrollHeight)")
    for panel in ["Button Library","Backup & Restore","Nav Bars","Appearance","Motion Lab",
                  "Button Library","Nav Bars","Configure"]:
        t.get_by_role("button",name=panel,exact=True).click(timeout=3000)
    assert ev("m._tab==='bars'&&!btn('Pin floating preview')&&m.preview.isConnected")
    assert ev("""async()=>{
      h.services={light:{turn_on:{target:{entity:[{domain:'light'}]},fields:{brightness_pct:{name:'Brightness',selector:{number:{min:0,max:100}}},rgb_color:{name:'Color',selector:{color_rgb:{}}}}}}};
      customElements.define('ha-selector',class extends HTMLElement{});
      tab('buttons');m._button='star';m.render();
      const gestures=[...m.shadowRoot.querySelectorAll('.gestures>details')];
      if(gestures.map(n=>n.querySelector('summary').firstChild.textContent.trim()).join(',')!=='Tap,Double tap,Hold')return false;
      const tap=gestures[0];
      const picker=tap.querySelector('ha-selector[aria-label="Tap action"]');
      const change=(el,value)=>el.dispatchEvent(new CustomEvent('value-changed',{detail:{value}}));
      change(picker,{action:'perform-action',perform_action:'light.turn_on',target:{entity_id:'light.example'}});
      const target=tap.querySelector('ha-selector[aria-label="Independent action target"]');
      const brightness=tap.querySelector('ha-selector[aria-label="Brightness"]');
      if(!target||!brightness)return false;
      change(target,{entity_id:['light.one','light.two'],device_id:'sample-device'});
      change(target,{entity_id:['light.two'],device_id:'sample-device'});
      if(target.value.entity_id.join(',')!=='light.two' ||
         m.draft.buttons.star.tap_action.target.entity_id.join(',')!=='light.two')return false;
      change(brightness,65);
      const bound=()=>safeButton(m.draft.buttons.star,h.states,resolve(),0).tap_action;
      if(bound().target.device_id!=='sample-device'||bound().data.brightness_pct!==65)return false;
      const mode=tap.querySelector('select[aria-label="Action target"]');
      mode.value='associated';mode.onchange();
      if(bound().target.entity_id!=='sensor.before')return false;
      const other=m.draft.buttons.star.double_tap_action;
      if(other?.target?.device_id)return false;
      m.draft.buttons.star.show_background=true;
      await m.save();await m.reload();
      return m.draft.buttons.star.show_background&&m.draft.buttons.star.tap_action.targetSource==='associated'&&m.draft.buttons.star.tap_action.data.brightness_pct===65;
    }""")
    t.emulate_media(reduced_motion="no-preference")
    assert ev("""async()=>{
      tab('lab');const demo=q('.pattern-demo');demo.open=true;
      m.labOptions.hideMs=450;m.labOptions.showMs=300;m.labOptions.idleMs=50;
      btn('Play comparison').click();
      const tracks=[...demo.querySelectorAll('.pattern-track i')];
      await new Promise(r=>setTimeout(r,140));
      const points=tracks.map(n=>box(n).x);
      if(new Set(points.map(Math.round)).size<3)return false;
      await new Promise(r=>setTimeout(r,750));
      if(!tracks.every(n=>!n.getAnimations().length))return false;
      btn('Play comparison').click();
      if(!tracks.every(n=>n.getAnimations().length===1))return false;
      window.dispatchEvent(new PageTransitionEvent('pagehide'));
      return tracks.every(n=>!n.getAnimations().length);
    }""")
    assert ev("""async()=>{
      m._screen='mobile';tab('appearance');
      const control=q('input[aria-label="Max width (px)"]');
      if(!control)return false;
      for(let n=control;n;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;
      control.scrollIntoView({block:'center'});
      for(let i=0;i<3;i++){
        const value=String(Number(control.value)+3);
        const before=m.preview.innerHTML;
        const y=scrollY,controlParent=control.closest('details');
        window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
        window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
        control.value=value;control.onchange();
        const state=JSON.stringify(m.draft),preview=m.preview.innerHTML;
        if(before===preview)return false;
        await wait();m.hass={...h};m.setConfig({settings:data});
        if(!control.isConnected||!controlParent.open||Math.abs(scrollY-y)>3||
           JSON.stringify(m.draft)!==state||m.preview.innerHTML!==preview)return false;
      }
      return true;
    }""")
    # v0.5.1: test real layout in a nested HA-like scroller behind a header,
    # including an overflow:hidden wrapper that breaks native sticky.
    load()
    t.emulate_media(reduced_motion="no-preference")
    assert ev("""()=>{const owner=document.createElement('div');
      if(!customElements.get('ha-icon'))customElements.define('ha-icon',class extends HTMLElement{
        set icon(value){this._icon=value;this.textContent=({"mdi:star":"★","mdi:energy":"⚡","mdi:eye-off-outline":"◉","mdi:eye-outline":"◎","mdi:repeat":"↻","mdi:stop":"■","mdi:restore":"↶","mdi:arrow-up":"↑","mdi:arrow-down":"↓","mdi:cog-outline":"⚙","mdi:dots-horizontal":"⋯"})[value]||"◆";this.style.alignItems="center";this.style.justifyContent="center"}
        get icon(){return this._icon}
      });
      owner.id='ha-test-scroll';owner.style.cssText='height:calc(100vh - 56px);margin-top:56px;overflow:auto';
      const wrapper=document.createElement('div');wrapper.style.overflow='hidden';
      document.body.append(owner);owner.append(wrapper);wrapper.append(m);window.owner=owner;return true}""")
    for dark in [False,True]:
        for width,height in [(320,660),(390,844),(820,1180),(1280,720),(844,390)]:
            t.set_viewport_size({"width":width,"height":height})
            for panel in ["bars","appearance","lab","buttons"]:
                check=ev("""async([panel,dark])=>{
                  h.themes.darkMode=dark;m._theme='auto';document.body.style.fontFamily='Arial,sans-serif';
                  for(const [key,value] of Object.entries({'--card-background-color':dark?'#1e2228':'#fff','--primary-text-color':dark?'#e8eaed':'#212529','--secondary-text-color':dark?'#bac1c9':'#687681','--secondary-background-color':dark?'#313740':'#eef1f5','--divider-color':dark?'#525b66':'#ccd1d6'}))m.style.setProperty(key,value);
                  document.body.style.background=dark?'#14181d':'#f4f5f7';m._global=false;m._selected='true';m._button='star';tab(panel);
                  // Give each panel enough content to exercise the sticky interval.
                  for(const d of m.shadowRoot.querySelectorAll('details.block')) d.open=true;
                  owner.scrollTop=0;await new Promise(requestAnimationFrame);
                  const dock=q('.preview-dock'),nav=q('.panel-navigation'),normal=box(dock).top,top=box(owner).top;
                  if(normal<=top||box(nav).top>=normal)return [normal,top,'initial'];
                  owner.scrollTop=normal-top+90;await new Promise(requestAnimationFrame);
                  const pinned=box(dock), navBox=box(nav);
                  if(Math.abs(pinned.top-top)>2||navBox.top>=top||!dock.hasAttribute('data-stuck')||btn('Pin floating preview'))return [pinned.top,top,navBox.top,owner.scrollTop,panel];
                  if(pinned.height>owner.clientHeight*.45+2||pinned.left<0||pinned.right>innerWidth+1)return ['dock size',pinned];
                  owner.scrollTop=0;await new Promise(requestAnimationFrame);
                  if(Math.abs(box(dock).top-normal)>2||dock.hasAttribute('data-stuck'))return ['return',box(dock).top,normal];
                  // Actual rendered geometry for visible app actions, scoped to card.
                  const bad=[...m.shadowRoot.querySelectorAll('button')].filter(b=>{
                    if(!b.getClientRects().length||b.closest('.popup')||b.closest('dialog'))return false;
                    const r=box(b),c=getComputedStyle(b);return r.width>0&&(r.left<-1||r.right>innerWidth+1||(!b.classList.contains('icon-action')&&parseFloat(c.borderTopLeftRadius)<r.height/2));
                  }).map(b=>[b.textContent,b.getAttribute('aria-label'),box(b).right]);
                  return bad.length?bad:true;
                }""",[panel,dark])
                assert check is True,(width,height,panel,dark,check)
                if (width,height) in [(390,844),(820,1180),(1280,720)] and panel in ["bars","appearance","lab","buttons"]:
                    ev("""()=>{owner.scrollTop=box(q('.preview-dock')).top-box(owner).top+95;m._updateDock()}""")
                    audit=Path(os.environ.get("AUDIT_DIR","/tmp/fnb501-audit"));audit.mkdir(exist_ok=True)
                    t.screenshot(path=str(audit/f"{width}-{panel}-{'dark' if dark else 'light'}.png"))
    # Persist the selected scope and disclosure state across both reattachment
    # and real element replacement, not only synthetic pageshow events.
    t.set_viewport_size({"width":390,"height":844})
    assert ev("""async()=>{
      m._tab='bars';m._screen='mobile';m._selected='true';m.render();
      const section=[...m.shadowRoot.querySelectorAll('details')].find(d=>d.querySelector('summary').textContent.includes('Individual button placement'));
      section.open=true;const item=section.querySelector('details');item.open=true;
      const field=item.querySelector('[aria-label="Horizontal adjustment (px)"]');field.closest('details').open=true;
      field.scrollIntoView({block:'center'});await new Promise(requestAnimationFrame);
      field.value='19';field.oninput();const y=owner.scrollTop,scope=m._renderedScope;
      const draft=m.draft,preview=m.preview;window.dispatchEvent(new PageTransitionEvent('pagehide'));
      owner.firstElementChild.removeChild(m);owner.firstElementChild.append(m);
      window.dispatchEvent(new PageTransitionEvent('pageshow'));
      if(!field.isConnected||m.draft!==draft||m.preview!==preview||!section.open||!item.open||Math.abs(owner.scrollTop-y)>3)return ['reattach',owner.scrollTop,y];
      field.value='23';field.oninput();const after=JSON.stringify(m.draft),html=m.preview.innerHTML;
      await new Promise(r=>setTimeout(r,180));m.hass={...h,connection:{}};m.setConfig({settings:data});
      if(after!==JSON.stringify(m.draft)||html!==m.preview.innerHTML||Math.abs(owner.scrollTop-y)>4)return ['late update',owner.scrollTop,y];
      m.rememberSession();const old=m,next=document.createElement('floating-nav-settings');
      next.hass=h;next.setConfig({settings:data});old.replaceWith(next);window.m=next;
      await new Promise(requestAnimationFrame);
      if(next._renderedScope!==scope||!next._dirty||after!==JSON.stringify(next.draft)||Math.abs(owner.scrollTop-y)>4)return ['reconstruct',owner.scrollTop,y,next._renderedScope,scope];
      const replacement=[...next.shadowRoot.querySelectorAll('details')].find(d=>d.dataset.sectionKey===item.dataset.sectionKey);
      if(!replacement?.open)return ['collapsed'];
      const input=replacement.querySelector('[aria-label="Horizontal adjustment (px)"]');input.value='27';input.oninput();
      if(!next.preview.innerHTML.includes('translate(27px,'))return ['stale preview'];
      await next.save();
      const installed=add({bar_id:'true',settings_dashboard:'test'});
      await wait();const verified=installed.opts?.items[0]?.offsetX===27;installed.remove();
      return verified&&JSON.stringify(data)===JSON.stringify(next.draft)&&!next._dirty;
    }""") is True
    assert ev("""async()=>{
      const draft=m.draft,old=structuredClone(data);
      old.bars.true.name='Stale server replay';
      m.setConfig({settings:old});await wait();
      if(m.draft!==draft||m.draft.bars.true.name==='Stale server replay')return false;
      const call=h.callWS;
      let finish;h.callWS=(req)=>req.type==='lovelace/config'?
        new Promise(resolve=>finish=resolve):call(req);
      m.hass=h;m.setConfig({settings:old});
      const input=m.shadowRoot.querySelector('[aria-label="Horizontal adjustment (px)"]');
      input.value='31';input.oninput();const after=JSON.stringify(m.draft);
      if(finish)finish({views:[{cards:[{type:'custom:floating-nav-settings',settings:old}]}]});
      await wait();h.callWS=call;m.hass=h;
      return JSON.stringify(m.draft)===after&&m.preview.innerHTML.includes('translate(31px,');
    }""")
    # Actual Chromium frozen lifecycle boundary, first adjustment after resume.
    cdp=t.context.new_cdp_session(t)
    import time
    for idle in [0.15,2.0]:
        cdp.send("Page.setWebLifecycleState",{"state":"frozen"})
        time.sleep(idle)
        cdp.send("Page.setWebLifecycleState",{"state":"active"})
    assert ev("""()=>{tab('appearance');const field=q('[aria-label="Max width (px)"]'),before=m.preview.innerHTML;
      field.value='331';(field.oninput||field.onchange)();return before!==m.preview.innerHTML&&m.preview.querySelector('.preview').style.width==='331px'}""")
    # Explicit navigation dropdown selection and custom fallback after rediscovery,
    # including all three gestures and durable dashboard identities.
    assert ev("""async()=>{
      if(!customElements.get('ha-selector'))customElements.define('ha-selector',class extends HTMLElement{});
      if(!customElements.get('ha-selector-ui_action'))customElements.define('ha-selector-ui_action',class extends HTMLElement{});
      m._button='star';tab('buttons');
      const gestures=[...m.shadowRoot.querySelectorAll('.gestures>details')];
      for(const [index,key] of ['tap_action','double_tap_action','hold_action'].entries()){
        const g=gestures[index];let action=g.querySelector('[aria-label="Action type"]');
        action.value='navigate';action.onchange();await wait();
        const nav=g.querySelector('select[aria-label="Navigation path"]'),custom=g.querySelector('[aria-label="Custom navigation path"]');
        nav.value='/test/one';nav.onchange();
        if(!g.querySelector('ha-selector[aria-label$="action"]')?.hidden)return false;
        if(nav.value!=='/test/one'||!custom.closest('.field').hidden||m.draft.buttons.star[key].dashboardId!=='durable')return false;
        nav.value='__custom__';nav.onchange();custom.value='/not-discovered';custom.onchange();
        if(custom.closest('.field').hidden||m.draft.buttons.star[key].navigation_path!=='/not-discovered')return false;
        nav.value='/demo';nav.onchange();
        if(!custom.closest('.field').hidden||nav.value!=='/demo'||m.draft.buttons.star[key].navigation_path!=='/demo')return false;
      }
      await m.save();m.render();await wait();
      if(![...m.shadowRoot.querySelectorAll('select[aria-label="Navigation path"]')].every(n=>n.value==='/demo')||
        ![...m.shadowRoot.querySelectorAll('[aria-label="Custom navigation path"]')].every(n=>n.closest('.field').hidden))return false;
      const action=m.draft.buttons.star.tap_action;action.navigation_path='/temporarily-unavailable';m.dirty();await m.save();m.render();await wait();
      const nav=q('select[aria-label="Navigation path"]'),custom=q('[aria-label="Custom navigation path"]');
      return nav.value==='__custom__'&&!custom.closest('.field').hidden&&custom.value==='/temporarily-unavailable';
    }""")
    # Computed animation state, not just presence of the CSS declaration.
    assert ev("""async()=>{
      const spin=q('[aria-label="Spin when active"]');spin.checked=true;spin.onchange();
      const icons=[...m.preview.querySelectorAll('ha-icon')],active=icons[1];
      if(getComputedStyle(active).animationName!=='fnb-spin'||icons[0].getAnimations().length||icons[2].getAnimations().length)return false;
      const first=getComputedStyle(active).transform;await new Promise(r=>setTimeout(r,130));
      if(first===getComputedStyle(active).transform)return false;
      spin.checked=false;spin.onchange();return !m.preview.querySelector('.item-1 ha-icon').getAnimations().length;
    }""")
    # Cycle uses the actual installed styleBar timing and both phases.
    cycle_result=ev("""async()=>{
      m._tab='lab';m._screen='mobile';m._labPosition='top';m._selected='true';m.render();
      const set=(title,value)=>{const n=q('[aria-label="'+title+'"]');n.value=String(value);(n.oninput||n.onchange)()};
      set('Scroll visibility behavior','idle');
      set('Hide duration (ms)',200);set('Return duration (ms)',300);set('Idle delay (ms)',400);
      set('Hide speed pattern','ease-in');set('Return speed pattern','ease-out');
      btn('Play animation').click();await new Promise(r=>setTimeout(r,100));
      let bar=m.preview.querySelector('.preview');
      if(!m.lab.hidden||getComputedStyle(bar).transitionDuration!=='0.2s, 0.2s'||!bar.style.transitionTimingFunction.includes('ease-in'))return ['hide',bar.style.transition,m.labOptions];
      await new Promise(r=>setTimeout(r,250));
      if(!m.lab.hidden||Math.abs(Number(getComputedStyle(bar).opacity)-m.labOptions.hiddenOpacity)>.06)return ['hidden',getComputedStyle(bar).opacity];
      await new Promise(r=>setTimeout(r,350));
      if(m.lab.hidden||!bar.style.transitionTimingFunction.includes('ease-out')||getComputedStyle(bar).transitionDuration!=='0.3s, 0.3s')return ['return',bar.style.transition];
      await new Promise(r=>setTimeout(r,350));
      if(Math.abs(Number(getComputedStyle(bar).opacity)-m.labOptions.opacity)>.06)return ['visible'];
      btn('Play animation').click();await new Promise(r=>setTimeout(r,90));
      if(!m.lab.hidden)return ['repeat'];
      set('Hide duration (ms)',350);
      return !m.lab.hidden&&m.labOptions.hideMs===350;
    }""")
    assert cycle_result is True,cycle_result
    print("v0.5.1 nested sticky, lifecycle/reconstruction, path, spin and complete-cycle checks passed")
    t.emulate_media(reduced_motion="reduce")
    assert ev("""()=>{
      tab('lab');q('.pattern-demo').open=true;btn('Play comparison').click();
      return q('.pattern-demo [role="status"]').textContent.includes('reduced-motion') &&
        !q('.pattern-demo i').getAnimations().length;
    }""")
    touch=browser.new_page(viewport={"width":320,"height":660},has_touch=True,is_mobile=True)
    touch.on("pageerror",lambda e:errors.append(str(e)))
    touch.route("**/*",lambda r:r.fulfill(body="<html><meta name='viewport' content='width=device-width,initial-scale=1'><body style='margin:0;font-family:Arial'></body></html>",content_type="text/html"))
    touch.goto("http://localhost/test/one")
    touch.add_script_tag(path=os.environ["BUBBLE_JS"],type="module")
    touch.add_script_tag(path="floating-nav-bar.js")
    touch.evaluate(fixture)
    for width,height in [(320,660),(390,844),(820,1180)]:
        touch.set_viewport_size({"width":width,"height":height})
        for dark in [False,True]:
            for panel in ["bars","appearance","lab","buttons","advanced","settings"]:
                result=touch.evaluate("""([panel,dark])=>{
                  h.themes.darkMode=dark;m._theme='auto';m._button='star';m._selected='true';
                  for(const [k,v] of Object.entries({'--card-background-color':dark?'#1e2228':'#fff','--primary-text-color':dark?'#e8eaed':'#212529','--secondary-text-color':dark?'#bac1c9':'#687681','--secondary-background-color':dark?'#313740':'#eef1f5'}))m.style.setProperty(k,v);
                  document.body.style.background=dark?'#14181d':'#f4f5f7';tab(panel);
                  for(const d of m.shadowRoot.querySelectorAll('details.block'))d.open=true;
                  const buttons=[...m.shadowRoot.querySelectorAll('button')].filter(b=>b.getClientRects().length&&!b.closest('.popup'));
                  const bad=buttons.filter(b=>{const r=box(b),style=getComputedStyle(b);
                    return r.width>0&&(r.left<-1||r.right>innerWidth+1||parseFloat(style.borderTopLeftRadius)<Math.min(r.height,r.width)/2-1)
                  }).map(b=>[b.textContent,b.getAttribute('aria-label'),box(b).right]);
                  return bad.length?bad:{coarse:matchMedia('(pointer: coarse)').matches,overflow:q('ha-card').scrollWidth>innerWidth+1};
                }""",[panel,dark])
                assert result=={"coarse":True,"overflow":False},(width,height,panel,dark,result)
    print("Coarse-pointer responsive page/button geometry checks passed")
    touch.set_viewport_size({"width":320,"height":660})
    dimensions=touch.evaluate("""()=>{
      tab('appearance');let button=btn('Save as preset');
      const s=getComputedStyle(button),p=getComputedStyle(button,'::before');
      const visiblePadding=parseFloat(s.paddingTop)+parseFloat(s.borderTopWidth)-parseFloat(p.top);
      const height=box(button).height;
      return {visiblePadding,height,line:parseFloat(s.lineHeight),radius:parseFloat(s.borderTopLeftRadius)};
    }""")
    assert dimensions['visiblePadding']==5 and dimensions['height']>=44 and dimensions['line']==20,dimensions
    print("Touch button visible padding:",dimensions)

    assert not errors,errors
    print("Browser checks passed")
