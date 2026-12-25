/* Shared custom dialogs, form selection controls and calendar. No browser alert/confirm/prompt. */
(() => {
  'use strict';
  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    if (tag === 'button') el.type = 'button';
    return el;
  };
  let dialogSequence = 0;
  const scrolling = new Map();
  let oldOverflow = '';
  function lock(el) {
    if (scrolling.has(el)) return;
    if (!scrolling.size) { oldOverflow = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden'; }
    scrolling.set(el, true);
  }
  function unlock(el) {
    scrolling.delete(el);
    if (!scrolling.size) document.documentElement.style.overflow = oldOverflow;
  }
  function openLayer(el) {
    if (!el.open) { lock(el); try { el.showModal(); } catch (error) { unlock(el); throw error; } }
  }
  function closeLayer(el) {
    if (el.open) el.close();
    unlock(el);
  }
  function openDialog({title='提示', message='', tone='info', icon, content, actions, cancelValue=null, focusSelector} = {}) {
    return new Promise(resolve => {
      const dlg = make('dialog','nu-dialog');
      const id = 'nu-dialog-title-' + ++dialogSequence;
      dlg.dataset.tone = tone;
      dlg.setAttribute('aria-labelledby',id);
      const shell = make('div','nu-dialog-shell');
      const head = make('div','nu-dialog-head');
      const symbol = make('span','nu-dialog-symbol',icon || (tone === 'danger' || tone === 'warning' ? '!' : 'i'));
      symbol.setAttribute('aria-hidden','true');
      const heading = make('h2','nu-dialog-title',title); heading.id = id;
      head.append(symbol,heading);
      const close = make('button','nu-dialog-close','×'); close.setAttribute('aria-label','關閉');
      const body = make('div','nu-dialog-body');
      if (message) { const paragraph=make('p','nu-dialog-message',String(message)); paragraph.id=id+'-message'; dlg.setAttribute('aria-describedby',paragraph.id); body.append(paragraph); }
      const footer = make('div','nu-dialog-actions');
      shell.append(close,head,body,footer); dlg.append(shell);
      let settled = false, value = cancelValue;
      const previous = document.activeElement;
      const finish = (result=cancelValue) => { if(settled)return; value=result; if(dlg.open) closeLayer(dlg); else cleanup(); };
      function cleanup() {
        if(settled)return; settled=true; unlock(dlg); dlg.remove();
        if(previous?.isConnected && typeof previous.focus==='function') previous.focus({preventScroll:true});
        resolve(value);
      }
      close.onclick=()=>finish();
      dlg.addEventListener('cancel',e=>{e.preventDefault();finish();});
      dlg.addEventListener('close',cleanup,{once:true});
      dlg.addEventListener('click',e=>{if(e.target===dlg)finish();});
      if(content)content(body,finish,dlg);
      const list = actions === undefined ? [{label:'知道了',primary:true,value:true}] : actions;
      for (const a of list) {
        const btn = make('button',a.primary?'nu-primary':'',a.label);
        btn.onclick=()=>a.onClick ? a.onClick(finish,body,btn) : finish(a.value);
        footer.append(btn);
      }
      if(!list.length) footer.hidden=true;
      document.body.append(dlg);
      openLayer(dlg);
      const focus = focusSelector ? focusSelector.split(',').map(selector=>dlg.querySelector(selector.trim())).find(Boolean) || close : (footer.querySelector('button') || close);
      focus?.focus({preventScroll:true});
      if(focus?.classList.contains('nu-option')) focus.scrollIntoView({block:'nearest'});
    });
  }
  function alert(message) { return openDialog({title:'操作提示',message}); }
  function confirm(message, {title='確認操作',label='確定',danger=false}={}) {
    return openDialog({title,message,tone:danger?'danger':'warning',cancelValue:false,actions:[{label:'取消',value:false},{label,primary:true,value:true}]});
  }
  function manualCopy(message,text) {
    return openDialog({title:'複製內容',message,icon:'↗',content(body){
      const el=make('textarea','nu-copy-field'); el.readOnly=true; el.value=String(text||''); el.setAttribute('aria-label','待複製內容'); body.append(el);
    },focusSelector:'.nu-copy-field',actions:[{label:'關閉',value:false},{label:'複製',primary:true,onClick:async(finish,body,btn)=>{
      const el=body.querySelector('textarea'); el.focus();el.select();
      try { await navigator.clipboard.writeText(el.value); finish(true); }
      catch (_) { try { if(document.execCommand('copy')) {finish(true);return;} }catch(_){} btn.textContent='請長按或手動複製'; }
    }}]});
  }
  const iconHTML = {
    select:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    date:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h2m4 0h2m-8 4h2"/></svg>'
  };
  function controlLabel(el) {
    if(el.id==='sort')return '排序方式';
    if(el.id==='date')return '服務日期';
    const label=el.labels?.[0] || (el.previousElementSibling?.tagName==='LABEL'?el.previousElementSibling:null);
    return el.getAttribute('aria-label') || label?.textContent.trim() || '選擇項目';
  }
  function watchProperty(el,property,sync) {
    const descriptor=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),property);
    if(!descriptor?.get||!descriptor?.set)return;
    Object.defineProperty(el,property,{configurable:true,get(){return descriptor.get.call(this)},set(v){descriptor.set.call(this,v);sync();}});
  }
  function chooseOption(el) {
    openDialog({title:controlLabel(el),icon:'≡',actions:[],content(body,finish){
      const list=make('div','nu-option-list'); list.setAttribute('role','radiogroup');list.setAttribute('aria-label',controlLabel(el));
      Array.from(el.options).forEach((opt,i)=>{
        if(opt.hidden) return;
        const selected=i===el.selectedIndex;
        const btn=make('button','nu-option');btn.setAttribute('role','radio');btn.setAttribute('aria-checked',String(selected));btn.disabled=opt.disabled||opt.parentElement?.disabled;
        btn.append(make('span','',opt.textContent.trim()),make('span','nu-option-check',selected?'✓':''));
        btn.onclick=()=>finish(i);
        list.append(btn);
      });
      list.addEventListener('keydown',e=>{
        if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
        const enabled=Array.from(list.querySelectorAll('button:not(:disabled)'));if(!enabled.length)return;
        const current=enabled.indexOf(document.activeElement);let next=current;
        if(e.key==='Home')next=0;else if(e.key==='End')next=enabled.length-1;else if(e.key==='ArrowDown')next=(current+1)%enabled.length;else next=(current+enabled.length-1)%enabled.length;
        e.preventDefault();enabled[next]?.focus();
      });
      body.append(list);
    },focusSelector:'.nu-option[aria-checked=true]:not(:disabled), .nu-option:not(:disabled)'}).then(index=>{
      if(index===null || index===undefined || !el.isConnected) return;
      el.selectedIndex=index; el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
    });
  }
  const pad=n=>String(n).padStart(2,'0');
  const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const parse=value=>{
    const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value||'');
    if(!m)return null;
    const d=new Date(Number(m[1]),Number(m[2])-1,Number(m[3]));
    return iso(d)===value?d:null;
  };
  function chooseDate(el) {
    let selected=el.value;
    let view=parse(selected)||new Date();
    view=new Date(view.getFullYear(),view.getMonth(),1);
    openDialog({title:controlLabel(el),icon:'▦',content(body,finish){
      const entry=make('div','nu-date-entry'), input=make('input');input.type='text';input.placeholder='YYYY-MM-DD';input.value=selected;input.setAttribute('aria-label','手動輸入日期');input.inputMode='numeric';input.maxLength=10;
      const today=make('button','','今天');entry.append(input,today);
      const error=make('div','nu-inline-error');error.setAttribute('role','status');
      const nav=make('div','nu-calendar-nav'),prev=make('button','','‹'),next=make('button','','›'),caption=make('span');
      prev.setAttribute('aria-label','上個月');next.setAttribute('aria-label','下個月');nav.append(prev,caption,next);
      const grid=make('div','nu-calendar-grid');
      function render(){
        caption.textContent=view.getFullYear()+' 年 '+(view.getMonth()+1)+' 月';
        grid.replaceChildren();
        for(const weekday of ['日','一','二','三','四','五','六'])grid.append(make('span','nu-calendar-week',weekday));
        for(let i=0;i<view.getDay();i++)grid.append(make('span'));
        const count=new Date(view.getFullYear(),view.getMonth()+1,0).getDate();
        for(let i=1;i<=count;i++){
          const value=iso(new Date(view.getFullYear(),view.getMonth(),i));
          const btn=make('button','nu-calendar-day',String(i));
          btn.setAttribute('aria-label',value);btn.setAttribute('aria-pressed',String(value===selected));
          if(value===selected)btn.classList.add('selected');if(value===iso(new Date()))btn.classList.add('today');
          btn.onclick=()=>{selected=value;input.value=value;error.textContent='';render();};grid.append(btn);
        }
      }
      prev.onclick=()=>{view=new Date(view.getFullYear(),view.getMonth()-1,1);render();};
      next.onclick=()=>{view=new Date(view.getFullYear(),view.getMonth()+1,1);render();};
      today.onclick=()=>{const now=new Date();selected=iso(now);input.value=selected;view=new Date(now.getFullYear(),now.getMonth(),1);error.textContent='';render();};
      input.addEventListener('input',()=>{if(/^\d{8}$/.test(input.value))input.value=input.value.slice(0,4)+'-'+input.value.slice(4,6)+'-'+input.value.slice(6);const d=parse(input.value);if(d){selected=input.value;view=new Date(d.getFullYear(),d.getMonth(),1);error.textContent='';render();}});
      input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();body.closest('dialog').querySelector('.nu-primary').click();}});
      body.append(entry,error,nav,grid);render();
    },actions:[{label:'清除',value:''},{label:'確定日期',primary:true,onClick(finish,body){
      const value=body.querySelector('input').value.trim();if(!parse(value)){body.querySelector('.nu-inline-error').textContent='請輸入有效日期，例如 2026-12-25，或從月曆選擇。';return;}finish(value);
    }}],focusSelector:'.nu-calendar-day.selected, .nu-calendar-day.today, .nu-calendar-nav button'}).then(value=>{
      if(value===null||value===undefined||!el.isConnected)return;el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
    });
  }
  function enhance(el) {
    if(el.dataset.nuEnhanced||el.multiple||el.size>1)return;
    el.dataset.nuEnhanced='1';
    const isDate=el.type==='date';
    const trigger=make('button','nu-field-trigger'); trigger.setAttribute('aria-haspopup','dialog'); trigger.setAttribute('data-nu-control','');
    const label=make('span','nu-field-trigger-label'),icon=make('span','nu-field-icon');
    icon.innerHTML=iconHTML[isDate?'date':'select'];trigger.append(label,icon);
    function sync(){
      const val=isDate ? (parse(el.value)?el.value.replace(/-/g,' / '):'請選擇日期') : (el.options[el.selectedIndex]?.textContent.trim()||'請選擇');
      if(label.textContent!==val)label.textContent=val;
      trigger.classList.toggle('is-placeholder',!el.value);
      trigger.disabled=el.disabled;
      trigger.setAttribute('aria-label',controlLabel(el)+'：'+val);
    }
    el.classList.add('nu-native-control');el.tabIndex=-1;
    el.insertAdjacentElement('afterend',trigger);
    trigger.onclick=()=>isDate?chooseDate(el):chooseOption(el);
    if(el.labels)for(const l of el.labels){l.addEventListener('click',e=>{if(e.target!==trigger){e.preventDefault();trigger.click();}});}
    el.addEventListener('change',sync);el.addEventListener('input',sync);
    watchProperty(el,'value',sync);if(!isDate)watchProperty(el,'selectedIndex',sync);
    new MutationObserver(sync).observe(el,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','selected','value','label','hidden']});
    sync();
  }
  function enhanceFileLabels(root) {
    if(root.matches?.('label:has(input[type=file])')) mark(root);
    root.querySelectorAll?.('label:has(input[type=file])').forEach(mark);
    function mark(label){if(label.dataset.nuFile)return;label.dataset.nuFile='1';const input=label.querySelector('input[type=file]');
      if(input.classList.contains('hidden')) {label.tabIndex=0;label.setAttribute('role','button');label.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();input.click();}});}
    }
  }
  function labelInputs(root) {
    const fields = [];
    if(root.matches?.('input,textarea')) fields.push(root);
    fields.push(...(root.querySelectorAll?.('input,textarea')||[]));
    for(const field of fields){
      if(field.getAttribute('aria-label')||field.labels?.length||field.type==='hidden')continue;
      const prev=field.previousElementSibling;
      const label=prev?.tagName==='LABEL'?prev.textContent.trim():field.placeholder;
      if(label)field.setAttribute('aria-label',label);
    }
  }
  function scan(root) {
    if(root.matches?.('select,input[type=date]'))enhance(root);
    root.querySelectorAll?.('select,input[type=date]').forEach(enhance);
    enhanceFileLabels(root);labelInputs(root);
  }
  function customizeSearch(){
    const field=document.querySelector('#filters input[type=search]');
    if(!field)return;
    const wrap=make('div','nu-search-wrap'),clear=make('button','nu-search-clear','×');
    clear.setAttribute('aria-label','清除搜尋');
    field.parentNode.insertBefore(wrap,field);wrap.append(field,clear);
    const sync=()=>{clear.hidden=!field.value;};
    clear.onclick=()=>{field.value='';field.dispatchEvent(new Event('input',{bubbles:true}));field.focus();};
    field.addEventListener('input',sync);field.addEventListener('change',sync);watchProperty(field,'value',sync);sync();
  }
  function init(){
    customizeSearch();scan(document);
    new MutationObserver(changes=>{for(const m of changes)for(const n of m.addedNodes)if(n.nodeType===1)scan(n);}).observe(document.body,{childList:true,subtree:true});
  }
  window.NUUI={alert,confirm,manualCopy,openDialog,openLayer,closeLayer,unlock};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
