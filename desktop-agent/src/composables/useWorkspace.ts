import {ref,shallowRef,onMounted,onUnmounted,watch,computed} from 'vue';
import {ElMessage,ElMessageBox} from 'element-plus';
import type {Project,Entry,Model,Message,Review,SpecState} from '../types';

export function useWorkspace(){
  const project=shallowRef<Project|null>(null);
  const user=shallowRef<{id:string;name:string;role:string}|null>(null);
  const models=ref<Model[]>([]),model=shallowRef('');
  const entries=ref<Entry[]>([]),file=shallowRef(''),content=shallowRef(''),original=shallowRef(''),sha=shallowRef<string|null>(null);
  const messages=ref<Message[]>([]),prompt=shallowRef(''),busy=shallowRef(false),progress=ref<string[]>([]);
  const review=shallowRef<Review|null>(null),mode=shallowRef<'plan'|'code'>('plan'),backup=shallowRef(''),error=shallowRef('');
  const surface=shallowRef<'cloud'|'local'>('cloud'),theme=shallowRef('blue');
  const cloudState=shallowRef({loading:true,error:''});
  const spec=shallowRef<SpecState>({slug:'desktop-work',approved:false,valid:false,errors:[],revision:0});
  const dirty=computed(()=>content.value!==original.value);
  const approved=computed(()=>spec.value.approved);
  const api=window.desktop;
  let unsubscribe=()=>{},saveTimer:ReturnType<typeof setTimeout>;

  async function safe(action:()=>Promise<any>){
    error.value='';
    try{return await action();}
    catch(value){error.value=(value instanceof Error?value.message:String(value)).replace(/^Error invoking remote method '[^']+': (?:Error: )?/,'');ElMessage.error(error.value);return null;}
  }
  async function mayDiscard(){if(!dirty.value)return true;try{await ElMessageBox.confirm('当前文件有未保存修改，切换后将丢失这些编辑。','确认切换',{confirmButtonText:'放弃并切换',cancelButtonText:'继续编辑',type:'warning'});return true;}catch{return false;}}
  async function loadModels(){if(!user.value)return;models.value=await api.models();if(!models.value.some(item=>item.id===model.value))model.value=models.value[0]?.id||'';}
  async function refresh(){if(project.value)entries.value=(await api.list('.')).entries;}
  async function refreshSpec(){if(project.value)spec.value=await api.specStatus();}
  async function selectSurface(value:'cloud'|'local'){await safe(()=>api.surface(value));surface.value=value;if(value==='local'&&user.value)await safe(loadModels);}
  async function web(page:string){surface.value='cloud';await safe(()=>api.web(page));}
  async function changeTheme(value:string){theme.value=value;await safe(()=>api.theme(value));}
  async function openProject(){if(!await mayDiscard())return;await safe(async()=>{
    const value=await api.openProject();if(!value)return;
    project.value=value;review.value=null;file.value='';content.value=original.value='';backup.value='';
    const saved=await api.loadSession();messages.value=saved?.messages||[];mode.value='plan';
    await refresh();await refreshSpec();
  });}
  async function openFile(entry:Entry){if(entry.kind!=='file'||entry.path===file.value)return;if(!await mayDiscard())return;await safe(async()=>{const result=await api.read(entry.path);file.value=result.path;content.value=original.value=result.content;sha.value=result.sha256;});}
  async function save(){await safe(async()=>{review.value=await api.stage([{path:file.value,content:content.value,expected_sha256:sha.value}]);});}
  async function newFile(name:string){if(!name||!await mayDiscard())return;await safe(async()=>{file.value=name;content.value=original.value='';sha.value=null;});}
  async function run(){
    if(!prompt.value.trim()||!project.value||busy.value)return;
    if(mode.value==='code'&&!approved.value){ElMessage.warning('请先审阅并批准 OpenSpec 规范');return;}
    const request=prompt.value.trim();prompt.value='';messages.value.push({role:'user',text:request});
    review.value=null;busy.value=true;error.value='';progress.value=['正在读取项目与规范上下文…'];
    try{
      const result=await api.run({prompt:request,connectionId:model.value,currentFile:file.value,mode:mode.value,history:messages.value.slice(-8).map(item=>item.role+': '+item.text.slice(0,600)).join('\n')});
      messages.value.push({role:'assistant',text:result.summary||result.logs?.at(-1)||'处理完成'});
      if(result.review){review.value=result.review;progress.value=['修改已生成，等待审阅，尚未写入本机。'];}else progress.value=[];
    }catch(value){error.value=(value instanceof Error?value.message:String(value)).replace(/^Error invoking remote method '[^']+': (?:Error: )?/,'');messages.value.push({role:'assistant',text:error.value});}
    finally{busy.value=false;await safe(refreshSpec);}
  }
  async function stop(){await safe(()=>api.cancel());busy.value=false;progress.value=['任务已停止，未确认修改不会写入。'];}
  async function apply(){if(!review.value)return;await safe(async()=>{
    const result=await api.apply(review.value!.id);if(!result)return;
    backup.value=result.backup;review.value=null;
    content.value=original.value; // Accepting a manual save reloads its new disk version.
    if(file.value){const updated=await api.read(file.value);content.value=original.value=updated.content;sha.value=updated.sha256;}
    await refresh();await refreshSpec();
    messages.value.push({role:'assistant',text:'已写入：'+result.paths.join('、')+(mode.value==='plan'?'。请审阅规范内容后点击“批准规范”，再开始生成代码。':'。尚未运行本地测试。')});
  });}
  async function reject(){if(review.value)await safe(()=>api.reject(review.value!.id));review.value=null;progress.value=['已放弃本轮，可以继续补充需求。'];}
  async function approveSpec(){await safe(async()=>{const result=await api.approveSpec();if(!result)return;spec.value=result;mode.value='code';messages.value.push({role:'assistant',text:'当前规范已批准。接下来将依据这套规范生成代码，每轮仍需差异审阅。'});});}
  async function importSpec(id:string){await safe(async()=>{const result=await api.importSpec(id);review.value=result.review;mode.value='plan';await refreshSpec();messages.value.push({role:'assistant',text:'已载入云端 OpenSpec 变更“'+result.title+'”。先审阅并写入本地，再批准规范。'});});}
  async function restore(){if(backup.value)await safe(async()=>{const result=await api.restore(backup.value);if(result){backup.value='';await refresh();await refreshSpec();ElMessage.success('已恢复备份');}});}
  function resetLocal(){project.value=null;entries.value=[];review.value=null;file.value='';content.value=original.value='';messages.value=[];backup.value='';busy.value=false;spec.value={slug:'desktop-work',revision:0,approved:false,valid:false,errors:[]};}
  onMounted(async()=>{
    if(!api){error.value='请使用桌面应用打开';return;}
    unsubscribe=window.desktopEvents.subscribe(value=>{
      if(value.kind==='run')progress.value=value.logs?.slice(-6)||[];
      else if(value.kind==='connection')progress.value=[value.message];
      else if(value.kind==='surface')surface.value=value.surface;
      else if(value.kind==='theme')theme.value=value.theme;
      else if(value.kind==='cloud')cloudState.value={loading:!!value.loading,error:value.error||''};
      else if(value.kind==='spec')spec.value=value;
      else if(value.kind==='auth'){if(value.user?.id!==user.value?.id)resetLocal();user.value=value.user;if(user.value)void safe(loadModels);}
      else if(value.kind==='auth-error')error.value=value.message;
    });
    const state=await api.session();user.value=state.user;surface.value=state.surface;theme.value=state.theme;cloudState.value=state.cloud;
    if(user.value)await safe(loadModels);
  });
  watch(theme,value=>{document.documentElement.dataset.wangsuTheme=value;document.documentElement.classList.toggle('dark',value!=='mint');},{immediate:true});
  watch(messages,()=>{clearTimeout(saveTimer);saveTimer=setTimeout(()=>{if(project.value)void api.saveSession({messages:messages.value}).catch(()=>{});},500);},{deep:true});
  onUnmounted(()=>{unsubscribe();clearTimeout(saveTimer);});
  return {project,user,models,model,entries,file,content,original,messages,prompt,busy,progress,review,mode,approved,backup,error,surface,theme,cloudState,spec,dirty,safe,selectSurface,web,changeTheme,openProject,openFile,refresh,save,newFile,run,stop,apply,reject,approveSpec,importSpec,restore};
}
