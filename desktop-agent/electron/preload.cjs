const {contextBridge,ipcRenderer}=require('electron');
const invoke=channel=>(...args)=>ipcRenderer.invoke(channel,...args);
contextBridge.exposeInMainWorld('desktop',Object.freeze(Object.fromEntries(['login','logout','models','openProject','list','read','stage','apply','reject','restore','run','cancel','web','saveSession','loadSession','command','stopCommand'].map(name=>[name,invoke('desktop:'+name)]))));
contextBridge.exposeInMainWorld('desktopEvents',{subscribe(callback){const listener=(_event,value)=>callback(value);ipcRenderer.on('desktop:progress',listener);return ()=>ipcRenderer.removeListener('desktop:progress',listener);}});
