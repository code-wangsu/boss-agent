/* One model selector, one assistant heading, and sidebar workspace tools. */
(() => {
  if(window.wangsuInterfacePolish)return;
  window.wangsuInterfacePolish=true;
  const link=document.createElement('link');link.rel='stylesheet';link.href='/static/wangsu/interface-polish.css?v=20261205-4';document.head.append(link);
  const cleared=new WeakSet();
  function clearTemporaryModel(eventTarget){
    document.querySelectorAll('#message-input-container button[aria-label],.message-input-container button[aria-label]').forEach(button=>{
      if(!/Remove Selected Model|(?:移除|删除|取消).*模型/i.test(button.getAttribute('aria-label')||''))return;
      if(button===eventTarget||button.contains(eventTarget)||cleared.has(button))return;
      cleared.add(button);button.click();
    });
  }
  function navigation(){
    const sidebar=document.getElementById('sidebar');if(!sidebar)return;
    const updateCollapsed=()=>{const value=String(sidebar.getBoundingClientRect().width<100);if(sidebar.dataset.waCollapsed!==value)sidebar.dataset.waCollapsed=value;};
    if(!sidebar.dataset.waObserved){sidebar.dataset.waObserved='true';new ResizeObserver(updateCollapsed).observe(sidebar);}updateCollapsed();
    const workspace=sidebar.querySelector('#sidebar-workspace-button');
    let tools=document.getElementById('wangsu-navigation-tools');
    if(!tools){tools=document.createElement('section');tools.id='wangsu-navigation-tools';tools.setAttribute('aria-label','项目开发');const caption=document.createElement('div');caption.className='wa-tools-caption';caption.textContent='项目开发';tools.append(caption);}
    // The native workspace link sits in a horizontal row. Insert AFTER that row,
    // never inside it: inserting inside squeezed the original link into vertical text.
    const row=workspace?.parentElement;
    const host=row?.parentElement;
    if(host&&row!==sidebar){if(tools.parentElement!==host||tools.previousElementSibling!==row)row.insertAdjacentElement('afterend',tools);}
    else if(tools.parentElement!==sidebar)sidebar.append(tools);
    for(const id of ['wangsu-sdd-launcher','wangsu-desktop-download','wangsu-native-project']){const control=document.getElementById(id);if(control&&control.parentElement!==tools)tools.append(control);}
    let footer=document.getElementById('wangsu-appearance-footer');
    if(!footer){footer=document.createElement('div');footer.id='wangsu-appearance-footer';footer.setAttribute('aria-label','界面主题');sidebar.append(footer);}
    const theme=document.getElementById('wangsu-theme');if(theme&&theme.parentElement!==footer)footer.append(theme);
    document.getElementById('wangsu-mobile-tools')?.remove();
  }
  function duplicateHeadings(){
    document.querySelectorAll('[id="response-content-container"],.response-content-container').forEach(container=>{
      const rows=[...container.querySelectorAll('.markdown-prose p')].filter(p=>p.querySelector('strong')&&p.querySelector('img[src*="model/profile/image"][src*="sdd_"]')&&p.textContent.length<150);
      rows.forEach(row=>row.classList.toggle('wa-duplicate-speaker',rows.length===1));
    });
  }
  let scheduled=false;
  function refresh(){scheduled=false;navigation();clearTemporaryModel();duplicateHeadings();}
  new MutationObserver(()=>{if(!scheduled){scheduled=true;requestAnimationFrame(refresh);}}).observe(document.body,{childList:true,subtree:true});
  document.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing)clearTemporaryModel(event.target);},true);
  document.addEventListener('click',event=>{if(event.target.closest?.('#message-input-container,.message-input-container'))clearTemporaryModel(event.target);},true);
  refresh();
})();
