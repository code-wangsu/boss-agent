<script setup lang="ts">
import { translateUi } from "../../configs/translate";
import AppPreferences from "../../components/shared/AppPreferences.vue";
import { ref, watch, nextTick } from "vue";
import { useRouter } from "vue-router";
import { ElButton, ElInput, ElDialog } from "element-plus";
import BrandMark from "../shared/BrandMark.vue";
import MessageContent from "../shared/MessageContent.vue";
import PlanConfirmation from "../shared/PlanConfirmation.vue";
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
} = useAdvisor("");
const router = useRouter(),
  bottom = ref<HTMLElement | null>(null),
  showThreads = ref(false),
  renaming = ref<ChatThread | null>(null),
  title = ref(""),
  deleting = ref<ChatThread | null>(null),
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
    await renameThread(renaming.value.id, title.value);
    renaming.value = null;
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
        <AppPreferences /><ElButton
          v-if="false"
          @click="showThreads = !showThreads"
          >{{ $t("advisor.sessions") }}</ElButton
        ><ElButton :disabled="sending" @click="$router.push('/')">{{
          $t("advisor.back")
        }}</ElButton>
      </div>
    </header>
    <main class="advisor-workspace">
      <aside class="thread-panel" :class="{ 'is-open': showThreads }">
        <ElButton
          type="primary"
          :disabled="sending || loading || creating"
          :loading="creating"
          @click="createThread"
          >{{ $t("advisor.new") }}</ElButton
        >
        <div class="thread-list">
          <p v-if="loading">{{ $t("common.loading") }}</p>
          <div
            v-for="thread in threads"
            :key="thread.id"
            class="thread-item"
            :class="{ 'is-active': thread.id === activeThreadId }"
          >
            <button
              :disabled="sending"
              @click="
                openThread(thread.id);
                showThreads = false;
              "
            >
              <span class="thread-text"
                ><strong>{{ translateUi(thread.title) }}</strong
                ><small>{{
                  new Date(thread.created_at).toLocaleString($i18n.locale)
                }}</small></span
              >
            </button>
            <div class="thread-actions">
              <ElButton
                :disabled="sending"
                size="small"
                @click="edit(thread)"
                >{{ $t("advisor.renameShort") }}</ElButton
              ><ElButton
                :disabled="sending"
                size="small"
                @click="deleting = thread"
                >{{ $t("advisor.deleteShort") }}</ElButton
              >
            </div>
          </div>
        </div>
      </aside>
      <section class="chat-panel">
        <p v-if="error" class="chat-alert" role="alert">
          {{ translateUi(error) }}
        </p>
        <div class="chat-scroll">
          <div v-if="loading" class="chat-loading">
            {{ $t("common.loading") }}
          </div>
          <div v-else-if="!messages.length" class="chat-empty">
            <h1>{{ $t("advisor.greeting") }}</h1>
            <p>{{ $t("advisor.welcome") }}</p>
          </div>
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
        ><ElButton @click="deleting = null">{{ $t("common.cancel") }}</ElButton
        ><ElButton
          type="danger"
          @click="
            deleteThread(deleting!.id);
            deleting = null;
          "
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
