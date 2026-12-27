<script setup lang="ts">
import type { Check } from "~/types/check";
import { openVenmoWithFallback, tryZelleScheme } from "~/utils/payment";
import { formatZelleHandle } from "~/utils/zelle";

const open = defineModel<boolean>({ default: false });

const props = defineProps<{
  check: Check;
  preselectedGuestIds?: string[];
}>();

type PaymentMethodKey = "venmo" | "zelle";

const step = ref<1 | 2>(1);
const selectedGuestIds = ref<Set<string>>(new Set());
const method = ref<PaymentMethodKey | null>(null);
const zelleCopyState = ref(false);
const handleCopied = ref(false);
const paying = ref(false);
let copiedTimer: ReturnType<typeof setTimeout> | null = null;

const rows = computed(() => computeGuestBreakdowns(props.check));

const formattedZelle = computed(() =>
  props.check.zelleHandle ? formatZelleHandle(props.check.zelleHandle) : ""
);

interface MethodOption {
  key: PaymentMethodKey;
  title: string;
  sub: string;
  tile: string;
}

const methods = computed<MethodOption[]>(() => {
  const list: MethodOption[] = [];
  if (props.check.venmoHandle) {
    list.push({
      key: "venmo",
      title: "Venmo",
      sub: `@${props.check.venmoHandle}`,
      tile: "V",
    });
  }
  if (formattedZelle.value) {
    list.push({
      key: "zelle",
      title: "Zelle",
      sub: formattedZelle.value,
      tile: "Z",
    });
  }
  return list;
});

function resetState() {
  const validIds = new Set(rows.value.map((row) => row.guest.id));
  const preselected = (props.preselectedGuestIds ?? []).filter((id) =>
    validIds.has(id)
  );
  selectedGuestIds.value = new Set(preselected);
  step.value = 1;
  const available = methods.value;
  method.value = available.length === 1 ? available[0]?.key ?? null : null;
  zelleCopyState.value = false;
  handleCopied.value = false;
  paying.value = false;
}

watch(
  () => open.value,
  (isOpen) => {
    if (isOpen) resetState();
  }
);

watch(
  () => props.preselectedGuestIds,
  () => {
    if (open.value) resetState();
  }
);

const selectedRows = computed(() =>
  rows.value.filter((row) => selectedGuestIds.value.has(row.guest.id))
);

const selectedTotal = computed(() =>
  selectedRows.value.reduce((sum, row) => sum + row.total, 0)
);

const selectedSummary = computed(() => {
  const count = selectedRows.value.length;
  if (count === 1) return selectedRows.value[0]?.displayName ?? "";
  return `${count} guests`;
});

const canContinue = computed(() => selectedTotal.value > 0);

function toggleGuest(id: string) {
  const next = new Set(selectedGuestIds.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  selectedGuestIds.value = next;
}

const paymentNote = computed(() => {
  const labels = new Set<string>();
  for (const row of selectedRows.value) {
    for (const guestItem of row.items) {
      labels.add(guestItem.item.label || "Unnamed item");
    }
  }
  if (labels.size === 0) return checkName(props.check);
  return Array.from(labels).join(", ");
});

const payButtonLabel = computed(() => {
  const amount = formatCurrency(
    selectedTotal.value,
    props.check.currencySymbol
  );
  if (method.value === "venmo" && props.check.venmoHandle) {
    return `Pay ${amount} to ${props.check.venmoHandle} on Venmo`;
  }
  if (method.value === "zelle" && formattedZelle.value) {
    return `Pay ${amount} to ${formattedZelle.value} on Zelle`;
  }
  return "";
});

const sheetTitle = computed(() => {
  if (zelleCopyState.value) return "Couldn’t open Zelle link";
  if (step.value === 1) return "Who are you paying for?";
  return "How would you like to pay?";
});

const sheetDescription = computed(() => {
  if (zelleCopyState.value) return undefined;
  return step.value === 1 ? "Step 1 of 2" : "Step 2 of 2";
});

function goToMethod() {
  if (!canContinue.value) return;
  step.value = 2;
}

function backToGuests() {
  step.value = 1;
}

async function copyZelleHandle() {
  if (!props.check.zelleHandle) return;
  try {
    await navigator.clipboard.writeText(props.check.zelleHandle);
    handleCopied.value = true;
    if (copiedTimer) clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => {
      handleCopied.value = false;
      copiedTimer = null;
    }, 2000);
  } catch {
    // Clipboard may be unavailable; the sheet still shows the handle inline
    // so the user can copy manually if needed.
  }
}

