import { translateUi } from "../configs/translate";
import type {
  AdditionalInfo,
  AdditionalPolicy,
  ChatMessage,
  ClauseSource,
  PlanInterrupt,
} from "../types";
import { formatCategoryLabel } from "../configs/categories";
export function extractClauseSources(
  info: AdditionalInfo[] | undefined,
): ClauseSource[] {
  return (info ?? [])
    .filter(
      (item): item is Extract<AdditionalInfo, { type: "clause_sources" }> =>
        item.type === "clause_sources",
    )
    .flatMap((item) => item.sources);
}

export function buildSourceRefs(content: string, sources: ClauseSource[]) {
  return sources
    .map((source) => {
      const index = findSourceIndex(content, source.source_id);
      return index >= 0 ? { source, index } : null;
    })
    .filter(
      (item): item is { source: ClauseSource; index: number } => item !== null,
    )
    .sort((left, right) => left.index - right.index)
    .map((item, index) => ({ ...item, number: index + 1 }));
}

export function findSourceIndex(content: string, sourceId: string): number {
  const pattern = new RegExp(`\\[?${escapeRegExp(sourceId)}\\]?`);
  return content.search(pattern);
}

export function policyPeriod(policy: AdditionalPolicy): string {
  const start = formatDate(policy.effective_at);
  const end = formatDate(policy.expires_at);
  if (start && end) return `${start} ${translateUi("至")} ${end}`;
  return start || end || translateUi("未提供");
}

export function formatDate(value: unknown): string {
  const text = textOf(value);
  return text ? text.slice(0, 10) : "";
}

export function formatMoney(value: unknown): string {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? amount.toLocaleString("zh-CN")
    : textOf(value);
}

export function formatPolicyStatus(value: unknown): string {
  switch (textOf(value)) {
    case "active":
      return translateUi("生效中");
    case "pending":
      return translateUi("待生效");
    case "expired":
      return translateUi("已失效");
    case "terminated":
      return translateUi("已终止");
    default:
      return textOf(value || translateUi("未知"));
  }
}

export function sourceReferenceLabel(source: ClauseSource): string {
  const registration = source.clause_no
    ? ` ${translateUi("注册号")}：${source.clause_no}`
    : "";
  return `${documentName(source)}${registration}`;
}

export function documentName(source: ClauseSource): string {
  return source.clause_name || source.document_name || source.source_id;
}

export function sectionPathParts(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => textOf(item).trim()).filter(Boolean);
  }
  return textOf(value)
    .split(/\s*[>/／|]\s*|\s{2,}/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function buildHighlightedBlocks(
  answerContent: string,
  source: ClauseSource,
): Set<string> {
  const referenceSentence = findReferenceSentence(
    answerContent,
    source.source_id,
  );
  const content = source.content ?? "";
  if (!referenceSentence || !content) return new Set();

  const paragraphs = content
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter((item) => item && !item.startsWith("#"));
  const scored = paragraphs
    .map((paragraph) => ({
      paragraph,
      score: textSimilarity(referenceSentence, paragraph),
    }))
    .filter((item) => item.score >= 0.08)
    .sort((left, right) => right.score - left.score)
    .slice(0, 2);
  return new Set(scored.map((item) => normalizeText(item.paragraph)));
}

export function findReferenceSentence(
  content: string,
  sourceId: string,
): string | null {
  const normalized = content.replace(/\n+/g, " ");
  const pattern = new RegExp(
    `[^。！？.!?]*\\[?${escapeRegExp(sourceId)}\\]?[^。！？.!?]*[。！？.!?]?`,
  );
  const match = normalized.match(pattern);
  return (
    match?.[0]
      ?.replace(new RegExp(`\\[?${escapeRegExp(sourceId)}\\]?`, "g"), "")
      .trim() || null
  );
}

export function textSimilarity(left: string, right: string): number {
  const leftTokens = significantTokens(left);
  const rightTokens = significantTokens(right);
  if (leftTokens.size === 0 || rightTokens.size === 0) return 0;
  let overlap = 0;
  for (const token of leftTokens) {
    if (rightTokens.has(token)) overlap += 1;
  }
  return overlap / Math.sqrt(leftTokens.size * rightTokens.size);
}

export function significantTokens(text: string): Set<string> {
  const normalized = normalizeText(text);
  const tokens = new Set<string>();
  for (const match of normalized.matchAll(
    /[\u4e00-\u9fa5]{2,}|[a-zA-Z0-9]{2,}/g,
  )) {
    const token = match[0].toLowerCase();
    if (!STOP_WORDS.has(token)) tokens.add(token);
  }
  return tokens;
}

export function normalizeText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export const STOP_WORDS = new Set([
  "保险",
  "条款",
  "产品",
  "可以",
  "如果",
  "以及",
  "或者",
  "这个",
  "该款",
  "相关",
  "责任",
  "保障",
]);

export type ProductPlanStatus = "uninsured" | "applying" | "insured";

export const PRODUCT_STATUS_LABELS: Record<ProductPlanStatus, string> = {
  uninsured: "未投保",
  applying: "投保中",
  insured: "已投保",
};

export function productPlanStatus(value: unknown): ProductPlanStatus | null {
  const status = textOf(value).toLowerCase();
  if (status === "uninsured" || status === "applying" || status === "insured")
    return status;
  return null;
}

export function productIdOf(record: Record<string, unknown>): string | null {
  const productId = textOf(record.product_id).trim();
  return productId || null;
}

export function planIdOf(plan: unknown): string | null {
  if (!plan || typeof plan !== "object") return null;
  const planId = textOf((plan as Record<string, unknown>).id).trim();
  return planId || null;
}

export function collectPlanIds(
  messages: ChatMessage[],
  interrupt: PlanInterrupt | null,
): string[] {
  const planIds = new Set<string>();
  messages.forEach((message) => {
    (message.additionalInfo ?? []).forEach((info) => {
      if (info.type !== "products") return;
      info.products.forEach((product) => {
        addPlanId(planIds, product.plan_id);
      });
    });
  });
  if (interrupt) {
    addPlanId(planIds, planIdOf(interrupt.plan));
    extractPlanItems(interrupt.plan).forEach((item) =>
      addPlanId(planIds, item.plan_id),
    );
  }
  return Array.from(planIds).sort();
}

export function mergePlanItemStatuses(
  plans: unknown[],
): Record<string, ProductPlanStatus> {
  const statuses: Record<string, ProductPlanStatus> = {};
  plans.forEach((plan) => {
    extractPlanItems(plan).forEach((item) => {
      const itemId = textOf(item.id).trim();
      const status = productPlanStatus(item.status);
      if (itemId && status) statuses[itemId] = status;
    });
  });
  return statuses;
}

export function addPlanId(target: Set<string>, value: unknown) {
  const planId = textOf(value).trim();
  if (planId) target.add(planId);
}

export function extractPlanItems(
  plan: unknown,
): Array<Record<string, unknown>> {
  if (!plan || typeof plan !== "object") return [];
  const record = plan as Record<string, unknown>;
  const rawItems = record.items ?? record.plan_items ?? record.products;
  return Array.isArray(rawItems)
    ? rawItems.filter(
        (item): item is Record<string, unknown> =>
          Boolean(item) && typeof item === "object",
      )
    : [];
}

export function textOf(value: unknown): string {
  if (value === null || value === undefined) return "";
  return typeof value === "string" ? value : String(value);
}

export function hasOwn(record: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

export function formatThreadTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (num: number) => String(num).padStart(2, "0");
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
