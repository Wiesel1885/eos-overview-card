import asyncio, os
from pathlib import Path
from playwright.async_api import async_playwright
P=Path(__file__).parent
async def main():
 async with async_playwright() as pw:
  b=await pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
  page=await b.new_page();await page.goto('about:blank');await page.add_script_tag(path=str(P.parent / 'eos-overview-card.js'))
  results=await page.evaluate('''async () => {
   const now=Date.now(),ts=d=>new Date(now+d).toISOString(),results=[];
   const plan={generated_at:ts(-60000),valid_from:ts(-3600000),valid_until:ts(3600000),instructions:[{resource_id:'battery',type:'FRBCInstruction',execution_time:ts(-60000),operation_mode_id:'SELF_CONSUMPTION'},{resource_id:'battery',type:'FRBCInstruction',execution_time:ts(60000),operation_mode_id:'FORCED_CHARGE'}]};
   const base={state:'online',attributes:{ems_mode:'OPTIMIZATION',checked_at:ts(0),plan,plan_http_status:200}};
   const metric=(state,unit)=>({state,attributes:{unit_of_measurement:unit},last_updated:ts(-60000)});
   const run=(name,entity,expected,forbidden,extra={},config={})=>{
    const c=document.createElement('eos-overview-card');c.setConfig({entity:'sensor.eos',language:'en',solar_entities:['sensor.a','sensor.b'],grid_entity:'sensor.grid',battery_entity:'sensor.soc',price_entity:'sensor.price',...config});
    c.hass={language:'en',config:{time_zone:'Europe/Berlin'},states:{'sensor.eos':entity,'sensor.a':metric('1','kW'),'sensor.b':metric('200','W'),'sensor.grid':metric('-100','W'),'sensor.soc':metric('90','%'),'sensor.price':metric('.3266','EUR/kWh'),...extra}};
    document.body.replaceChildren(c);const text=c.shadowRoot.textContent;if(!text.includes(expected)||(forbidden&&text.includes(forbidden)))throw Error(name+': '+text);results.push(name);return c;
   };
   run('current not future',base,'Use solar at home');
   run('solar unit conversion',base,'1,200 W');
   run('price conversion',base,'32.66 ct/kWh');
   run('missing status',null,'Connect EOS','Use solar at home');
   run('offline',{...base,state:'unavailable'},'EOS unavailable','Use solar at home');
   run('stale',{...base,attributes:{...base.attributes,checked_at:ts(-121000)}},'Status stale','Use solar at home');
   run('future clock',{...base,attributes:{...base.attributes,checked_at:ts(10000)}},'Status stale','Use solar at home');
   run('missing plan',{...base,attributes:{...base.attributes,plan:null,plan_http_status:404}},'No energy plan yet');
   run('failed plan',{...base,attributes:{...base.attributes,plan:null,plan_http_status:0}},'Plan could not be retrieved');
   for(const [name,patch,text] of [['expired',{valid_until:ts(-1)},'Plan expired'],['future',{valid_from:ts(1000)},'Plan starts later'],['malformed',{instructions:{}},'Plan incomplete'],['invalid-date',{valid_until:'garbage'},'Plan incomplete']])run(name,{...base,attributes:{...base.attributes,plan:{...plan,...patch}}},text,'Use solar at home');
   run('unavailable solar',base,'Source unavailable','1,200 W',{'sensor.b':metric('unavailable','W')});
   run('empty numeric solar',base,'Source unavailable','1,000 W',{'sensor.b':metric('','W')});
   run('wrong solar unit',base,'Check unit or value range','1,200 W',{'sensor.b':metric('200','kWh')});
   run('soc out of range',base,'Check unit or value range','101 %',{'sensor.soc':metric('101','%')});
   const c=run('safe title',base,'<img src=x onerror=alert(1)>',null,{}, {title:'<img src=x onerror=alert(1)>',url:'//evil.test'});if(c.shadowRoot.querySelector('img,a'))throw Error('unsafe markup/link');
   c.shadowRoot.querySelector('details').open=true;c.render();if(!c.shadowRoot.querySelector('details').open)throw Error('details lost');results.push('details persist');
   let clicked;c.addEventListener('hass-more-info',e=>clicked=e.detail.entityId);c.shadowRoot.querySelector('button').click();if(clicked!=='sensor.grid')throw Error('more-info');results.push('more-info');
   const editor=await customElements.get('eos-overview-card').getConfigElement();editor.setConfig({entity:'sensor.eos'});editor.hass={language:'en',states:{}};let cfg;editor.addEventListener('config-changed',e=>cfg=e.detail.config);editor.shadowRoot.querySelector('ha-form').dispatchEvent(new CustomEvent('value-changed',{detail:{value:{entity:'sensor.other'}}}));if(cfg.entity!=='sensor.other')throw Error('editor');results.push('editor event');
   return results;
  }''')
  await b.close();print(len(results),'checks passed')
asyncio.run(main())
