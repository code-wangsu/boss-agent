<script setup lang="ts">
defineOptions({ name: "AppEmpty" });

interface Props {
  title?: string;
  description?: string;
  compact?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  title: "暂无数据",
  description: "",
  compact: false,
});
</script>

<template>
  <div class="app-empty" :class="{ 'app-empty--compact': props.compact }">
    <el-empty :description="props.title" :image-size="props.compact ? 84 : 112">
      <template v-if="props.description" #default>
        <p class="app-empty__desc">{{ props.description }}</p>
      </template>
    </el-empty>
  </div>
</template>

<style scoped lang="scss">
.app-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: $spacing-5 0;

  &--compact {
    padding: $spacing-3 0;
  }

  &__desc {
    margin: 4px 0 0;
    color: var(--app-text-light);
    font-size: var(--app-font-xs);
  }
}
</style>
