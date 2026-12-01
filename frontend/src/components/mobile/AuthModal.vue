<script setup lang="ts">
import { Popup as VanPopup, Field as VanField, Button as VanButton } from 'vant';
const open = defineModel<boolean>({required:true}); defineEmits<{success:[]}>();
</script>
<template><VanPopup v-model:show="open" position="bottom" round closeable class="mobile-sheet"><h2>欢迎来到安心保</h2><p>登录后可使用智能顾问服务</p><form @submit.prevent="$emit('success')"><VanField label="用户名" model-value="heima" readonly/><VanField label="密码" model-value="123456" type="password" readonly/><VanButton block type="primary" native-type="submit">登录</VanButton></form></VanPopup></template>
