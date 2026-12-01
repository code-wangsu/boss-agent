<script setup lang="ts">
import { computed } from 'vue';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
const props=defineProps<{content:string}>();
const html=computed(()=>DOMPurify.sanitize(marked.parse(props.content,{async:false}) as string));
</script>
<template><div class="markdown-message" v-html="html" /></template>
