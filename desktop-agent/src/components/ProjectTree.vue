<script setup lang="ts">
import type {Entry,Project} from '../types';
defineProps<{project:Project|null;entries:Entry[]}>();
const emit=defineEmits<{open:[];refresh:[];select:[entry:Entry]}>();
async function load(node:any,resolve:(data:Entry[])=>void){try{resolve((await window.desktop.list(node.data.path)).entries);}catch{resolve([]);}}
</script>
<template><aside class="project-tree"><div class="panel-title"><span>资源管理器</span><el-button text size="small" @click="emit('refresh')" :disabled="!project">刷新</el-button></div><el-button class="open-project" @click="emit('open')">打开项目文件夹</el-button><template v-if="project"><div class="project-name" :title="project.root">{{ project.name }}</div><el-tree :key="project.root+JSON.stringify(entries)" :data="entries" node-key="path" :props="{label:'name',isLeaf:'leaf'}" lazy :load="load" @node-click="emit('select',$event)" :expand-on-click-node="true" /></template><p v-else class="hint">选择一个项目。只访问你授权的文件夹。</p></aside></template>
