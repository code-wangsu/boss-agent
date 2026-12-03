import { onMounted, ref } from "vue";
import { getDictOptions } from "@/api/dic";
import type { DictTagType } from "@/types/system";

export interface DictSelectOption {
  label: string;
  value: string;
  tagType: DictTagType;
}

/**
 * 加载指定字典编码下的启用选项，接口失败或未返回时保留兜底选项。
 */
export function useDictOptions(
  dictCode: string,
  fallbackOptions: DictSelectOption[] = [],
) {
  const options = ref<DictSelectOption[]>([...fallbackOptions]);

  async function refresh() {
    try {
      const items = await getDictOptions(dictCode);
      if (Array.isArray(items) && items.length > 0) {
        options.value = items.map((item) => ({
          label: item.label,
          value: item.value,
          tagType: item.tag_type || "primary",
        }));
      }
    } catch {
      // 保留 fallbackOptions，确保接口未就绪时页面仍可正常工作
    }
  }

  function resolveOption(value: string): DictSelectOption {
    return (
      options.value.find((item) => item.value === value) || {
        label: value || "-",
        value,
        tagType: "info",
      }
    );
  }

  onMounted(() => {
    void refresh();
  });

  return {
    options,
    refresh,
    resolveOption,
  };
}
