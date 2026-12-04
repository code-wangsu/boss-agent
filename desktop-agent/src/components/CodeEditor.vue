<script setup lang="ts">
import MonacoSurface from './MonacoSurface.vue';
import AppIcon from './AppIcon.vue';
import logo from '../assets/logo.svg';
defineProps<{file:string;original:string;content:string;theme:string;enabled:boolean}>();
const emit=defineEmits<{'update:content':[value:string];save:[];create:[];open:[]}>();
</script>
<template><section class="code-editor"><div class="editor-tab"><span class="file-tab"><AppIcon :name="file?'code':'folder'" :size="15"/>{{ file||'项目概览' }}<i v-if="content!==original" class="unsaved-dot"/></span><div class="editor-actions"><el-button text :disabled="!enabled" @click="emit('create')"><AppIcon name="plus" :size="14"/>新建文件</el-button><el-button v-if="file" type="primary" plain :disabled="content===original" @click="emit('save')">审阅保存</el-button></div></div><MonacoSurface v-if="file" :path="file" :value="content" :theme="theme" @update:value="emit('update:content',$event)" @save="emit('save')"/><div v-else class="welcome"><img class="welcome-logo" :src="logo" alt=""/><span class="eyebrow">WANGSU / LOCAL DEVELOPMENT</span><h1>让每一个想法<br>都有清晰的实现路径。</h1><p>沿用你的模型与工作空间，在本地完成从规范到代码的协作。</p><el-button class="welcome-open" type="primary" @click="emit('open')"><AppIcon name="folder"/>{{ enabled?'切换本地项目':'打开本地项目' }}</el-button><div class="workflow-cards"><div><span>01</span><strong>完善需求</strong><p>持续补充目标、场景与边界</p></div><div><span>02</span><strong>审阅规范</strong><p>确认提案、设计和任务清单</p></div><div><span>03</span><strong>生成与审阅</strong><p>依据规范实现，逐轮确认修改</p></div></div></div></section></template>
