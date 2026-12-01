<script setup lang="ts">
import { ElDialog, ElInput, ElButton } from 'element-plus';
const open = defineModel<boolean>({ required:true }); defineEmits<{success:[]}>();
</script>
<template><ElDialog v-model="open" width="420" align-center title="欢迎来到安心保"><p>登录后可使用智能顾问服务</p><form @submit.prevent="$emit('success')"><label>用户名<ElInput model-value="heima" readonly /></label><label>密码<ElInput model-value="123456" type="password" show-password readonly /></label><p><ElButton type="primary" native-type="submit">登录</ElButton></p></form></ElDialog></template>
