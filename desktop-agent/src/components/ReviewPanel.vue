<script setup lang="ts">
import {computed,shallowRef,watch} from 'vue';
import MonacoSurface from './MonacoSurface.vue';
import AppIcon from './AppIcon.vue';
import type {Review} from '../types';
const props=defineProps<{review:Review;theme:string}>();
const emit=defineEmits<{apply:[];reject:[]}>();
const selected=shallowRef('');watch(()=>props.review,value=>{selected.value=value.changes[0]?.path||'';},{immediate:true});
const current=computed(()=>props.review.changes.find(file=>file.path===selected.value));
</script>
<template><section class="review-panel"><div class="review-heading"><div><span class="eyebrow">REVIEW CHANGES</span><h2>等待你审阅 <span>{{ review.changes.length }} 个文件</span></h2><p>修改尚未写入本机。继续补充需求即可重新生成方案。</p></div><el-tag effect="plain" type="warning">待确认</el-tag></div><div class="review-toolbar"><el-select v-model="selected" aria-label="审阅文件"><el-option v-for="change in review.changes" :key="change.path" :label="change.path" :value="change.path"/></el-select><span>原始版本 → 建议修改</span></div><MonacoSurface v-if="current" :key="current.path" :path="current.path" :value="current.content" :before="current.before" diff read-only :theme="theme"/><div class="review-footer"><span>接受后仍需本机确认，并保留修改前的备份。</span><el-button @click="emit('reject')">放弃本轮</el-button><el-button type="primary" @click="emit('apply')"><AppIcon name="check" :size="16"/>接受并写入</el-button></div></section></template>
