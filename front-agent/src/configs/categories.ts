import { translateUi } from "./translate";
const labels: Record<string, string> = {
  critical_illness: "重疾险",
  medical: "百万医疗险",
  accident: "意外险",
  life: "寿险",
};
export const CATEGORY_LABELS: Record<string, string> = new Proxy(labels, {
  get(target, key: string) {
    return translateUi(target[key] || key);
  },
});
export function formatCategoryLabel(value: unknown): string {
  return value == null
    ? translateUi("保险产品")
    : CATEGORY_LABELS[String(value)];
}
