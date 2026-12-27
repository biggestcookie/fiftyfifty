<script setup lang="ts">
import { Step } from "~/types/check";
import type { Item } from "~/types/check";
import AssignItemDrawer from "./assign-item-drawer.vue";
import CheckDetailsDrawer from "./check-details-drawer.vue";
import FeesSplitDrawer from "./fees-split-drawer.vue";

const props = defineProps<{
  detailsOpen: boolean;
}>();

const emit = defineEmits<{
  closeDetails: [];
}>();

const draft = useDraftStore();
const flow = useSplitFlow();

type ActiveDrawer =
  | { type: "assign-item"; itemId: string }
  | { type: "fees-split" };

const activeDrawer = ref<ActiveDrawer | null>(null);
const finalizing = ref(false);

const items = computed(() => draft.draft?.items ?? []);
const guests = computed(() => draft.draft?.guests ?? []);
const empty = computed(() => items.value.length === 0);

const assignedCount = computed(
  () => items.value.filter((item) => item.guestIds.length > 0).length
);
const allAssigned = computed(
  () => !empty.value && assignedCount.value === items.value.length
);

const canFinalize = computed(() => {
  if (!draft.draft) return false;
  if (draft.guestCount === 0) return false;
  if (draft.itemCount === 0) return false;
  return draft.draft.items.every(
    (item) =>
      item.label.trim().length > 0 &&
      item.amount > 0 &&
      item.guestIds.length > 0
  );
});

const modeLabel = computed(() =>
  draft.draft?.feesMode === "equal" ? "Equal" : "Proportional"
);

const saveLabel = computed(() =>
  draft.editingCheckId ? "Save changes" : "Save check"
);

const runningTotal = computed(
  () =>
    items.value.reduce((sum, item) => sum + item.amount, 0) + draft.feesTotal
);

const feesSplitOpen = computed(() => activeDrawer.value?.type === "fees-split");

function isAssignOpen(itemId: string): boolean {
  return (
    activeDrawer.value?.type === "assign-item" &&
    activeDrawer.value.itemId === itemId
  );
}

watch(
  () => props.detailsOpen,
  (open) => {
    if (open) activeDrawer.value = null;
  }
);

function closeDrawer() {
  activeDrawer.value = null;
}

function toggleAssign(itemId: string) {
  if (isAssignOpen(itemId)) {
    activeDrawer.value = null;
    return;
  }
  if (props.detailsOpen) emit("closeDetails");
  activeDrawer.value = { type: "assign-item", itemId };
}

function onAssignDone(itemId: string) {
  const index = items.value.findIndex((item) => item.id === itemId);
  const next = index >= 0 ? items.value[index + 1] : undefined;
  if (next && next.guestIds.length === 0) {
    activeDrawer.value = { type: "assign-item", itemId: next.id };
    return;
  }
  activeDrawer.value = null;
}

function toggleFeesSplit() {
  if (feesSplitOpen.value) {
    activeDrawer.value = null;
    return;
  }
  if (props.detailsOpen) emit("closeDetails");
  activeDrawer.value = { type: "fees-split" };
}

function assignSummary(item: Item): { text: string; warn: boolean } {
  if (item.guestIds.length === 0) return { text: "Unassigned", warn: true };
  if (draft.guestCount > 0 && item.guestIds.length === draft.guestCount) {
    return { text: "Everyone", warn: false };
  }
  const names = guests.value
    .map((guest, index) => ({ guest, name: guestDisplayName(guest, index) }))
    .filter(({ guest }) => item.guestIds.includes(guest.id))
    .map(({ name }) => name);
  const [first] = names;
  if (!first) return { text: "Unassigned", warn: true };
  if (names.length === 1) return { text: first, warn: false };
  return { text: `${first} +${names.length - 1}`, warn: false };
}

function gotoItems() {
  flow.gotoStep(Step.Items);
}

function jumpToUnassigned() {
  const row = document.querySelector<HTMLElement>("[data-unassigned-row]");
  if (!row) return;
  row.scrollIntoView({ behavior: "smooth", block: "center" });
  row.classList.add("flash");
  window.setTimeout(() => row.classList.remove("flash"), 950);
}

