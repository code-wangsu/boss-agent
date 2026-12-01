<script setup lang="ts">
import { translateUi } from "../../configs/translate";
import { computed } from "vue";
import { marked } from "marked";
import DOMPurify from "dompurify";
import { escapeRegExp } from "../../utils/advisor";
const props = defineProps<{
  content: string;
  sourceRefs?: Array<{ sourceId: string; number: number }>;
  shouldHighlightBlock?: (text: string) => boolean;
}>();
const emit = defineEmits<{ sourceClick: [sourceId: string] }>();
const html = computed(() => {
  const root = document.createElement("div");
  root.innerHTML = DOMPurify.sanitize(
    marked.parse(props.content, { async: false }) as string,
    { FORBID_ATTR: ["data-source-id"] },
  );
  root.querySelectorAll("a").forEach((link) => {
    link.rel = "noopener noreferrer";
  });
  if (props.sourceRefs?.length) {
    const refs = [...props.sourceRefs].sort(
      (a, b) => b.sourceId.length - a.sourceId.length,
    );
    const pattern = new RegExp(
      refs.map((item) => `\\[?${escapeRegExp(item.sourceId)}\\]?`).join("|"),
      "g",
    );
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      if (!node.parentElement?.closest("a,pre,code,button")) nodes.push(node);
    }
    for (const node of nodes) {
      const text = node.data;
      pattern.lastIndex = 0;
      const matches = [...text.matchAll(pattern)];
      if (!matches.length) continue;
      const fragment = document.createDocumentFragment();
      let offset = 0;
      for (const match of matches) {
        const item = refs.find(
          (ref) =>
            match[0] === ref.sourceId || match[0] === `[${ref.sourceId}]`,
        );
        if (!item) continue;
        fragment.append(text.slice(offset, match.index));
        const button = document.createElement("button");
        button.type = "button";
        button.className = "source-reference";
        button.dataset.sourceId = item.sourceId;
        button.setAttribute(
          "aria-label",
          `${translateUi("引用来源")} ${item.number}`,
        );
        button.textContent = `[${item.number}]`;
        fragment.append(button);
        offset = match.index! + match[0].length;
      }
      fragment.append(text.slice(offset));
      node.replaceWith(fragment);
    }
  }
  if (props.shouldHighlightBlock)
    root.querySelectorAll("p,li,blockquote").forEach((block) => {
      if (props.shouldHighlightBlock?.(block.textContent || ""))
        block.classList.add("is-highlighted");
    });
  return root.innerHTML;
});
function onClick(event: MouseEvent) {
  const sourceId = (event.target as HTMLElement).closest<HTMLElement>(
    "[data-source-id]",
  )?.dataset.sourceId;
  if (sourceId && props.sourceRefs?.some((item) => item.sourceId === sourceId))
    emit("sourceClick", sourceId);
}
</script>
<template>
  <div class="markdown-message" @click="onClick" v-html="html" />
</template>
<style scoped>
.markdown-message :deep(.source-reference) {
  color: var(--color-primary, #087f73);
  background: var(--color-primary-soft, #e7f3f1);
  border: 0;
  border-radius: 4px;
  cursor: pointer;
  padding: 1px 4px;
}
.markdown-message :deep(.is-highlighted) {
  background: var(--color-primary-soft, #e7f3f1);
  border-inline-start: 3px solid var(--color-primary, #087f73);
  padding: 8px 12px;
  border-radius: 4px;
}
</style>
