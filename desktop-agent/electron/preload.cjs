const {contextBridge,ipcRenderer}=require('electron');
const invoke=channel=>(...args)=>ipcRenderer.invoke(channel,...args);
contextBridge.exposeInMainWorld('desktop',Object.freeze(Object.fromEntries(['session','surface','theme','web','reloadCloud','models','openProject','list','read','stage','apply','reject','restore','run','cancel','saveSession','loadSession','command','stopCommand','specStatus','approveSpec','cloudChanges','importSpec'].map(name=>[name,invoke('desktop:'+name)]))));
contextBridge.exposeInMainWorld('desktopEvents',{subscribe(callback){const listener=(_event,value)=>callback(value);ipcRenderer.on('desktop:progress',listener);return ()=>ipcRenderer.removeListener('desktop:progress',listener);}});
