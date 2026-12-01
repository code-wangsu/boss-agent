<script setup lang="ts">
import { translateUi } from "../../configs/translate";
import {
  Popup as VanPopup,
  Field as VanField,
  Button as VanButton,
} from "vant";
const open = defineModel<boolean>({ required: true });
defineEmits<{ success: [] }>();
</script>
<template>
  <VanPopup
    v-model:show="open"
    position="bottom"
    round
    closeable
    class="mobile-sheet"
    ><h2>{{ $t("auth.welcome") }}</h2>
    <p>{{ $t("auth.subtitle") }}</p>
    <form @submit.prevent="$emit('success')">
      <VanField
        :label="$t('auth.username')"
        model-value="heima"
        readonly
      /><VanField
        :label="$t('auth.password')"
        model-value="123456"
        type="password"
        readonly
      /><VanButton block type="primary" native-type="submit">{{
        $t("common.login")
      }}</VanButton>
    </form></VanPopup
  >
</template>
