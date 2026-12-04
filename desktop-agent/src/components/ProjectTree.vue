<script setup lang="ts">
import AppIcon from './AppIcon.vue';
import type {Entry,Project} from '../types';
defineProps<{project:Project|null;entries:Entry[]}>();
const emit=defineEmits<{open:[];refresh:[];select:[entry:Entry]}>();
async function load(node:any,resolve:(data:Entry[])=>void){try{resolve((await window.desktop.list(node.data?.path||'.')).entries);}catch{resolve([]);}}
</script>
<template><section class="project-tree"><div class="project-tree-title"><span>本地项目</span><button :disabled="!project" aria-label="刷新项目目录" @click="emit('refresh')"><AppIcon name="refresh" :size="14"/></button></div><button class="project-open" @click="emit('open')"><AppIcon name="folder" :size="16"/>{{ project?project.name:'打开项目文件夹' }}<AppIcon name="plus" :size="14"/></button><template v-if="project"><p class="project-path" :title="project.root">{{ project.root }}</p><el-tree :key="project.root+JSON.stringify(entries)" :data="entries" node-key="path" :props="{label:'name',isLeaf:'leaf'}" lazy :load="load" @node-click="emit('select',$event)" :expand-on-click-node="true" :empty-text="'项目文件夹为空'"><template #default="{data}"><span class="tree-entry"><AppIcon :name="data.kind==='directory'?'folder':'code'" :size="14"/><span>{{ data.name }}</span></span></template></el-tree></template><p v-else class="project-hint">选择具体项目文件夹后，才会读取你的本地代码。</p></section></template>
