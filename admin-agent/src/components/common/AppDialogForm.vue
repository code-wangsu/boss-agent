<script setup lang="ts">
import { Close } from "@element-plus/icons-vue";

defineOptions({ name: "AppDialogForm", inheritAttrs: false });

const visible = defineModel<boolean>({ default: false });

interface Props {
  title?: string;
  width?: string;
  submitLoading?: boolean;
  confirmText?: string;
  cancelText?: string;
  showFooter?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  title: "",
  width: "680px",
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
  <el-dialog
    v-model="visible"
    :title="props.title"
    :width="props.width"
    :show-close="false"
    align-center
    append-to-body
    destroy-on-close
    class="app-dialog-form"
    @close="emit('close')"
  >
    <template #header="{ close, titleId, titleClass }">
      <div class="app-dialog-form__header">
        <div class="app-dialog-form__heading">
          <span class="app-dialog-form__accent" aria-hidden="true" />
          <h2 :id="titleId" :class="[titleClass, 'app-dialog-form__title']">
            {{ props.title }}
          </h2>
        </div>
        <el-button
          class="app-dialog-form__close"
          text
          circle
          aria-label="关闭"
          @click="close"
        >
          <el-icon><Close /></el-icon>
        </el-button>
      </div>
    </template>

    <div
      class="app-dialog-form__body"
      :class="{ 'app-dialog-form__body--no-footer': !props.showFooter }"
    >
      <slot />
    </div>

    <template v-if="props.showFooter" #footer>
      <div class="app-dialog-form__footer">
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
  </el-dialog>
</template>

<style scoped lang="scss">
:global(.el-dialog.app-dialog-form) {
  max-height: calc(100vh - 10vh);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 0;
  border-radius: var(--app-radius-block);
  box-shadow: var(--app-shadow-floating);
}

:global(.el-dialog.app-dialog-form .el-dialog__header) {
  flex-shrink: 0;
  margin-right: 0;
  padding: 0;
}

:global(.el-dialog.app-dialog-form .el-dialog__body) {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: var(--app-space-4) var(--app-space-5) 0;
}

:global(.el-dialog.app-dialog-form .el-dialog__footer) {
  flex-shrink: 0;
  padding: var(--app-space-4) var(--app-space-5) var(--app-space-5);
}

.app-dialog-form {
  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: var(--app-header-height);
    padding: 0 var(--app-space-5);
    border-bottom: 1px solid var(--app-dialog-header-border);
    background: var(--app-dialog-header-bg);
  }

  &__heading {
    display: flex;
    align-items: center;
    min-width: 0;
    gap: var(--app-space-3);
  }

  &__accent {
    width: var(--app-space-1);
    height: var(--app-space-4);
    border-radius: var(--app-radius-pill);
    background: var(--app-dialog-accent);
  }

  &__title {
    margin: 0;
    color: var(--app-dialog-title);
    font-size: var(--app-font-md);
    font-weight: 600;
    line-height: 1.5;
  }

  &__close {
    width: 32px;
    height: 32px;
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
    max-height: calc(100vh - 220px);
    overflow-y: auto;
    padding-right: var(--app-space-1);
    font-size: var(--app-font-sm);

    &--no-footer {
      padding-bottom: var(--app-space-4);
    }
  }

  &__footer {
    display: flex;
    justify-content: flex-end;
    gap: var(--app-space-3);
  }
}
</style>
