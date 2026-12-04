<script setup lang="ts">
import {reactive,shallowRef} from 'vue';
import {ElMessageBox} from 'element-plus';
import ProjectTree from './components/ProjectTree.vue';
import CodeEditor from './components/CodeEditor.vue';
import ChatPanel from './components/ChatPanel.vue';
import ReviewPanel from './components/ReviewPanel.vue';
import TerminalPanel from './components/TerminalPanel.vue';
import {useWorkspace} from './composables/useWorkspace';
const w=useWorkspace();
const {project,user,models,model,entries,file,content,original,messages,prompt,busy,progress,review,mode,approved,backup,error}=w;
const auth=reactive({email:'',password:''});const logging=shallowRef(false),theme=shallowRef('blue');
async function login(){logging.value=true;try{await w.login(auth.email,auth.password);auth.password='';}finally{logging.value=false;}}
async function create(){try{const {value}=await ElMessageBox.prompt('输入相对于项目根目录的文件路径','新建文件',{inputPlaceholder:'src/example.ts'});await w.newFile(value);}catch{}}
async function web(page:string){await w.safe(()=>window.desktop.web(page));}
async function logout(){if(busy.value)await w.stop();await window.desktop.logout();user.value=null;project.value=null;messages.value=[];review.value=null;}
</script>
<template><div :class="['app-shell',theme]"><header class="app-header"><div class="wordmark"><span class="mini-mark">W</span>Wangsu <span class="muted">/ {{ project?.name||'工作空间' }}</span></div><nav><el-button text @click="web('chat')">对话与网页功能</el-button><el-button text @click="web('sdd')">云端 OpenSpec</el-button><el-button text @click="web('models')">模型与 Key</el-button><el-button v-if="user?.role==='admin'" text @click="web('admin')">用户与用量</el-button><el-select v-model="theme" class="theme-select" aria-label="界面主题"><el-option label="科技蓝" value="blue"/><el-option label="暗黑" value="dark"/><el-option label="薄荷绿" value="mint"/></el-select><el-button v-if="user" text @click="logout">退出</el-button></nav></header><div v-if="!user" class="login-screen"><div class="login-copy"><span class="brand-mark">W</span><h1>把想法，<br>变成你掌控的代码。</h1><p>OpenSpec 规范驱动 · 本地项目 · 每次修改由你审阅</p></div><el-card class="login-card"><h2>登录 Wangsu</h2><p>使用现有网页账号，模型权限与用量沿用服务端设置。</p><el-form label-position="top" @submit.prevent="login"><el-form-item label="邮箱"><el-input v-model="auth.email" autocomplete="username"/></el-form-item><el-form-item label="密码"><el-input v-model="auth.password" type="password" show-password autocomplete="current-password" @keyup.enter="login"/></el-form-item><el-button type="primary" :loading="logging" :disabled="!auth.email||!auth.password" @click="login">登录工作空间</el-button></el-form></el-card></div><main v-else class="workspace"><ProjectTree :project="project" :entries="entries" @open="w.openProject" @refresh="w.refresh" @select="w.openFile"/><div class="editor-column"><CodeEditor :file="file" :original="original" v-model:content="content" @save="w.save" @create="create"/><ReviewPanel :review="review" @apply="w.apply" @reject="w.reject"/><TerminalPanel/></div><ChatPanel :messages="messages" :models="models" v-model:model="model" v-model:prompt="prompt" v-model:mode="mode" :busy="busy" :progress="progress" :approved="approved" :enabled="!!project" @send="w.run" @stop="w.stop"/></main><footer class="status-bar"><span>{{ error|| (busy?'正在处理 · 可随时停止':review?'等待审阅 · 文件尚未写入':project?'已授权项目 · 写入需要确认':'打开项目以开始') }}</span><div><el-button v-if="backup" text size="small" @click="w.restore">恢复上次备份</el-button><span>{{ user?.name||'未登录' }} · Wangsu Desktop 0.1.0</span></div></footer></div></template>
