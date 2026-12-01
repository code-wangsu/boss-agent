<script setup lang="ts">defineProps<{ subtitle?: string }>();</script>
<template><RouterLink class="brand" to="/"><span class="brand__mark">♧</span><span><strong>安心保</strong><small>{{ subtitle || '保险优选平台' }}</small></span></RouterLink></template>
