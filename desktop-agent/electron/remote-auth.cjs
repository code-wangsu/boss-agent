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
  const style=document.createElement('style');
  style.id='wangsu-native-nav-css';
  style.textContent=`#wangsu-native-project,#wangsu-local-launcher,#wangsu-desktop-download{display:none!important}
#sidebar{container-type:inline-size;container-name:wangsu-sidebar}
@container wangsu-sidebar (max-width:100px){
 #wangsu-navigation-tools{padding:8px 4px!important;margin:6px 0!important;gap:4px!important}
 .wa-tools-caption{display:none!important}
 #wangsu-navigation-tools #wangsu-sdd-launcher{font-size:0!important;height:36px!important;min-height:36px!important;padding:8px 0!important;justify-content:center!important;gap:0!important;overflow:hidden!important}
 #wangsu-navigation-tools #wangsu-sdd-launcher span,#wangsu-theme-label{display:none!important}
 #wangsu-appearance-footer{padding:8px 4px!important}
 #wangsu-theme-trigger{font-size:0!important;padding:8px 0!important;justify-content:center!important;gap:0!important;overflow:hidden!important}
 #wangsu-theme-menu{left:42px!important;bottom:0!important;top:auto!important;width:218px!important}
}`;
  document.head.append(style);
});
