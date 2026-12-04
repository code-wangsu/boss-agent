<script setup lang="ts">
import {computed} from 'vue';
const props=defineProps<{file:string;original:string;content:string}>();
const emit=defineEmits<{ 'update:content':[value:string];save:[];create:[]}>();
const lines=computed(()=>props.content.split('\n').length);
</script>
<template><section class="code-editor"><div class="editor-tab"><span>{{ file||'欢迎使用 Wangsu' }}{{ content!==original?' •':'' }}</span><div><el-button text @click="emit('create')">新建文件</el-button><el-button type="primary" plain :disabled="!file||content===original" @click="emit('save')">审阅保存</el-button></div></div><div v-if="file" class="editor-body"><pre class="line-numbers" aria-hidden="true"><template v-for="n in lines" :key="n">{{ n }}
</template></pre><textarea class="code-input" spellcheck="false" aria-label="文件内容" :value="content" @input="emit('update:content',($event.target as HTMLTextAreaElement).value)" @keydown.ctrl.s.prevent="emit('save')" @keydown.meta.s.prevent="emit('save')"></textarea></div><div v-else class="welcome"><span class="brand-mark">W</span><h1>从需求到可审阅的代码</h1><p>打开项目，描述目标。先完善规范，再逐步实现。</p><div class="flow"><span>01 需求设计</span><span>02 方案审阅</span><span>03 代码实现</span><span>04 差异确认</span></div><p class="hint">每轮修改均停下来等待你审阅，可以随时补充需求。</p></div></section></template>
