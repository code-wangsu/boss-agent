import {app,BrowserWindow,dialog,ipcMain} from 'electron';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {Workspace,hash} from './workspace.mjs';
import {Service} from './service.mjs';
import {SpecPolicy} from './spec-policy.mjs';
import {CloudView} from './cloud-view.mjs';

if(!app.isPackaged&&process.env.WANGSU_PREVIEW_DATA)app.setPath('userData',process.env.WANGSU_PREVIEW_DATA);
const here=path.dirname(fileURLToPath(import.meta.url));
const configRoot=app.isPackaged?path.join(process.resourcesPath,'config'):path.join(here,'../resources');
let win,workspace,service,policy,cloud,device,user=null,running='',generation=0,authTicket=0,commandProcess=null;
let surface='cloud',theme='blue',cloudState={loading:true,error:''};
const send=value=>{if(win&&!win.isDestroyed())win.webContents.send('desktop:progress',value);};
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function disconnect(){
  generation++;
  if(running)await service.api('/local/runs/'+running+'/cancel',{}).catch(()=>{});
  running='';
  if(commandProcess)commandProcess.kill();
  const old=device;device=null;
  if(old)await service.request('/sdd-api/local/disconnect',{device:old.id},'POST',old.secret).catch(()=>{});
}
async function poll(epoch){
  while(device&&epoch===generation){
    const active=device;
    try{
      const {command}=await service.request('/sdd-api/local/poll',{device:active.id},'POST',active.secret);
      if(epoch!==generation)return;
      if(command){
        let response;
        try{
          if(Date.now()>command.expires*1000)throw Error('操作已过期');
          let data;
          if(command.op==='list')data=await workspace.list(command.path||'.');
          else if(command.op==='read')data=await workspace.read(command.path);
          else throw Error('文件修改只能在桌面差异审阅区确认');
          response={ok:true,data};
        }catch(error){response={ok:false,error:error.message};}
        await service.request('/sdd-api/local/result',{device:active.id,request_id:command.id,...response},'POST',active.secret);
      }
    }catch(error){send({kind:'connection',message:error.message});}
    await sleep(700);
  }
}
function handle(name,fn){
  ipcMain.handle('desktop:'+name,async(event,...args)=>{
    if(event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame)throw Error('未授权的调用');
    return fn(...args);
  });
}
async function confirm(message,detail){
  const result=await dialog.showMessageBox(win,{type:'question',buttons:['取消','确认'],defaultId:0,cancelId:0,message,detail});
  return result.response===1;
}
function showSurface(value){
  if(!['cloud','local'].includes(value))throw Error('工作空间无效');
  surface=value;cloud.show(value==='cloud');send({kind:'surface',surface});
}
async function syncSession(token){
  if(typeof token!=='string'||token.length>8192||token===service.token)return;
  const ticket=++authTicket;
  if(!token){await disconnect();service.token='';user=null;workspace.root=null;workspace.pending.clear();policy=new SpecPolicy(workspace);send({kind:'auth',user:null});return;}
  try{
    const profile=await service.request('/api/v1/auths/',undefined,'GET',token);
    if(ticket!==authTicket)return;
    if(!profile.id||!['admin','user'].includes(profile.role))throw Error('账号尚未获得访问权限');
    if(user?.id!==profile.id){await disconnect();workspace.root=null;workspace.pending.clear();policy=new SpecPolicy(workspace);}
    service.token=token;user={id:profile.id,name:profile.name,email:profile.email,role:profile.role};
    send({kind:'auth',user});
  }catch(error){if(ticket===authTicket)send({kind:'auth-error',message:error.message});}
}
async function runAgent({prompt,connectionId,currentFile,mode='plan',history=''}){
  if(!device||!user)throw Error('请先登录并打开项目');
  if(running)throw Error('已有任务正在运行');
  if(typeof prompt!=='string'||!prompt.trim()||prompt.length>8000)throw Error('需求不能为空且不得超过 8000 字');
  if(!['plan','code'].includes(mode))throw Error('工作模式无效');
  if(mode==='code')await policy.assertApproved();else policy.revise(prompt);
  send({kind:'spec',...(await policy.status())});
  workspace.pending.clear();
  const instruction=policy.instruction(mode,prompt,String(history).slice(-2500));
  if(instruction.length>12000)throw Error('累计需求超过上下文限制，请新建变更或精简需求');
  const epoch=generation;
  const result=await service.api('/local/agent',{device:device.id,prompt:instruction,connection_id:connectionId||null,current_file:currentFile||''});
  running=result.id;let interruptions=0;
  try{
    while(running===result.id&&epoch===generation){
      let state;
      try{state=await service.api('/local/runs/'+result.id);interruptions=0;}
      catch(error){if(error.retryable&&interruptions++<20){send({kind:'connection',message:'服务连接短暂中断，正在恢复当前任务；规范和审阅方案会保留。'});await sleep(1000);continue;}throw error;}

      send({kind:'run',...state});
      if(state.state!=='running'){
        // Older backends sometimes report a clarification as a tool-format failure.
        if(state.state==='failed'&&/未提供有效的文件读取步骤/.test(state.error||'')&&state.logs?.length){state.state='complete';state.summary=state.logs.at(-1);}
        if(state.state==='failed')throw Error(state.error||'任务失败');
        if(state.changes?.length){
          if(mode==='plan')policy.checkPlan(state.changes);
          else{
            await policy.assertApproved();
            if(state.changes.some(file=>file.path.startsWith(policy.base)))throw Error('实现阶段不能变更已批准规范，请返回需求设计重新审阅');
          }
          state.review=await workspace.stage(state.changes);
        }
        return state;
      }
      await sleep(800);
    }
    throw Error('任务已停止');
  }finally{if(running===result.id)running='';}
}
async function create(){
  const config=JSON.parse(await readFile(path.join(configRoot,'server.json'),'utf8'));
  service=new Service(config.url,path.join(configRoot,'server-cert.pem'));
  workspace=new Workspace(path.join(app.getPath('userData'),'backups'));policy=new SpecPolicy(workspace);
  win=new BrowserWindow({title:'Wangsu-agent',width:1480,height:980,minWidth:1050,minHeight:720,backgroundColor:'#070e1d',autoHideMenuBar:true,webPreferences:{preload:path.join(here,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true}});
  win.setMenuBarVisibility(false);
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',event=>event.preventDefault());
  cloud=new CloudView(win,service,{loading:value=>{cloudState=value;send({kind:'cloud',...value});}});
  ipcMain.on('cloud:session',(event,token)=>{if(cloud.validSender(event))void syncSession(token);});
  ipcMain.on('cloud:theme',(event,value)=>{if(cloud.validSender(event)&&['blue','dark','mint'].includes(value)){theme=value;send({kind:'theme',theme});}});
  ipcMain.on('cloud:local',event=>{if(cloud.validSender(event))showSurface('local');});

  handle('session',()=>({user,surface,theme,cloud:cloudState,project:workspace.root?{root:workspace.root,name:path.basename(workspace.root)}:null}));
  handle('surface',showSurface);
  handle('theme',async value=>{await cloud.theme(value);theme=value;send({kind:'theme',theme});});
  handle('web',async page=>{showSurface('cloud');await cloud.open(page);});
  handle('reloadCloud',()=>cloud.view.webContents.reload());
  handle('models',async()=>{if(!user)return [];const [me,connections]=await Promise.all([service.api('/me'),service.api('/connections')]);return [...me.system_models,...connections].map(c=>({id:c.id,name:c.name,model:c.model}));});
  handle('openProject',async()=>{
    if(!user)throw Error('请先在对话工作空间中登录');
    if(running)throw Error('请先停止当前任务');
    const choice=await dialog.showOpenDialog(win,{title:'打开本地项目',properties:['openDirectory']});
    if(choice.canceled)return null;
    if(!await confirm('授权 Wangsu 访问此项目？',choice.filePaths[0]+'\n\n模型按需读取文件，内容发送到所选模型。生成的修改需要你审阅后才能写入。'))return null;
    await disconnect();
    const project=await workspace.open(choice.filePaths[0]);policy=new SpecPolicy(workspace);
    const pair=await service.api('/local/pair-code',{});
    device=await service.api('/local/pair',{code:pair.code,name:os.hostname()+' Desktop',root:project.root,writable:true});
    void poll(generation);send({kind:'spec',...(await policy.status())});return project;
  });
  handle('list',name=>workspace.list(name));handle('read',name=>workspace.read(name));
  handle('stage',files=>{if(running)throw Error('请先停止任务');return workspace.stage(files);});
  handle('reject',id=>workspace.reject(id));
  handle('apply',async id=>{
    const review=workspace.pending.get(id);if(!review)throw Error('审阅已失效');
    if(!await confirm('将已审阅的修改写入本机？',review.changes.map(file=>file.path).join('\n')))return null;
    const result=await workspace.apply(id);send({kind:'spec',...(await policy.status())});return result;
  });
  handle('restore',async backup=>{if(!await confirm('恢复写入前的文件？','恢复前检查版本，保留后续手动修改。'))return null;const result=await workspace.restore(backup);send({kind:'spec',...(await policy.status())});return result;});
  handle('specStatus',()=>policy.status());
  handle('approveSpec',async()=>{if(workspace.pending.size)throw Error('请先完成当前差异审阅');const state=await policy.status();if(!state.valid)throw Error(state.errors.join('；'));if(!await confirm('批准当前 OpenSpec 规范并允许生成代码？',state.files.join('\n')+'\n\n代码仍会停在差异审阅区。需求或规范变化后，需要重新批准。'))return null;const result=await policy.approve();send({kind:'spec',...result});return result;});
  handle('cloudChanges',()=>service.api('/changes'));
  handle('importSpec',async id=>{if(running)throw Error('请先停止任务');const change=await service.api('/changes/'+encodeURIComponent(id));const files=await policy.importFiles(change);const review=await workspace.stage(files);send({kind:'spec',...(await policy.status())});return {review,title:change.title};});
  handle('run',runAgent);
  handle('cancel',async()=>{const id=running;running='';workspace.pending.clear();if(id)await service.api('/local/runs/'+id+'/cancel',{});});
  handle('command',async command=>{
    if(!workspace.root)throw Error('请先打开项目');if(commandProcess||running)throw Error('请先停止当前任务');
    if(typeof command!=='string'||!command.trim()||command.length>1000||/[\r\n\0]/.test(command))throw Error('请输入单行命令');
    if(!await confirm('允许在本机执行此命令？',workspace.root+'\n\n'+command+'\n\n命令可以修改项目和访问本机资源，请核对后执行。'))return null;
    return new Promise((resolve,reject)=>{
      let output='';const child=spawn(process.platform==='win32'?'chcp 65001 >nul & '+command:command,{cwd:workspace.root,shell:true,windowsHide:true});commandProcess=child;
      const timer=setTimeout(()=>child.kill(),180000);
      for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{output=(output+chunk.toString()).slice(-50000);send({kind:'terminal',output});});
      child.on('error',error=>{clearTimeout(timer);commandProcess=null;reject(error);});
      child.on('close',(code,signal)=>{clearTimeout(timer);commandProcess=null;resolve({output,code,signal});});
    });
  });
  handle('stopCommand',()=>{if(commandProcess){if(process.platform==='win32')spawn('taskkill',['/pid',String(commandProcess.pid),'/T','/F'],{windowsHide:true});else commandProcess.kill('SIGTERM');}});
  handle('saveSession',async value=>{if(!user||!workspace.root)return;const text=JSON.stringify(value);if(text.length>1000000)throw Error('对话过长');const dir=path.join(app.getPath('userData'),'sessions');await mkdir(dir,{recursive:true});await writeFile(path.join(dir,hash(user.email+workspace.root)+'.json'),text,{mode:0o600});});
  handle('loadSession',async()=>{if(!user||!workspace.root)return null;try{return JSON.parse(await readFile(path.join(app.getPath('userData'),'sessions',hash(user.email+workspace.root)+'.json'),'utf8'));}catch{return null;}});
  await win.loadFile(path.join(here,'../dist/index.html'));
  await cloud.init(configRoot).catch(error=>{cloudState={loading:false,error:error.message};send({kind:'cloud',...cloudState});});
}
app.whenReady().then(create).catch(error=>dialog.showErrorBox('Wangsu 启动失败',error.message));
app.on('window-all-closed',()=>{void disconnect().finally(()=>app.quit());});
