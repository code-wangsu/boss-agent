<script setup lang="ts">
import { translateUi } from "../../configs/translate";
import AppPreferences from "../../components/shared/AppPreferences.vue";
import { Button as VanButton, Steps as VanSteps, Step as VanStep } from "vant";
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
} = useApplication("/m");
</script>
<template>
  <div class="application-page">
    <header class="advisor-header">
      <BrandMark
        :subtitle="$t('application.title')"
      /><AppPreferences /><VanButton @click="$router.push('/m/advisor')">{{
        $t("application.back")
      }}</VanButton>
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
        <VanSteps :active="paid ? 5 : currentStep"
          ><VanStep v-for="step in applicationSteps" :key="step">{{
            step
          }}</VanStep></VanSteps
        >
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
            <VanButton v-if="currentStep > 0" @click="currentStep--">{{
              $t("application.previous")
            }}</VanButton
            ><VanButton
              v-if="currentStep === 4"
              type="primary"
              :loading="paying"
              :disabled="!canPay"
              @click="pay"
              >{{ $t("application.pay") }}</VanButton
            ><VanButton v-else type="primary" @click="currentStep++">{{
              $t("application.next")
            }}</VanButton>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>