async function onConfirmPay() {
  if (paying.value || !canContinue.value || !method.value) return;
  paying.value = true;
  try {
    if (method.value === "venmo" && props.check.venmoHandle) {
      await openVenmoWithFallback(
        props.check.venmoHandle,
        selectedTotal.value,
        paymentNote.value
      );
      open.value = false;
    } else if (method.value === "zelle" && props.check.zelleHandle) {
      const opened = await tryZelleScheme(props.check.zelleHandle);
      if (opened) {
        open.value = false;
        return;
      }
      await copyZelleHandle();
      zelleCopyState.value = true;
    }
  } finally {
    paying.value = false;
  }
}

onBeforeUnmount(() => {
  if (copiedTimer) clearTimeout(copiedTimer);
});
</script>

<template>
  <AppSheet v-model="open" :title="sheetTitle" :description="sheetDescription">
    <template v-if="zelleCopyState">
      <p class="sheet-copy zelle-copy">
        Copied <code>{{ formattedZelle }}</code> to clipboard — open your
        banking app and paste it into Zelle's "Send" field.
      </p>
    </template>

    <template v-else-if="step === 1">
      <p class="sheet-copy">
        Choose who you're covering. You can pick more than one person.
      </p>
      <div class="select-list gap-top-sm">
        <button
          v-for="row in rows"
          :key="row.guest.id"
          type="button"
          class="select-row"
          :class="{ selected: selectedGuestIds.has(row.guest.id) }"
          role="checkbox"
          :aria-checked="selectedGuestIds.has(row.guest.id)"
          @click="toggleGuest(row.guest.id)"
        >
          <span class="select-main">
            <span class="select-title">{{ row.displayName }}</span>
            <span class="select-sub">
              {{ row.itemCount }} {{ row.itemCount === 1 ? "item" : "items" }}
            </span>
          </span>
          <span class="amount">
            {{ formatCurrency(row.total, props.check.currencySymbol) }}
          </span>
          <span
            class="check-box"
            :class="{ on: selectedGuestIds.has(row.guest.id) }"
          >
            <UIcon name="i-lucide-check" class="size-3.5" aria-hidden="true" />
          </span>
        </button>
      </div>
      <div class="payment-total-row">
        <span>Selected total</span>
        <strong>
          {{ formatCurrency(selectedTotal, props.check.currencySymbol) }}
        </strong>
      </div>
    </template>

    <template v-else>
      <p class="sheet-copy">
        Paying for {{ selectedSummary }} ·
        {{ formatCurrency(selectedTotal, props.check.currencySymbol) }}
      </p>
      <div class="select-list gap-top-sm">
        <button
          v-for="item in methods"
          :key="item.key"
          type="button"
          class="select-row radio"
          :class="{ selected: method === item.key }"
          role="radio"
          :aria-checked="method === item.key"
          @click="method = item.key"
        >
          <span class="tile tile-muted">{{ item.tile }}</span>
          <span class="select-main">
            <span class="select-title">{{ item.title }}</span>
            <span class="select-sub">{{ item.sub }}</span>
          </span>
          <span class="check-circle" :class="{ on: method === item.key }">
            <UIcon name="i-lucide-check" class="size-3.5" aria-hidden="true" />
          </span>
        </button>
      </div>
    </template>

    <template #footer>
      <template v-if="zelleCopyState">
        <div class="sheet-actions-row">
          <button
            type="button"
            class="btn btn-secondary"
            @click="copyZelleHandle"
          >
            <UIcon
              :name="handleCopied ? 'i-lucide-check' : 'i-lucide-copy'"
              class="size-4"
              aria-hidden="true"
            />
            {{ handleCopied ? "Copied!" : "Copy again" }}
          </button>
          <UButton class="btn btn-primary" label="Done" @click="open = false" />
        </div>
      </template>
      <template v-else-if="step === 1">
        <UButton
          class="btn btn-primary btn-block"
          label="Continue"
          :disabled="!canContinue"
          @click="goToMethod"
        />
      </template>
      <template v-else>
        <UButton
          class="btn btn-primary btn-block"
          :label="payButtonLabel || 'Choose a payment method'"
          icon="i-lucide-send"
          :loading="paying"
          :disabled="!method || !canContinue || paying"
          @click="onConfirmPay"
        />
        <button
          type="button"
          class="btn btn-ghost btn-block"
          :disabled="paying"
          @click="backToGuests"
        >
          Back
        </button>
      </template>
    </template>
  </AppSheet>
</template>