async function onFinalize() {
  if (!canFinalize.value || finalizing.value) return;
  finalizing.value = true;
  try {
    await flow.finalize();
  } finally {
    finalizing.value = false;
  }
}
</script>

<template>
  <div class="step-screen">
    <main class="app-scroll">
      <AppDrawer
        v-if="props.detailsOpen"
        standalone
        label="Check details"
        @close="emit('closeDetails')"
      >
        <CheckDetailsDrawer @done="emit('closeDetails')" />
      </AppDrawer>

      <div v-if="empty" class="list">
        <EmptyState
          icon="i-lucide-receipt"
          title="No items to assign"
          message="Add items to the check first."
        >
          <template #actions>
            <button
              type="button"
              class="btn btn-secondary btn-compact"
              @click="gotoItems"
            >
              Go to items
            </button>
          </template>
        </EmptyState>
      </div>

      <template v-else>
        <p class="assign-progress">
          {{
            allAssigned
              ? "All items assigned"
              : `${assignedCount} of ${items.length} items assigned`
          }}
        </p>

        <div class="list">
          <template v-for="item in items" :key="item.id">
            <button
              type="button"
              class="row row-assign"
              data-drawer-trigger
              :data-unassigned-row="item.guestIds.length === 0 ? '' : undefined"
              :class="{ 'drawer-open': isAssignOpen(item.id) }"
              :aria-expanded="isAssignOpen(item.id)"
              @click="toggleAssign(item.id)"
            >
              <span class="row-main">
                <span class="row-title">{{
                  item.label || "Unnamed item"
                }}</span>
              </span>
              <span class="row-side">
                <span class="amount">
                  {{
                    formatCurrency(
                      item.amount,
                      draft.draft?.currencySymbol ?? "$"
                    )
                  }}
                </span>
                <span
                  class="assignment-summary"
                  :class="{ warn: assignSummary(item).warn }"
                >
                  {{ assignSummary(item).text }}
                </span>
              </span>
              <span class="row-chev">
                <UIcon
                  :name="
                    isAssignOpen(item.id)
                      ? 'i-lucide-chevron-down'
                      : 'i-lucide-chevron-right'
                  "
                  class="size-5"
                  aria-hidden="true"
                />
              </span>
            </button>
            <AppDrawer
              v-if="isAssignOpen(item.id)"
              :key="`assign-${item.id}`"
              label="Split between"
              @close="closeDrawer"
            >
              <AssignItemDrawer
                :item-id="item.id"
                @done="onAssignDone(item.id)"
              />
            </AppDrawer>
          </template>
        </div>

        <div class="list gap-top">
          <button
            type="button"
            class="row"
            data-drawer-trigger
            :class="{ 'drawer-open': feesSplitOpen }"
            :aria-expanded="feesSplitOpen"
            @click="toggleFeesSplit"
          >
            <span class="tile">
              <UIcon name="i-lucide-wallet" class="size-5" aria-hidden="true" />
            </span>
            <span class="row-main">
              <span class="row-title">Tax &amp; tip split</span>
              <span class="row-sub">{{ modeLabel }}</span>
            </span>
            <span class="row-chev">
              <UIcon
                :name="
                  feesSplitOpen
                    ? 'i-lucide-chevron-down'
                    : 'i-lucide-chevron-right'
                "
                class="size-5"
                aria-hidden="true"
              />
            </span>
          </button>
          <AppDrawer
            v-if="feesSplitOpen"
            label="Tax & tip split"
            @close="closeDrawer"
          >
            <FeesSplitDrawer @done="closeDrawer" />
          </AppDrawer>
        </div>
      </template>
    </main>

    <ActionDock
      :help="
        !empty && !allAssigned
          ? 'Assign every item to someone to save the check.'
          : undefined
      "
      help-interactive
      summary-label="Total"
      :summary-value="
        formatCurrency(runningTotal, draft.draft?.currencySymbol ?? '$')
      "
      @help-click="jumpToUnassigned"
    >
      <UButton
        class="btn btn-primary btn-block"
        :label="saveLabel"
        :loading="finalizing"
        :disabled="!canFinalize || finalizing"
        @click="onFinalize"
      />
    </ActionDock>
  </div>
</template>
