<script setup lang="ts">
defineProps<{ name: string; passwordPage: string }>();
defineEmits<{ logout: [] }>();
</script>
<template>
  <div class="header-account">
    <span class="header-account__avatar" aria-hidden="true"
      ><svg viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 21v-2a7 7 0 0 1 14 0v2" /></svg
    ></span>
    <RouterLink class="header-account__name" :to="passwordPage" :title="$t('auth.change')" :aria-label="name + ' · ' + $t('auth.change')">{{ name }}</RouterLink>
    <span class="header-account__divider" aria-hidden="true" />
    <button
      class="header-account__logout"
      type="button"
      @click="$emit('logout')"
      :aria-label="$t('common.logout')"
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5M14 8l4 4-4 4M9 12h10"
        /></svg
      ><span>{{ $t("common.logout") }}</span>
    </button>
  </div>
</template>
<style scoped>
.header-account {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  height: 46px;
  padding: 4px 5px 4px 7px;
  border: 1px solid var(--color-border);
  border-radius: 24px;
  background: var(--color-surface);
  flex-shrink: 0;
}
.header-account__avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  color: var(--color-primary);
  background: var(--color-soft);
  flex-shrink: 0;
}
.header-account svg {
  width: 16px;
  height: 16px;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex-shrink: 0;
}
.header-account__name {
  max-width: 104px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 500;
  color: var(--color-ink);
}
.header-account__name:hover { color: var(--color-primary); text-decoration: underline; }
.header-account__divider {
  width: 1px;
  height: 16px;
  background: var(--color-border);
}
.header-account__logout {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 36px;
  padding: 0 10px;
  border: 0;
  border-radius: 18px;
  background: transparent;
  color: var(--color-muted);
  font-size: 12px;
  line-height: 1;
  white-space: nowrap;
}
.header-account__logout:hover {
  background: var(--color-soft);
  color: var(--color-primary);
}
.header-account__logout:active {
  transform: scale(0.97);
}
@media (max-width: 767px) {
  .header-account {
    gap: 8px;
    height: 44px;
  }
  .header-account__name {
    max-width: 90px;
    font-size: 12px;
  }
  .header-account__logout {
    min-height: 34px;
    padding: 0 8px;
  }
}
</style>
