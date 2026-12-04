/* Remote content can report its own session/theme, but cannot invoke local file APIs. */
const {ipcRenderer}=require('electron');
let previousToken,previousTheme;
function report(){
  try{
    const token=localStorage.getItem('token')||'';
    if(token!==previousToken){previousToken=token;ipcRenderer.send('cloud:session',token);}
    const theme=document.documentElement.dataset.wangsuTheme;
    if(['blue','dark','mint'].includes(theme)&&theme!==previousTheme){previousTheme=theme;ipcRenderer.send('cloud:theme',theme);}
  }catch{}
}
window.addEventListener('DOMContentLoaded',()=>{
  report();setInterval(report,1000);
  // Same Wangsu navigation; the desktop project entry stays inside the application.
  let queued=false;
  const mount=()=>{queued=false;const host=document.getElementById('wangsu-navigation-tools')||document.getElementById('sidebar');if(!host)return;if(!document.getElementById('wangsu-native-nav-css')){const style=document.createElement('style');style.id='wangsu-native-nav-css';style.textContent='#wangsu-local-launcher,#wangsu-desktop-download{display:none!important}';document.head.append(style);}if(document.getElementById('wangsu-native-project'))return;const button=document.createElement('button');button.id='wangsu-native-project';button.type='button';button.textContent='本地项目开发';button.style.cssText='display:flex;align-items:center;width:100%;padding:12px 14px;min-height:42px;border:1px solid var(--wa-border);border-radius:10px;background:var(--wa-raised);color:var(--wa-text);font:inherit;cursor:pointer;margin:8px 0';button.onclick=()=>ipcRenderer.send('cloud:local');host.append(button);};
  new MutationObserver(()=>{if(!queued){queued=true;requestAnimationFrame(mount);}}).observe(document.body,{childList:true,subtree:true});mount();
});
