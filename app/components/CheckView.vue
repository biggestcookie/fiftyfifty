<script setup lang="ts">
import type { Check } from "~/types/check";
import type { GuestBreakdownRow } from "~/utils/guestBreakdown";
import CheckSummary from "~/components/check/CheckSummary.vue";
import GuestList from "~/components/check/GuestList.vue";
import GuestBreakdownDrawer from "~/components/check/GuestBreakdownDrawer.vue";
import ReceiptDrawer from "~/components/check/ReceiptDrawer.vue";
import PaymentSheet from "~/components/check/PaymentSheet.vue";

const props = defineProps<{
  check: Check;
  owner?: boolean;
}>();

const activeDrawer = ref<
  { type: "receipt" } | { type: "guest"; guestId: string } | null
>(null);

const paymentOpen = ref(false);
const paymentPreselected = ref<string[]>([]);

const rows = computed<GuestBreakdownRow[]>(() =>
  computeGuestBreakdowns(props.check)
);

const hasHandles = computed(() =>
  Boolean(props.check.venmoHandle || props.check.zelleHandle)
);

const receiptOpen = computed(() => activeDrawer.value?.type === "receipt");
const activeGuestId = computed(() =>
  activeDrawer.value?.type === "guest" ? activeDrawer.value.guestId : null
);

function closeDrawer() {
  activeDrawer.value = null;
}

function toggleReceipt() {
  if (receiptOpen.value) {
    activeDrawer.value = null;
    return;
  }
  activeDrawer.value = { type: "receipt" };
}

function toggleGuest(guestId: string) {
  if (activeGuestId.value === guestId) {
    activeDrawer.value = null;
    return;
  }
  activeDrawer.value = { type: "guest", guestId };
}

function openPayment(guestIds: string[] = []) {
  activeDrawer.value = null;
  paymentPreselected.value = guestIds;
  paymentOpen.value = true;
}

function payGuest(guestId: string) {
  openPayment([guestId]);
}

defineExpose({ openPayment, closeDrawer });
</script>

<template>
  <main class="app-scroll">
    <CheckSummary :check="check" :owner="props.owner" />

    <div class="list check-section">
      <button
        type="button"
        class="row"
        data-drawer-trigger
        :class="{ 'drawer-open': receiptOpen }"
        :aria-expanded="receiptOpen"
        @click="toggleReceipt"
      >
        <span class="tile">
          <UIcon name="i-lucide-receipt" class="size-5" aria-hidden="true" />
        </span>
        <span class="row-main">
          <span class="row-title">Receipt</span>
          <span class="row-sub">
            {{ check.items.length }}
            {{ check.items.length === 1 ? "item" : "items" }} ·
            {{ check.fees.length }}
            {{ check.fees.length === 1 ? "fee" : "fees" }}
          </span>
        </span>
        <span class="row-chev">
          <UIcon
            :name="
              receiptOpen ? 'i-lucide-chevron-down' : 'i-lucide-chevron-right'
            "
            class="size-5"
            aria-hidden="true"
          />
        </span>
      </button>
      <AppDrawer v-if="receiptOpen" label="Receipt" @close="closeDrawer">
        <ReceiptDrawer :check="check" @done="closeDrawer" />
      </AppDrawer>
    </div>

    <div class="section-head">
      <h2 class="section-title">Who owes what</h2>
      <span class="section-meta">
        {{ rows.length }} {{ rows.length === 1 ? "guest" : "guests" }}
      </span>
    </div>

    <GuestList
      :rows="rows"
      :currency-symbol="check.currencySymbol"
      :active-guest-id="activeGuestId"
      @select="toggleGuest"
    >
      <template #drawer="{ row }">
        <AppDrawer
          :key="row.guest.id"
          label="Guest breakdown"
          @close="closeDrawer"
        >
          <GuestBreakdownDrawer
            :row="row"
            :currency-symbol="check.currencySymbol"
            :has-handles="hasHandles"
            @pay="payGuest(row.guest.id)"
            @done="closeDrawer"
          />
        </AppDrawer>
      </template>
    </GuestList>

    <PaymentSheet
      v-model="paymentOpen"
      :check="check"
      :preselected-guest-ids="paymentPreselected"
    />
  </main>
</template>
