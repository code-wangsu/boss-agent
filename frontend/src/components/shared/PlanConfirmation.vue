<script setup lang="ts">
import { computed } from 'vue';
import MessageContent from './MessageContent.vue';
import { extractPlanItems, planIdOf } from '../../utils/advisor';
import type { ProductPlanStatus } from '../../utils/advisor';
import type { PlanInterrupt, ChatMessage } from '../../types';
const props=defineProps<{interrupt:PlanInterrupt;statuses:Record<string,ProductPlanStatus>}>();
defineEmits<{apply:[target:{productId:string;planId:string;itemId:string}]}>();
const message=computed<ChatMessage>(()=>({role:'assistant',content:'',additionalInfo:[{type:'products',title:'推荐方案产品',products:extractPlanItems(props.interrupt.plan).map(i=>({...i,plan_id:String(i.plan_id || planIdOf(props.interrupt.plan) || '')}))}]}));
</script>
<template><div class="plan-interrupt"><div class="plan-interrupt__header"><div><span>方案确认</span><h3>{{interrupt.confirm_info}}</h3></div></div><MessageContent :message="message" :statuses="statuses" @apply="$emit('apply',$event)"/><slot/></div></template>
