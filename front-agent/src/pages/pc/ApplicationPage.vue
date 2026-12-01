<script setup lang="ts">
import { translateUi } from "../../configs/translate";
import AppPreferences from "../../components/shared/AppPreferences.vue";
import { ElButton, ElSteps, ElStep } from "element-plus";
import BrandMark from "../../components/shared/BrandMark.vue";
import { useApplication } from "../../hooks/useApplication";
const {
  currentStep,
  paying,
  paid,
  error,
  productId,
  canPay,
  pay,
  applicationSteps,
} = useApplication("");
</script>
<template>
  <div class="application-page">
    <header class="advisor-header">
      <BrandMark
        :subtitle="$t('application.title')"
      /><AppPreferences /><ElButton @click="$router.push('/advisor')">{{
        $t("application.back")
      }}</ElButton>
    </header>
    <main class="application-shell">
      <section class="application-header">
        <div>
          <span>{{ $t("application.product") }}</span>
          <h1>
            {{
              productId
                ? $t("application.productId", { id: productId })
                : $t("application.noProduct")
            }}
          </h1>
          <p>{{ $t("application.description") }}</p>
        </div>
      </section>
      <section class="application-flow">
        <ElSteps :active="paid ? 5 : currentStep"
          ><ElStep v-for="step in applicationSteps" :key="step" :title="step"
        /></ElSteps>
        <p v-if="error" role="alert">{{ translateUi(error) }}</p>
        <div v-if="paid" role="status">
          <h2>{{ $t("application.success") }}</h2>
          <p>{{ $t("application.successHint") }}</p>
        </div>
        <div v-else class="application-step-body">
          <h2>{{ applicationSteps[currentStep] }}</h2>
          <p>{{ $t("application.demo") }}</p>
          <p v-if="!canPay" role="alert">{{ $t("application.missing") }}</p>
          <div class="application-actions">
            <ElButton v-if="currentStep > 0" @click="currentStep--">{{
              $t("application.previous")
            }}</ElButton
            ><ElButton
              v-if="currentStep === 4"
              type="primary"
              :loading="paying"
              :disabled="!canPay"
              @click="pay"
              >{{ $t("application.pay") }}</ElButton
            ><ElButton v-else type="primary" @click="currentStep++">{{
              $t("application.next")
            }}</ElButton>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>
