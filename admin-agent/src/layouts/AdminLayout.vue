<script setup lang="ts">
import { useAppStore } from "@/stores/app";
import { ADMIN_MENUS } from "@/router/menus";
import PortalHeader from "./components/PortalHeader.vue";
import AdminSidebar from "./components/AdminSidebar.vue";

defineOptions({ name: "AdminLayout" });

const appStore = useAppStore();
</script>

<template>
  <div class="admin-layout">
    <PortalHeader />

    <div class="admin-layout__body">
      <AdminSidebar
        :menus="ADMIN_MENUS"
        :collapsed="appStore.sidebarCollapsed"
        @toggle="appStore.toggleSidebar"
      />

      <main class="admin-layout__content">
        <div class="admin-layout__shell">
          <RouterView v-slot="{ Component, route }">
            <Transition name="admin-route" mode="out-in">
              <component :is="Component" :key="route.path" />
            </Transition>
          </RouterView>
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped lang="scss">
.admin-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  background:
    radial-gradient(
      ellipse 70% 55% at 8% -8%,
      var(--app-primary-soft),
      transparent 52%
    ),
    radial-gradient(
      ellipse 55% 40% at 92% 0%,
      color-mix(in srgb, var(--app-primary) 7%, transparent),
      transparent 48%
    ),
    var(--app-shell-canvas);

  &__body {
    display: flex;
    flex: 1;
    min-height: 0;
    overflow: hidden;
    padding: 12px 14px 14px;
    gap: 12px;
  }

  &__content {
    display: flex;
    flex: 1;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }

  &__shell {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    border: 1px solid var(--app-card-border);
    border-radius: 14px;
    background: var(--app-card-bg);
    box-shadow: var(--app-shadow-card);
    overflow: hidden;
  }
}

.admin-route-enter-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.admin-route-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
</style>
