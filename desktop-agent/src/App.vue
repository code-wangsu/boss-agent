<script setup lang="ts">
import {ElMessageBox} from 'element-plus';
import AppIcon from './components/AppIcon.vue';
import ProjectTree from './components/ProjectTree.vue';
import CodeEditor from './components/CodeEditor.vue';
import ChatPanel from './components/ChatPanel.vue';
import ReviewPanel from './components/ReviewPanel.vue';
import TerminalPanel from './components/TerminalPanel.vue';
import SpecBar from './components/SpecBar.vue';
import {useWorkspace} from './composables/useWorkspace';
import logo from './assets/logo.svg';
const w=useWorkspace();
const {project,user,models,model,entries,file,content,original,messages,prompt,busy,progress,review,mode,approved,backup,error,surface,theme,cloudState,spec}=w;
async function reloadCloud(){await window.desktop.reloadCloud();}
async function create(){try{const {value}=await ElMessageBox.prompt('输入相对于项目根目录的文件路径','新建文件',{inputPlaceholder:'src/example.ts'});await w.newFile(value);}catch{}}
</script>
<template>
  <div class="app-shell">
    <header class="desktop-bar">
      <div class="desktop-brand"><img :src="logo" alt=""/><strong>Wangsu-agent</strong><span class="desktop-badge">Desktop</span></div>
      <nav class="surface-tabs" aria-label="应用工作空间">
        <button :class="{active:surface==='cloud'}" @click="w.selectSurface('cloud')"><AppIcon name="chat" :size="16"/>对话与工作空间</button>
        <button :class="{active:surface==='local'}" @click="w.selectSurface('local')"><AppIcon name="code" :size="16"/>本地开发</button>
      </nav>
      <div class="desktop-account"><span class="connection-dot" :class="{online:!!user}"/><span>{{ user?.name||'请登录工作空间' }}</span></div>
    </header>
    <section v-show="surface==='cloud'" class="cloud-placeholder">
      <template v-if="cloudState.error"><img :src="logo" alt=""/><h2>暂时无法连接工作空间</h2><p>{{ cloudState.error }}</p><el-button type="primary" @click="reloadCloud">重新连接</el-button></template>
      <template v-else><img :src="logo" alt=""/><p>正在载入完整 Wangsu 工作空间…</p></template>
    </section>
    <div v-show="surface==='local'" class="local-shell">
      <aside class="local-sidebar">
        <div class="sidebar-caption">工作空间</div>
        <button class="sidebar-action" @click="w.web('chat')"><AppIcon name="chat"/>对话与历史记录</button>
        <button class="sidebar-action" @click="w.web('sdd')"><AppIcon name="spec"/>SDD 工作台</button>
        <button class="sidebar-action selected"><AppIcon name="code"/>本地项目开发<span class="nav-dot"/></button>
        <button class="sidebar-action" @click="w.web('models')"><AppIcon name="settings"/>模型与 Key</button>
        <button v-if="user?.role==='admin'" class="sidebar-action" @click="w.web('admin')"><AppIcon name="settings"/>管理员面板</button>
        <div class="sidebar-divider"/>
        <ProjectTree :project="project" :entries="entries" @open="w.openProject" @refresh="w.refresh" @select="w.openFile"/>
        <div class="sidebar-bottom"><el-select :model-value="theme" aria-label="界面主题" @update:model-value="w.changeTheme"><el-option label="科技蓝" value="blue"/><el-option label="暗黑" value="dark"/><el-option label="薄荷绿" value="mint"/></el-select><span>{{ user?.name||'未登录' }} · 同步网页账号</span></div>
      </aside>
      <section v-if="!user" class="local-signin"><img :src="logo" alt=""/><h1>延续你的 Wangsu 工作空间</h1><p>在应用内登录一次，即可使用原有模型、工作台和管理员功能。</p><el-button type="primary" @click="w.selectSurface('cloud')">前往登录</el-button></section>
      <div v-else class="local-main">
        <SpecBar :project="project" :spec="spec" :busy="busy" @approve="w.approveSpec" @import="w.importSpec" @cloud="w.web('sdd')"/>
        <div class="development-columns">
          <div class="editor-column">
            <ReviewPanel v-if="review" :review="review" :theme="theme" @apply="w.apply" @reject="w.reject"/>
            <CodeEditor v-else :file="file" :original="original" v-model:content="content" :theme="theme" :enabled="!!project" @save="w.save" @create="create" @open="w.openProject"/>
            <TerminalPanel/>
          </div>
          <ChatPanel :messages="messages" :models="models" v-model:model="model" v-model:prompt="prompt" v-model:mode="mode" :busy="busy" :progress="progress" :approved="approved" :enabled="!!project" @send="w.run" @stop="w.stop"/>
        </div>
        <footer class="status-bar"><span>{{ error||(busy?'正在处理，可随时停止':review?'等待审阅 · 修改尚未写入':approved?'依据已批准的 OpenSpec 规范生成代码':project?'先完善需求并审阅规范，再开始实现':'选择本地项目以开始') }}</span><el-button v-if="backup" text size="small" @click="w.restore"><AppIcon name="history" :size="14"/>恢复上次备份</el-button><span class="status-end">OpenSpec · {{ project?.name||'未选择项目' }}</span></footer>
      </div>
    </div>
  </div>
</template>
