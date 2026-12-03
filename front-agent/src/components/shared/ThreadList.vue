<script setup lang="ts">
import { translateUi } from "../../configs/translate";
import { formatThreadTime } from "../../utils/advisor";
import type { ChatThread } from "../../types";

defineProps<{
  threads: ChatThread[];
  activeThreadId: string | null;
  loading: boolean;
  sending: boolean;
}>();

const emit = defineEmits<{
  select: [threadId: string];
  edit: [thread: ChatThread];
  remove: [thread: ChatThread];
}>();
</script>

<template>
  <div class="thread-list">
    <p v-if="loading">{{ $t("common.loading") }}</p>
    <p v-else-if="!threads.length" class="thread-empty">
      {{ $t("advisor.emptyThreads") }}
    </p>
    <div
      v-for="thread in threads"
      :key="thread.id"
      class="thread-item"
      :class="{ 'is-active': thread.id === activeThreadId }"
    >
      <button
        type="button"
        class="thread-select"
        :disabled="sending"
        @click="emit('select', thread.id)"
      >
        <svg class="thread-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3c5.2 0 9 3.6 9 8.2s-3.8 8.2-9 8.2c-1.4 0-2.7-.3-3.9-.8L4 20l1.1-3.4A7.6 7.6 0 0 1 3 11.2C3 6.6 6.8 3 12 3Z"
          />
          <circle cx="8.8" cy="11.2" r="1" fill="currentColor" stroke="none" />
          <circle cx="12" cy="11.2" r="1" fill="currentColor" stroke="none" />
          <circle cx="15.2" cy="11.2" r="1" fill="currentColor" stroke="none" />
        </svg>
        <span class="thread-text">
          <strong>{{ translateUi(thread.title) }}</strong>
          <small>{{ formatThreadTime(thread.updated_at || thread.created_at) }}</small>
        </span>
      </button>
      <div class="thread-actions">
        <button
          type="button"
          class="thread-action"
          :disabled="sending"
          :title="$t('advisor.renameShort')"
          :aria-label="$t('advisor.renameShort')"
          @click="emit('edit', thread)"
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M15.2 5.2 18.8 8.8M4 20h4.2L19.5 8.7a1.8 1.8 0 0 0 0-2.5l-1.7-1.7a1.8 1.8 0 0 0-2.5 0L4 15.8V20Z"
            />
          </svg>
        </button>
        <button
          type="button"
          class="thread-action thread-action--danger"
          :disabled="sending"
          :title="$t('advisor.deleteShort')"
          :aria-label="$t('advisor.deleteShort')"
          @click="emit('remove', thread)"
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"
            />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>
