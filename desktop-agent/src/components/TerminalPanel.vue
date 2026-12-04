<script setup lang="ts">
import {shallowRef,onMounted,onUnmounted} from 'vue';
const command=shallowRef(''),output=shallowRef(''),busy=shallowRef(false);let unsubscribe=()=>{};
async function stop(){await window.desktop.stopCommand();}
async function run(){if(!command.value.trim())return;busy.value=true;output.value='等待本机执行授权…';try{const result=await window.desktop.command(command.value);output.value=result?result.output+'\n退出状态：'+result.code:'已取消执行';}catch(e){output.value=String(e);}finally{busy.value=false;}}
onMounted(()=>{unsubscribe=window.desktopEvents.subscribe(value=>{if(value.kind==='terminal')output.value=value.output;});});onUnmounted(()=>unsubscribe());
</script>
<template><details class="terminal-panel"><summary>本地终端与测试 · 每次运行需要确认</summary><div class="terminal-command"><el-input v-model="command" :disabled="busy" aria-label="本地测试命令" placeholder="例如 npm test 或 python -m pytest" @keyup.enter="run"/><el-button v-if="!busy" @click="run">运行</el-button><el-button v-else type="danger" @click="stop">停止</el-button></div><pre class="terminal-output" aria-live="polite">{{ output||'尚未运行命令。模型不会自动执行本机终端操作。' }}</pre></details></template>
