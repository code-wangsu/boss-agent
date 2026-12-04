<script setup lang="ts">
import {ref,shallowRef} from 'vue';
import AppIcon from './AppIcon.vue';
import type {Project,SpecState} from '../types';
defineProps<{project:Project|null;spec:SpecState;busy:boolean}>();
const emit=defineEmits<{approve:[];import:[id:string];cloud:[]}>();
const showImport=shallowRef(false),loading=shallowRef(false),selected=shallowRef(''),error=shallowRef('');
const changes=ref<{id:string;title:string;slug:string;status:string}[]>([]);
async function load(){showImport.value=true;loading.value=true;error.value='';try{changes.value=await window.desktop.cloudChanges();}catch(value){error.value=String(value);}finally{loading.value=false;}}
function choose(){if(!selected.value)return;emit('import',selected.value);showImport.value=false;}
</script>
<template><section class="spec-bar"><div class="spec-context"><span class="spec-symbol"><AppIcon name="spec" :size="20"/></span><div><strong>OpenSpec 规范驱动</strong><span>{{ project?spec.slug:'为本地项目建立清晰的开发规范' }}</span></div></div><div class="spec-stages"><span class="current"><i>1</i>完善需求</span><AppIcon name="arrow" :size="12"/><span :class="{current:spec.valid}"><i>2</i>审阅规范</span><AppIcon name="arrow" :size="12"/><span :class="{current:spec.approved}"><i>3</i>生成代码</span></div><div class="spec-actions"><el-button text :disabled="!project||busy" @click="load">使用云端变更</el-button><el-tooltip :content="spec.errors.join('；')||'提案、设计、行为规范与任务清单已就绪'"><el-button :type="spec.approved?'success':'primary'" plain :disabled="!spec.valid||spec.approved||busy" @click="emit('approve')"><AppIcon name="check" :size="14"/>{{ spec.approved?'规范已批准':'批准规范' }}</el-button></el-tooltip></div><el-dialog v-model="showImport" title="使用已有 OpenSpec 变更" width="520px"><p class="dialog-copy">直接使用网页 SDD 工作台中的同一份提案、设计、规范和任务清单。载入后先审阅写入本地，再批准生成代码。</p><el-select v-model="selected" :loading="loading" placeholder="选择变更" style="width:100%"><el-option v-for="change in changes" :key="change.id" :label="change.title+' · '+change.slug" :value="change.id"/></el-select><p v-if="error" class="dialog-error">{{ error }}</p><p v-if="!loading&&!changes.length" class="dialog-copy">还没有变更，可先在 SDD 工作台中创建。</p><template #footer><el-button @click="emit('cloud');showImport=false">打开 SDD 工作台</el-button><el-button type="primary" :disabled="!selected" @click="choose">载入并审阅</el-button></template></el-dialog></section></template>
