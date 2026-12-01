<script setup lang="ts">
import { Button as VanButton } from 'vant';
import ProductSummary from '../shared/ProductSummary.vue';
import type { Product } from '../../types';
defineProps<{ product: Product }>(); defineEmits<{ view: [product: Product] }>();
</script>
<template><article class="product-card"><ProductSummary :product="product"/><div class="product-card__footer"><div><span>年缴保费参考</span><strong>¥{{ product.min_premium.toLocaleString('zh-CN') }}</strong><small>起</small></div><VanButton type="primary" @click="$emit('view', product)">查看详情 ›</VanButton></div></article></template>
