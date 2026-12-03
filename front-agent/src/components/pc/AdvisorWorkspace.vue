<script setup lang="ts">
import { translateUi } from "../../configs/translate";
import AppPreferences from "../../components/shared/AppPreferences.vue";
import { computed, ref, watch, nextTick } from "vue";
import { useRouter } from "vue-router";
import { ElButton, ElInput, ElDialog } from "element-plus";
import BrandMark from "../shared/BrandMark.vue";
import ChatEmptyState from "../shared/ChatEmptyState.vue";
import MessageContent from "../shared/MessageContent.vue";
import PlanConfirmation from "../shared/PlanConfirmation.vue";
import ThreadList from "../shared/ThreadList.vue";
import { useAdvisor } from "../../hooks/useAdvisor";
import { useSession } from "../../hooks/useSession";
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
} = useAdvisor("");
const router = useRouter(),
  { session } = useSession(),
  accountName = computed(() => session.value?.user.displayName || session.value?.user.username || ""),
  bottom = ref<HTMLElement | null>(null),
  showThreads = ref(false),
  renaming = ref<ChatThread | null>(null),
  title = ref(""),
  deleting = ref<ChatThread | null>(null),
  removing = ref(false),
  rejecting = ref(false),
  reason = ref("");
function apply(target: { productId: string; planId: string; itemId: string }) {
  if (!sending.value) void router.push(applicationLocation("pc", target));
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
        <AppPreferences /><span v-if="accountName" class="advisor-user">{{
          accountName
        }}</span
        ><ElButton
          v-if="false"
          @click="showThreads = !showThreads"
          >{{ $t("advisor.sessions") }}</ElButton
        ><ElButton :disabled="sending" @click="$router.push('/')"
          ><svg class="advisor-back-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M19 12H5M12 19l-7-7 7-7" /></svg
          >{{ $t("advisor.back") }}</ElButton
        >
      </div>
    </header>
    <main class="advisor-workspace">
      <aside class="thread-panel" :class="{ 'is-open': showThreads }">
        <ElButton
          type="primary"
          :disabled="sending || loading || creating"
          :loading="creating"
          @click="createThread"
          ><svg class="thread-new-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 5v14M5 12h14" /></svg
          >{{ $t("advisor.new") }}</ElButton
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
              <ElButton
                type="primary"
                :loading="sending"
                :disabled="
                  sending || !pendingInterrupt.action.includes('approve')
                "
                @click="send({ action: 'approve' })"
                >{{ $t("advisor.confirm") }}</ElButton
              ><ElButton
                :disabled="
                  sending || !pendingInterrupt.action.includes('reject')
                "
                @click="rejecting = true"
                >{{ $t("advisor.adjust") }}</ElButton
              >
            </div></PlanConfirmation
          >
          <div ref="bottom" />
        </div>
        <form class="chat-composer" @submit.prevent="send()">
          <ElInput
            v-model="input"
            type="textarea"
            :disabled="sending || loading"
            :placeholder="$t('advisor.placeholder')"
            @keydown="keydown"
          /><ElButton
            type="primary"
            :loading="sending"
            :disabled="loading || !input.trim()"
            native-type="submit"
            >{{ $t("advisor.send") }}</ElButton
          >
        </form>
      </section>
    </main>
    <ElDialog
      :model-value="!!renaming"
      :title="$t('advisor.rename')"
      width="420"
      @update:model-value="!$event && (renaming = null)"
      ><ElInput
        v-model="title"
        v-focus
        maxlength="80"
        @keyup.enter="saveRename"
      /><template #footer
        ><ElButton @click="renaming = null">{{ $t("common.cancel") }}</ElButton
        ><ElButton
          type="primary"
          :disabled="!title.trim()"
          @click="saveRename"
          >{{ $t("common.save") }}</ElButton
        ></template
      ></ElDialog
    ><ElDialog
      :model-value="!!deleting"
      :title="$t('advisor.delete')"
      width="420"
      @update:model-value="!$event && (deleting = null)"
      ><p>{{ $t("advisor.deleteHint") }}</p>
      <template #footer
        ><ElButton :disabled="removing" @click="deleting = null">{{
          $t("common.cancel")
        }}</ElButton
        ><ElButton
          type="danger"
          :loading="removing"
          @click="confirmDelete"
          >{{ $t("advisor.deleteShort") }}</ElButton
        ></template
      ></ElDialog
    ><ElDialog v-model="rejecting" :title="$t('advisor.reject')" width="480"
      ><ElInput
        v-model="reason"
        type="textarea"
        maxlength="200"
        :placeholder="$t('advisor.reason')"
      /><template #footer
        ><ElButton @click="rejecting = false">{{ $t("common.back") }}</ElButton
        ><ElButton
          type="primary"
          :disabled="!reason.trim()"
          @click="
            send({ action: 'reject', reject_reason: reason });
            rejecting = false;
            reason = '';
          "
          >{{ $t("common.submit") }}</ElButton
        ></template
      ></ElDialog
    >
  </div>
</template>
