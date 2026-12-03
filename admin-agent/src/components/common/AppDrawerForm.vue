<script setup lang="ts">
import { Close } from "@element-plus/icons-vue";

defineOptions({ name: "AppDrawerForm", inheritAttrs: false });

const visible = defineModel<boolean>({ default: false });

interface Props {
  title?: string;
  size?: string;
  direction?: "ltr" | "rtl" | "ttb" | "btt";
  submitLoading?: boolean;
  confirmText?: string;
  cancelText?: string;
  showFooter?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  title: "",
  size: "620px",
  direction: "rtl",
  submitLoading: false,
  confirmText: "保存",
  cancelText: "取消",
  showFooter: true,
});

const emit = defineEmits<{
  confirm: [];
  close: [];
}>();
</script>

<template>
  <el-drawer
    v-model="visible"
    :title="props.title"
    :size="props.size"
    :direction="props.direction"
    :show-close="false"
    append-to-body
    lock-scroll
    destroy-on-close
    class="app-drawer-form"
    @close="emit('close')"
  >
    <template #header="{ close, titleId, titleClass }">
      <div class="app-drawer-form__header">
        <div class="app-drawer-form__heading">
          <span class="app-drawer-form__accent" aria-hidden="true" />
          <h2 :id="titleId" :class="[titleClass, 'app-drawer-form__title']">
            {{ props.title }}
          </h2>
        </div>
        <el-button
          class="app-drawer-form__close"
          text
          circle
          aria-label="关闭"
          @click="close"
        >
          <el-icon><Close /></el-icon>
        </el-button>
      </div>
    </template>

    <div class="app-drawer-form__body">
      <slot />
    </div>

    <template v-if="props.showFooter" #footer>
      <div class="app-drawer-form__footer">
        <slot name="footer">
          <el-button type="primary" plain @click="visible = false">
            {{ props.cancelText }}
          </el-button>
          <el-button
            type="primary"
            :loading="props.submitLoading"
            @click="emit('confirm')"
          >
            {{ props.confirmText }}
          </el-button>
        </slot>
      </div>
    </template>
  </el-drawer>
</template>

<style scoped lang="scss">
:global(.el-drawer.app-drawer-form) {
  --el-font-size-base: var(--app-font-sm);
  --el-font-size-small: var(--app-font-xs);

  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 0;
  background: var(--app-card-bg);
  box-shadow: var(--app-shadow-floating);
}

:global(.el-drawer.app-drawer-form .el-drawer__header) {
  flex-shrink: 0;
  margin-bottom: 0;
  padding: 0;
}

:global(.el-drawer.app-drawer-form .el-drawer__body) {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: var(--app-space-4) var(--app-space-5) 0;
}

:global(.el-drawer.app-drawer-form .el-drawer__footer) {
  flex-shrink: 0;
  padding: var(--app-space-4) var(--app-space-5) var(--app-space-5);
  border-top: 1px solid var(--app-card-border);
}

.app-drawer-form {
  &__header {
    display: flex;
    min-height: var(--app-header-height);
    align-items: center;
    justify-content: space-between;
    padding: 0 var(--app-space-5);
    background: var(--app-dialog-header-bg);
    border-bottom: 1px solid var(--app-dialog-header-border);
  }

  &__heading {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: var(--app-space-3);
  }

  &__accent {
    width: var(--app-space-1);
    height: var(--app-space-4);
    flex-shrink: 0;
    background: var(--app-dialog-accent);
    border-radius: var(--app-radius-pill);
  }

  &__title {
    margin: 0;
    overflow: hidden;
    color: var(--app-dialog-title);
    font-size: var(--app-font-md);
    font-weight: 600;
    line-height: 1.5;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__close {
    width: 32px;
    height: 32px;
    flex-shrink: 0;
    color: var(--app-dialog-close);
    font-size: var(--app-font-lg);

    &:hover {
      color: var(--app-dialog-accent);
      background: var(--app-dialog-close-hover-bg);
    }
  }

  &__body {
    flex: 1;
    min-height: 0;
    height: 100%;
    overflow-y: auto;
    padding-right: var(--app-space-1);
    font-size: var(--app-font-sm);
  }

  &__footer {
    display: flex;
    gap: var(--app-space-3);
    justify-content: flex-end;
  }
}
</style>
