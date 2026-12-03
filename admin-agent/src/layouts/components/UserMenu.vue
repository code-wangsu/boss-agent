<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import { ArrowDown, SwitchButton } from "@element-plus/icons-vue";
import { useUserStore } from "@/stores/user";

defineOptions({ name: "UserMenu" });

const router = useRouter();
const userStore = useUserStore();

const initial = computed(() =>
  userStore.displayName.trim().slice(0, 1).toUpperCase() || "A",
);

async function handleCommand(cmd: string) {
  if (cmd === "logout") {
    await userStore.logout();
    await router.replace("/login");
  }
}
</script>

<template>
  <el-dropdown trigger="click" @command="handleCommand">
    <div class="user-menu" role="button" tabindex="0">
      <el-avatar :size="28">{{ initial }}</el-avatar>
      <span class="user-menu__name">{{ userStore.displayName }}</span>
      <el-icon class="user-menu__arrow"><ArrowDown /></el-icon>
    </div>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item command="logout">
          <el-icon><SwitchButton /></el-icon>
          <span>退出登录</span>
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<style scoped lang="scss">
.user-menu {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 34px;
  padding: 2px 10px 2px 3px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 999px;
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.12);
    border-color: color-mix(in srgb, var(--app-shell-accent) 44%, transparent);
  }

  :deep(.el-avatar) {
    background: linear-gradient(
      145deg,
      var(--app-primary) 0%,
      var(--app-primary-strong) 100%
    );
    color: #fff;
    font-size: var(--app-font-sm);
    font-weight: 700;
  }

  &__name {
    color: #f2f7fb;
    font-size: var(--app-font-sm);
    font-weight: 600;
  }

  &__arrow {
    color: #8aa4b6;
    font-size: 12px;
  }
}
</style>
