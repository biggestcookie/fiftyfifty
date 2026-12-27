<script setup lang="ts">
import type { Check } from "~/types/check";

const props = defineProps<{
  check: Check;
}>();

const emit = defineEmits<{
  done: [];
}>();

const itemsSubtotal = computed(() =>
  props.check.items.reduce((sum, item) => sum + item.amount, 0)
);
const feesTotal = computed(() =>
  props.check.fees.reduce((sum, fee) => sum + fee.amount, 0)
);
const grandTotal = computed(() =>
  Object.values(props.check.totals).reduce((sum, value) => sum + value, 0)
);
</script>

<template>
  <div>
    <div class="drawer-title">Receipt</div>

    <div class="sheet-section-label">Items</div>
    <div class="list">
      <div v-for="item in props.check.items" :key="item.id" class="row">
        <span class="row-main">
          <span class="row-title" style="font-weight: 540">
            {{ item.label || "Unnamed item" }}
          </span>
        </span>
        <span class="amount">
          {{ formatCurrency(item.amount, props.check.currencySymbol) }}
        </span>
      </div>
    </div>

    <div class="sheet-section-label">Fees</div>
    <div class="list">
      <template v-if="props.check.fees.length > 0">
        <div v-for="fee in props.check.fees" :key="fee.id" class="row">
          <span class="row-main">
            <span class="row-title" style="font-weight: 540">
              {{ fee.label || "Fee" }}
            </span>
          </span>
          <span class="amount">
            {{ formatCurrency(fee.amount, props.check.currencySymbol) }}
          </span>
        </div>
      </template>
      <div v-else class="row">
        <span class="row-main">
          <span class="row-sub">No fees</span>
        </span>
      </div>
    </div>

    <div class="kv-list gap-top-sm">
      <div class="kv-row">
        <span class="kv-label">Subtotal</span>
        <span class="kv-value">
          {{ formatCurrency(itemsSubtotal, props.check.currencySymbol) }}
        </span>
      </div>
      <div class="kv-row">
        <span class="kv-label">Fees</span>
        <span class="kv-value">
          {{ formatCurrency(feesTotal, props.check.currencySymbol) }}
        </span>
      </div>
      <div class="kv-row total">
        <span class="kv-label">Total</span>
        <span class="kv-value">
          {{ formatCurrency(grandTotal, props.check.currencySymbol) }}
        </span>
      </div>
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
