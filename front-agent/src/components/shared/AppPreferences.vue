<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount, nextTick } from "vue";
import { usePreferencesStore } from "../../stores/preferences";
import { useI18n } from "vue-i18n";
const preferences = usePreferencesStore();
const { t } = useI18n();
const root = ref<HTMLElement | null>(null);
const active = ref<"language" | "theme" | null>(null);
let trigger: HTMLElement | null = null;
const menus = computed(() => [
  {
    id: "language" as const,
    label: t("common.language"),
    value: preferences.locale,
    current: preferences.locale === "zh-CN" ? "简体中文" : "English",
    options: [
      { value: "zh-CN", label: "简体中文", color: "" },
      { value: "en-US", label: "English", color: "" },
    ],
  },
  {
    id: "theme" as const,
    label: t("common.theme"),
    value: preferences.theme,
    current: t("theme." + preferences.theme),
    options: [
      { value: "green", label: t("theme.green"), color: "#087f68" },
      { value: "blue", label: t("theme.blue"), color: "#2563eb" },
      { value: "purple", label: t("theme.purple"), color: "#7c3aed" },
    ],
  },
]);
function close(restore = false) {
  active.value = null;
  if (restore) trigger?.focus();
}
function toggle(id: "language" | "theme", event: MouseEvent) {
  trigger = event.currentTarget as HTMLElement;
  active.value = active.value === id ? null : id;
}
function choose(id: "language" | "theme", value: string) {
  if (id === "language") preferences.setLocale(value as "zh-CN" | "en-US");
  else preferences.setTheme(value as "green" | "blue" | "purple");
  close(true);
}
function outside(event: Event) {
  if (event.target instanceof Node && !root.value?.contains(event.target))
    close();
}
async function keydown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    event.preventDefault();
    close(true);
    return;
  }
  if (event.key === "Tab") {
    close();
    return;
  }
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
  event.preventDefault();
  const target = event.target as HTMLElement;
  const picker = target.closest<HTMLElement>(".preferences-picker");
  if (!picker) return;
  if (target.matches("[aria-haspopup]")) {
    trigger = target;
    active.value = picker.dataset.menu as "language" | "theme";
    await nextTick();
  }
  const options = Array.from(
    picker.querySelectorAll<HTMLElement>('[role="menuitemradio"]'),
  );
  const index = options.indexOf(document.activeElement as HTMLElement);
  const next =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? options.length - 1
        : event.key === "ArrowUp"
          ? index <= 0
            ? options.length - 1
            : index - 1
          : (index + 1) % options.length;
  options[next]?.focus();
}
onMounted(() => document.addEventListener("pointerdown", outside));
onBeforeUnmount(() => document.removeEventListener("pointerdown", outside));
</script>
<template>
  <div
    ref="root"
    class="app-preferences preferences-toolbar"
    role="group"
    :aria-label="$t('common.language') + ' / ' + $t('common.theme')"
    @keydown="keydown"
  >
    <template v-for="(menu, index) in menus" :key="menu.id">
      <span v-if="index" class="preferences-divider" aria-hidden="true" />
      <div
        class="preferences-picker"
        :class="[
          'preferences-picker--' + menu.id,
          { 'is-open': active === menu.id },
        ]"
        :data-menu="menu.id"
      >
        <svg
          v-if="menu.id === 'language'"
          class="preferences-icon"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c4 4.5 4 13.5 0 18-4-4.5-4-13.5 0-18Z" />
        </svg>
        <span v-else class="preferences-swatch" aria-hidden="true" />
        <button
          type="button"
          class="preferences-trigger"
          :aria-label="menu.label"
          aria-haspopup="menu"
          :aria-expanded="active === menu.id"
          @click="toggle(menu.id, $event)"
        >
          {{ menu.current }}
        </button>
        <svg
          class="preferences-chevron"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path d="m5 6.5 3 3 3-3" />
        </svg>
        <Transition name="preference-pop"
          ><div
            v-if="active === menu.id"
            class="preferences-menu"
            role="menu"
            :aria-label="menu.label"
          >
            <button
              v-for="option in menu.options"
              :key="option.value"
              type="button"
              class="preferences-option"
              role="menuitemradio"
              :aria-checked="option.value === menu.value"
              @click="choose(menu.id, option.value)"
            >
              <span
                v-if="option.color"
                class="preferences-option__dot"
                :style="{ '--swatch': option.color }"
                aria-hidden="true"
              />
              <span class="preferences-option__label">{{ option.label }}</span>
              <svg
                v-if="option.value === menu.value"
                class="preferences-option__check"
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path d="m4.5 10 3.5 3.5 7.5-7.5" />
              </svg>
            </button></div
        ></Transition>
      </div>
    </template>
  </div>
