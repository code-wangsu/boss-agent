import {WebContentsView,session,app,dialog} from 'electron';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {X509Certificate} from 'node:crypto';
import {fileURLToPath} from 'node:url';

export class CloudView {
  constructor(window,service,callbacks){this.window=window;this.service=service;this.callbacks=callbacks;this.visible=true;this.view=null;}
  async init(configRoot){
    const cloudSession=session.fromPartition('persist:wangsu-web');
    const certificate=new X509Certificate(await readFile(path.join(configRoot,'server-cert.pem')));
    cloudSession.setCertificateVerifyProc((request,callback)=>{
      try{if(request.hostname===this.service.origin.hostname&&new X509Certificate(request.certificate.data).fingerprint256===certificate.fingerprint256)return callback(0);}catch{}
      callback(-3);
    });
    cloudSession.setPermissionRequestHandler(async(contents,permission,callback)=>{
      const url=contents?.getURL()||'';
      // Preserve the web microphone feature, and require the OS permission if needed.
      if(!this.sameOrigin(url)||permission!=='media')return callback(false);
      const result=await dialog.showMessageBox(this.window,{message:'允许 Wangsu 使用麦克风或摄像头？',detail:'用于你在应用中主动发起的语音或视频功能。',buttons:['不允许','允许'],defaultId:0,cancelId:0});
      callback(result.response===1);
    });
    this.view=new WebContentsView({webPreferences:{session:cloudSession,preload:path.join(path.dirname(fileURLToPath(import.meta.url)),'remote-auth.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false}});
    this.window.contentView.addChildView(this.view);
    this.resize();
    const contents=this.view.webContents;
    contents.setWindowOpenHandler(({url})=>{if(this.sameOrigin(url))void contents.loadURL(url);return {action:'deny'};});
    contents.on('will-navigate',(event,url)=>{if(!this.sameOrigin(url))event.preventDefault();});
    contents.on('will-redirect',(event,url)=>{if(!this.sameOrigin(url))event.preventDefault();});
    contents.on('did-start-loading',()=>this.callbacks.loading({loading:true}));
    contents.on('did-stop-loading',()=>this.callbacks.loading({loading:false}));
    contents.on('did-fail-load',(_event,code,message,_url,isMainFrame)=>{if(isMainFrame&&code!==-3)this.callbacks.loading({loading:false,error:message});});
    cloudSession.on('will-download',(_event,item,webContents)=>{
      if(webContents!==contents)return;
      item.setSaveDialogOptions({defaultPath:path.join(app.getPath('downloads'),path.basename(item.getFilename()))});
    });
    this.window.on('resize',()=>this.resize());
    this.window.on('closed',()=>{if(!contents.isDestroyed())contents.close();});
    await contents.loadURL(this.service.origin.href);
  }
  sameOrigin(url){try{return new URL(url).origin===this.service.origin.origin;}catch{return false;}}
  validSender(event){return this.view&&event.sender===this.view.webContents&&event.senderFrame===this.view.webContents.mainFrame&&this.sameOrigin(event.senderFrame.url);}
  resize(){if(!this.view)return;const [width,height]=this.window.getContentSize();this.view.setBounds({x:0,y:52,width,height:Math.max(0,height-52)});}
  show(visible){this.visible=visible;this.view?.setVisible(visible);if(visible)this.view?.webContents.focus();}
  async open(page){this.show(true);const routes={chat:'/',admin:'/admin/users/overview'};if(Object.hasOwn(routes,page)){if(page==='admin'||new URL(this.view.webContents.getURL()).pathname.startsWith('/admin'))await this.view.webContents.loadURL(new URL(routes[page],this.service.origin).href);return;}
    const tab={sdd:'changes',models:'models',repos:'repos',usage:'usage'}[page];
    if(tab)await this.view.webContents.executeJavaScript(`window.wangsuSDD?.open(${JSON.stringify(tab)})`);
  }
  async theme(value){if(!['blue','dark','mint'].includes(value))return;await this.view.webContents.executeJavaScript(`document.querySelector('.wa-theme-option[data-theme="${value}"]')?.click()`);}
}
