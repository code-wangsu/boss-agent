<script setup lang="ts">
import {computed,shallowRef,watch} from 'vue';
import type {Review} from '../types';
const props=defineProps<{review:Review|null}>();
const emit=defineEmits<{apply:[];reject:[]}>();
const selected=shallowRef('');watch(()=>props.review,value=>{selected.value=value?.changes[0]?.path||'';},{immediate:true});
const current=computed(()=>props.review?.changes.find(f=>f.path===selected.value));
</script>
<template><section v-if="review" class="review-panel"><div class="review-title"><div><strong>等待你审阅 · {{ review.changes.length }} 个文件</strong><p>尚未写入磁盘。你可以放弃并在对话中继续修改需求。</p></div><div><el-button @click="emit('reject')">放弃本轮</el-button><el-button type="primary" @click="emit('apply')">接受并写入</el-button></div></div><el-select v-model="selected" aria-label="审阅文件"><el-option v-for="change in review.changes" :key="change.path" :label="change.path" :value="change.path"/></el-select><div v-if="current" class="diff-grid"><div><div class="diff-label">修改前</div><pre class="before">{{ current.before||'（新建文件）' }}</pre></div><div><div class="diff-label">修改后</div><pre class="after">{{ current.content }}</pre></div></div></section></template>