</template>
<style scoped>
.preferences-toolbar {
  display: inline-flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 4px;
  padding: 3px;
  border: 1px solid var(--color-border);
  border-radius: 14px;
  background: color-mix(in srgb, var(--color-page) 70%, var(--color-surface));
  flex-shrink: 0;
}
.preferences-picker {
  position: relative;
  display: flex;
  align-items: center;
  height: 38px;
  border-radius: 10px;
  color: var(--color-muted);
  transition:
    background-color 180ms,
    color 180ms;
}
.preferences-picker:hover,
.preferences-picker:focus-within {
  background: var(--color-surface);
  color: var(--color-primary);
}
.preferences-trigger {
  appearance: none;
  -webkit-appearance: none;
  border: 0;
  background: transparent;
  color: var(--color-ink);
  border-radius: inherit;
  padding: 0 27px 0 34px;
  height: 100%;
  font-size: 13px;
  font-weight: 500;
  line-height: normal;
  cursor: pointer;
  margin: 0;
  max-width: 172px;
}
.preferences-trigger:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.preferences-icon,
.preferences-chevron {
  position: absolute;
  pointer-events: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.preferences-icon {
  left: 10px;
  width: 16px;
  height: 16px;
}
.preferences-chevron {
  right: 9px;
  width: 13px;
  height: 13px;
  opacity: 0.65;
}
.preferences-divider {
  width: 1px;
  height: 16px;
  background: var(--color-border);
  flex-shrink: 0;
}
.preferences-swatch {
  position: absolute;
  left: 12px;
  width: 10px;
  height: 10px;
  pointer-events: none;
  border-radius: 50%;
  background: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-soft);
}
@media (max-width: 767px) {
  .preferences-toolbar {
    padding: 2px;
    gap: 0;
    border-radius: 12px;
  }
  .preferences-picker {
    height: 40px;
  }
  .preferences-trigger {
    font-size: 12px;
    padding-left: 29px;
    padding-right: 22px;
    max-width: 145px;
  }
  .preferences-icon {
    left: 8px;
    width: 15px;
    height: 15px;
  }
  .preferences-swatch {
    left: 10px;
    width: 9px;
    height: 9px;
  }
  .preferences-chevron {
    right: 6px;
  }
}

.preferences-picker.is-open {
  background: var(--color-surface);
  color: var(--color-primary);
}
.preferences-trigger {
  display: flex;
  align-items: center;
  white-space: nowrap;
  outline: none;
}
.preferences-picker.is-open .preferences-chevron {
  transform: rotate(180deg);
}
.preferences-chevron {
  transition: transform 180ms;
}
.preferences-menu {
  position: absolute;
  top: calc(100% + 12px);
  right: 0;
  z-index: 80;
  width: max-content;
  min-width: 174px;
  max-width: calc(100vw - 32px);
  padding: 6px;
  border: 1px solid var(--color-border);
  border-radius: 15px;
  background: var(--color-surface);
  box-shadow:
    0 12px 36px #182d4d14,
    0 3px 8px #182d4d06;
  display: flex;
  flex-direction: column;
  gap: 3px;
  transform-origin: top right;
}
.preferences-picker--language .preferences-menu {
  left: 0;
  right: auto;
  transform-origin: top left;
}
.preferences-option {
  display: flex;
  align-items: center;
  gap: 11px;
  min-height: 42px;
  width: 100%;
  padding: 10px 12px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--color-ink);
  font-size: 13px;
  text-align: left;
  white-space: nowrap;
  transition:
    background-color 150ms,
    color 150ms;
}
.preferences-option:hover {
  background: var(--color-page);
}
.preferences-option[aria-checked="true"] {
  background: var(--color-soft);
  color: var(--color-primary);
  font-weight: 600;
}
.preferences-option:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}
.preferences-option__label {
  flex: 1;
}
.preferences-option__dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--swatch) 12%, transparent);
  background: var(--swatch);
  flex-shrink: 0;
}
.preferences-option__check {
  width: 16px;
  height: 16px;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  fill: none;
}
.preference-pop-enter-active,
.preference-pop-leave-active {
  transition:
    opacity 140ms,
    transform 140ms;
}
.preference-pop-enter-from,
.preference-pop-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}
</style>
