<script setup lang="ts">
import type { GuestBreakdownRow } from "~/utils/guestBreakdown";

const props = defineProps<{
  row: GuestBreakdownRow;
  currencySymbol: string;
  hasHandles: boolean;
}>();

const emit = defineEmits<{
  pay: [];
  done: [];
}>();
</script>

<template>
  <div>
    <div class="breakdown-hero">
      <span class="label">Guest total</span>
      <span class="value">
        {{ formatCurrency(props.row.total, props.currencySymbol) }}
      </span>
    </div>

    <div class="sheet-section-label">Items</div>
    <p v-if="props.row.items.length === 0" class="sheet-note">
      No items assigned.
    </p>
    <div v-else class="list">
      <div v-for="entry in props.row.items" :key="entry.item.id" class="row">
        <span class="row-main">
          <span class="row-title" style="font-weight: 540">
            {{ entry.item.label || "Unnamed item" }}
          </span>
        </span>
        <span class="row-side">
          <span class="split-formula">
            {{ formatCurrency(entry.item.amount, props.currencySymbol) }}
            ÷ {{ Math.max(entry.item.guestIds.length, 1) }}
          </span>
          <span class="amount">
            {{ formatCurrency(entry.share, props.currencySymbol) }}
          </span>
        </span>
      </div>
    </div>

    <div class="kv-list gap-top-sm">
      <div class="kv-row">
        <span class="kv-label">Tax/tip share</span>
        <span class="kv-value">
          {{ formatCurrency(props.row.taxTipShare, props.currencySymbol) }}
        </span>
      </div>
      <div class="kv-row total">
        <span class="kv-label">Total</span>
        <span class="kv-value">
          {{ formatCurrency(props.row.total, props.currencySymbol) }}
        </span>
      </div>
    </div>

    <div class="drawer-foot">
      <button
        v-if="props.hasHandles"
        type="button"
        class="btn btn-soft btn-compact"
        @click="emit('pay')"
      >
        <UIcon name="i-lucide-send" class="size-4" aria-hidden="true" />
        Pay this share
      </button>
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
