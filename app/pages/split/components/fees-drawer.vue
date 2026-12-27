<script setup lang="ts">
const emit = defineEmits<{
  done: [];
}>();

const draft = useDraftStore();

const fees = computed(() => draft.draft?.fees ?? []);
const currencySymbol = computed(() => draft.draft?.currencySymbol ?? "$");
const decimals = computed(() =>
  currencySymbol.value === "¥" || currencySymbol.value === "¢" ? 0 : 2
);

function onFeeLabelInput(id: string, event: Event) {
  const target = event.target as HTMLInputElement;
  draft.updateFee(id, { label: target.value });
}

function onFeeAmount(id: string, value: number) {
  draft.updateFee(id, { amount: value });
}

function addFee() {
  draft.addFee("", 0);
}

function removeFee(id: string) {
  draft.removeFee(id);
}

function setCurrency(symbol: string) {
  draft.setCurrencySymbol(symbol);
}
</script>

<template>
  <div>
    <div class="drawer-title">Fees &amp; currency</div>
    <div class="sheet-section-label">Fees</div>
    <div v-if="fees.length > 0" class="field-list">
      <div v-for="fee in fees" :key="fee.id" class="fee-row">
        <input
          class="input"
          :value="fee.label"
          placeholder="Fee name"
          aria-label="Fee name"
          autocomplete="off"
          @input="onFeeLabelInput(fee.id, $event)"
        />
        <CurrencyInput
          :model-value="fee.amount"
          :decimals="decimals"
          placeholder="0.00"
          aria-label="Fee amount"
          class="input-amount"
          @update:model-value="onFeeAmount(fee.id, $event)"
        />
        <button
          type="button"
          class="iconbtn fee-remove"
          :aria-label="`Remove ${fee.label || 'fee'}`"
          @click="removeFee(fee.id)"
        >
          <UIcon name="i-lucide-trash-2" class="size-5" aria-hidden="true" />
        </button>
      </div>
    </div>
    <p v-else class="sheet-note">No fees yet. Add tax, tip, or another fee.</p>

    <button
      type="button"
      class="btn btn-secondary btn-block btn-compact gap-top"
      @click="addFee"
    >
      <UIcon name="i-lucide-plus" class="size-4" aria-hidden="true" />
      Add fee
    </button>

    <div class="sheet-section-label">Currency</div>
    <div class="currency-grid">
      <button
        v-for="symbol in CURRENCY_SYMBOLS"
        :key="symbol"
        type="button"
        class="currency-btn"
        :class="{ on: symbol === currencySymbol }"
        :aria-pressed="symbol === currencySymbol"
        @click="setCurrency(symbol)"
      >
        {{ symbol }}
      </button>
    </div>

    <div class="drawer-foot">
      <button
        type="button"
        class="btn btn-secondary btn-compact"
        @click="emit('done')"
      >
        Done
      </button>
    </div>
  </div>
</template>
