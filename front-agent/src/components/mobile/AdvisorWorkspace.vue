<script setup lang="ts">
import { translateUi } from "../../configs/translate";
import AppPreferences from "../../components/shared/AppPreferences.vue";
import { ref, watch, nextTick } from "vue";
import { useRouter } from "vue-router";
import {
  Button as VanButton,
  Field as VanField,
  Popup as VanPopup,
} from "vant";
import BrandMark from "../shared/BrandMark.vue";
import ChatEmptyState from "../shared/ChatEmptyState.vue";
import MessageContent from "../shared/MessageContent.vue";
import PlanConfirmation from "../shared/PlanConfirmation.vue";
import ThreadList from "../shared/ThreadList.vue";
import { useAdvisor } from "../../hooks/useAdvisor";
import { applicationLocation } from "../../utils/navigation";
import type { ChatThread } from "../../types";
const {
  threads,
  activeThreadId,
  messages,
  input,
  loading,
  sending,
  creating,
  error,
  pendingInterrupt,
  statuses,
  openThread,
  createThread,
  renameThread,
  deleteThread,
  send,
} = useAdvisor("/m");
const router = useRouter(),
  bottom = ref<HTMLElement | null>(null),
  showThreads = ref(false),
  renaming = ref<ChatThread | null>(null),
  title = ref(""),
  deleting = ref<ChatThread | null>(null),
  removing = ref(false),
  rejecting = ref(false),
  reason = ref("");
function apply(target: { productId: string; planId: string; itemId: string }) {
  if (!sending.value) void router.push(applicationLocation("mobile", target));
}
function edit(thread: ChatThread) {
  renaming.value = thread;
  title.value = thread.title;
}
async function saveRename() {
  if (renaming.value && title.value.trim()) {
    if (await renameThread(renaming.value.id, title.value)) {
      renaming.value = null;
    }
  }
}
async function confirmDelete() {
  if (!deleting.value || removing.value) return;
  removing.value = true;
  try {
    if (await deleteThread(deleting.value.id)) {
      deleting.value = null;
    }
  } finally {
    removing.value = false;
  }
}
function keydown(e: Event | KeyboardEvent) {
  if (!(e instanceof KeyboardEvent)) return;
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    void send();
  }
}
watch(
  () => [
    messages.value.map((m) => m.content).join(""),
    pendingInterrupt.value,
    sending.value,
  ],
  async () => {
    await nextTick();
    bottom.value?.scrollIntoView({ block: "end" });
  },
);
</script>
<template>
  <div class="advisor-page">
    <header class="advisor-header">
      <BrandMark :subtitle="$t('advisor.title')" />
      <div>
        <AppPreferences /><VanButton
          v-if="true"
          @click="showThreads = !showThreads"
          >{{ $t("advisor.sessions") }}</VanButton
        ><VanButton :disabled="sending" @click="$router.push('/m')">{{
          $t("advisor.back")
        }}</VanButton>
      </div>
    </header>
    <main class="advisor-workspace">
      <aside class="thread-panel" :class="{ 'is-open': showThreads }">
        <VanButton
          type="primary"
          :disabled="sending || loading || creating"
          :loading="creating"
          @click="createThread"
          ><svg class="thread-new-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 5v14M5 12h14" /></svg
          >{{ $t("advisor.new") }}</VanButton
        >
        <ThreadList
          :threads="threads"
          :active-thread-id="activeThreadId"
          :loading="loading"
          :sending="sending"
          @select="
            openThread($event);
            showThreads = false;
          "
          @edit="edit"
          @remove="deleting = $event"
        />
      </aside>
      <section class="chat-panel">
        <p v-if="error" class="chat-alert" role="alert">
          {{ translateUi(error) }}
        </p>
        <div class="chat-scroll">
          <div v-if="loading" class="chat-loading">
            {{ $t("common.loading") }}
          </div>
          <ChatEmptyState v-else-if="!messages.length" />
          <div
            v-for="(message, index) in messages"
            :key="index"
            class="chat-message"
            :class="`chat-message--${message.role}`"
          >
            <div>
              <MessageContent
                :message="message"
                :statuses="statuses"
                @apply="apply"
              /><span
                v-if="!message.content && !message.additionalInfo?.length"
                >{{ $t("advisor.thinking") }}</span
              >
            </div>
          </div>
          <PlanConfirmation
            v-if="pendingInterrupt"
            :interrupt="pendingInterrupt"
            :statuses="statuses"
            @apply="apply"
            ><div class="plan-actions">
              <VanButton
                type="primary"
                :loading="sending"
                :disabled="
                  sending || !pendingInterrupt.action.includes('approve')
                "
                @click="send({ action: 'approve' })"
                >{{ $t("advisor.confirm") }}</VanButton
              ><VanButton
                :disabled="
                  sending || !pendingInterrupt.action.includes('reject')
                "
                @click="rejecting = true"
                >{{ $t("advisor.adjust") }}</VanButton
              >
            </div></PlanConfirmation
          >
          <div ref="bottom" />
        </div>
        <form class="chat-composer" @submit.prevent="send()">
          <VanField
            v-model="input"
            type="textarea"
            :disabled="sending || loading"
            :placeholder="$t('advisor.placeholder')"
            @keydown="keydown"
          /><VanButton
            type="primary"
            :loading="sending"
            :disabled="loading || !input.trim()"
            native-type="submit"
            >{{ $t("advisor.send") }}</VanButton
          >
        </form>
      </section>
    </main>
    <VanPopup
      :show="!!renaming"
      position="bottom"
      round
      closeable
      class="mobile-sheet"
      @update:show="!$event && (renaming = null)"
      ><h3>{{ $t("advisor.rename") }}</h3>
      <VanField v-model="title" maxlength="80" /><VanButton
        type="primary"
        :disabled="!title.trim()"
        @click="saveRename"
        >{{ $t("common.save") }}</VanButton
      ></VanPopup
    ><VanPopup
      :show="!!deleting"
      position="bottom"
      round
      closeable
      class="mobile-sheet"
      @update:show="!$event && (deleting = null)"
      ><h3>{{ $t("advisor.delete") }}</h3>
      <p>{{ $t("advisor.deleteHint") }}</p>
      <VanButton
        type="danger"
        :loading="removing"
        @click="confirmDelete"
        >{{ $t("advisor.deleteShort") }}</VanButton
      ></VanPopup
    ><VanPopup
      v-model:show="rejecting"
      position="bottom"
      round
      closeable
      class="mobile-sheet"
      ><h3>{{ $t("advisor.reject") }}</h3>
      <VanField
        v-model="reason"
        type="textarea"
        maxlength="200"
        :placeholder="$t('advisor.reason')"
      /><VanButton
        type="primary"
        :disabled="!reason.trim()"
        @click="
          send({ action: 'reject', reject_reason: reason });
          rejecting = false;
          reason = '';
        "
        >{{ $t("common.submit") }}</VanButton
      ></VanPopup
    >
  </div>
</template>
