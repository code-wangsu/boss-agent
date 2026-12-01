<script setup lang="ts">
import { ElDialog, ElInput, ElButton } from "element-plus";
const open = defineModel<boolean>({ required: true });
defineEmits<{ success: [] }>();
</script>
<template>
  <ElDialog
    v-model="open"
    class="auth-dialog"
    width="420px"
    align-center
    :title="$t('auth.welcome')"
    destroy-on-close
  >
    <template #header="{ titleId }">
      <div class="auth-heading">
        <span class="auth-emblem" aria-hidden="true"
          ><svg viewBox="0 0 24 28" fill="none">
            <path d="m12 2 9 3.5V13c0 6-4 10-9 13-5-3-9-7-9-13V5.5L12 2Z" />
            <path d="m7.5 13 3 3 6-7" /></svg
        ></span>
        <h2 :id="titleId">{{ $t("auth.welcome") }}</h2>
        <p>{{ $t("auth.subtitle") }}</p>
      </div>
    </template>
    <form class="auth-form" @submit.prevent="$emit('success')">
      <label class="auth-field"
        ><span>{{ $t("auth.username") }}</span
        ><ElInput model-value="heima" readonly :aria-label="$t('auth.username')"
          ><template #prefix
            ><svg
              class="auth-input-icon"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 21v-2a7 7 0 0 1 14 0v2" /></svg></template></ElInput
      ></label>
      <label class="auth-field"
        ><span>{{ $t("auth.password") }}</span
        ><ElInput
          model-value="123456"
          type="password"
          show-password
          readonly
          :aria-label="$t('auth.password')"
          ><template #prefix
            ><svg
              class="auth-input-icon"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <rect x="5" y="10" width="14" height="11" rx="3" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg></template></ElInput
      ></label>
      <ElButton class="auth-login-button" type="primary" native-type="submit"
        >{{ $t("common.login")
        }}<svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M4 10h12m-5-5 5 5-5 5" /></svg
      ></ElButton>
      <p class="auth-hint">
        <span aria-hidden="true" class="auth-hint__dot" />{{
          $t("auth.demoHint")
        }}
      </p>
    </form>
  </ElDialog>
</template>
<style>
.auth-dialog.el-dialog {
  padding: 30px 32px 24px;
  border-radius: 24px;
  max-width: calc(100vw - 32px);
  box-shadow: 0 24px 80px #142e3426;
}
.auth-dialog .el-dialog__header {
  margin: 0;
  padding: 0;
}
.auth-dialog .el-dialog__body {
  padding: 0;
}
.auth-dialog .el-dialog__headerbtn {
  top: 16px;
  right: 16px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--color-page);
  transition: background-color 160ms;
}
.auth-dialog .el-dialog__headerbtn:hover {
  background: var(--color-soft);
}
.auth-dialog .el-dialog__headerbtn .el-dialog__close {
  font-size: 17px;
  color: var(--color-muted);
}
.auth-dialog .auth-heading {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 4px 0 26px;
}
.auth-emblem {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 54px;
  height: 58px;
  border-radius: 18px;
  background: var(--color-soft);
  color: var(--color-primary);
  margin-bottom: 18px;
}
.auth-emblem svg {
  width: 27px;
  height: 32px;
  stroke: currentColor;
  stroke-width: 1.65;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.auth-dialog .auth-heading h2 {
  margin: 0;
  font-size: 23px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.4;
  color: var(--color-ink);
}
.auth-dialog .auth-heading p {
  margin: 9px 0 0;
  color: var(--color-muted);
  font-size: 13px;
  line-height: 1.6;
}
.auth-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.auth-dialog .auth-form .auth-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  color: var(--color-ink);
  font-size: 13px;
  font-weight: 500;
}
.auth-dialog .auth-field .el-input__wrapper {
  min-height: 46px;
  padding: 0 14px;
  border-radius: 12px;
  background: var(--color-page);
  box-shadow: 0 0 0 1px var(--color-border) inset;
}
.auth-dialog .auth-field .el-input__wrapper:hover {
  box-shadow: 0 0 0 1px
    color-mix(in srgb, var(--color-primary) 40%, var(--color-border)) inset;
}
.auth-dialog .auth-field .el-input__inner {
  font-size: 14px;
  color: var(--color-ink);
}
.auth-input-icon {
  width: 17px;
  height: 17px;
  stroke: var(--color-muted);
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
  margin-right: 5px;
}
.auth-dialog .auth-login-button {
  width: 100%;
  min-height: 46px;
  height: 46px;
  border-radius: 12px;
  margin: 6px 0 0;
  font-size: 14px;
  font-weight: 600;
  box-shadow: 0 4px 12px
    color-mix(in srgb, var(--color-primary) 15%, transparent);
}
.auth-login-button svg {
  width: 17px;
  height: 17px;
  margin-left: 9px;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.auth-dialog .auth-hint {
  margin: -3px 0 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  color: var(--color-muted);
  font-size: 11px;
  line-height: 1.7;
  text-align: center;
}
.auth-hint__dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--color-primary);
  flex-shrink: 0;
}
</style>
