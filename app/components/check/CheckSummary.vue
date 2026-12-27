<script setup lang="ts">
import type { Check } from "~/types/check";

const props = defineProps<{
  check: Check;
  owner?: boolean;
}>();

const createdAtText = computed(() =>
  new Date(props.check.createdAt).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  })
);

const grandTotal = computed(() =>
  Object.values(props.check.totals).reduce((sum, value) => sum + value, 0)
);

type ShareTone = "success" | "warning" | "error";

const shareStatus = computed<{
  label: string;
  tone: ShareTone;
  icon: string;
} | null>(() => {
  if (!props.owner) return null;
  const { share } = props.check;
  if (!share) return null;
  if (share.pendingSync) {
    return {
      label: "Changes waiting to sync",
      tone: "warning",
      icon: "i-lucide-refresh-cw",
    };
  }
  if (share.expiresAt <= Date.now()) {
    return {
      label: "Shared link expired",
      tone: "error",
      icon: "i-lucide-clock",
    };
  }

  // Small tolerance for server/client clock skew so a fresh 7-day link
  // doesn't read as 8 days.
  const days = Math.max(
    1,
    Math.ceil((share.expiresAt - Date.now() - 60_000) / 86_400_000)
  );
  return {
    label: `Shared link active · expires in ${days} day${
      days === 1 ? "" : "s"
    }`,
    tone: "success",
    icon: "i-lucide-check",
  };
});
</script>

<template>
  <section class="check-summary">
    <h1 class="check-name">{{ checkName(check) }}</h1>
    <p class="check-date">{{ createdAtText }}</p>
    <div class="check-total-row">
      <span class="check-total-label">Total</span>
      <span class="check-total">
        {{ formatCurrency(grandTotal, check.currencySymbol) }}
      </span>
    </div>
    <div
      v-if="shareStatus"
      class="check-status"
      :class="`badge-${shareStatus.tone}`"
      role="status"
    >
      <UIcon :name="shareStatus.icon" class="size-3.5" aria-hidden="true" />
      <span>{{ shareStatus.label }}</span>
    </div>
  </section>
</template>
