<script setup lang="ts">
import Guests from "~/pages/split/components/guests.vue";
import Items from "~/pages/split/components/items.vue";
import Receipt from "~/pages/split/components/receipt.vue";
import { Step } from "~/types/check";

const draft = useDraftStore();
const flow = useSplitFlow();
const router = useRouter();
const toast = useToast();
const startNewRequested = useState<boolean>("split-start-new", () => false);

if (startNewRequested.value) {
  startNewRequested.value = false;
  flow.start();
} else if (!draft.isActive) {
  flow.start();
}

const detailsOpen = ref(false);
const savingOnBack = ref(false);

const currentStep = computed(() => draft.draft?.currentStep ?? Step.Guests);
const displayedStep = ref(currentStep.value);
const headerStep = ref(currentStep.value);

watch(currentStep, (step) => {
  displayedStep.value = step;
});

function onStepAfterLeave() {
  headerStep.value = displayedStep.value;
}

const stepInfo = computed(() => {
  if (headerStep.value === Step.Items) {
    return { title: "Items", number: 2 };
  }
  if (headerStep.value === Step.Receipt) {
    return { title: "Assign", number: 3 };
  }
  return { title: "Guests", number: 1 };
});

watch(currentStep, () => {
  detailsOpen.value = false;
});

function toggleDetails() {
  detailsOpen.value = !detailsOpen.value;
}

function closeDetails() {
  detailsOpen.value = false;
}

function draftIsCompletable(): boolean {
  const current = draft.draft;
  if (!current) return false;
  if (draft.guestCount === 0 || draft.itemCount === 0) return false;
  return current.items.every(
    (item) =>
      item.label.trim().length > 0 &&
      item.amount > 0 &&
      item.guestIds.length > 0
  );
}

async function onBack() {
  detailsOpen.value = false;
  if (currentStep.value === Step.Receipt) {
    flow.gotoStep(Step.Items);
    return;
  }
  if (currentStep.value === Step.Items) {
    flow.gotoStep(Step.Guests);
    return;
  }
  if (draft.editingCheckId) {
    if (savingOnBack.value) return;
    savingOnBack.value = true;
    try {
      if (!draftIsCompletable()) {
        toast.add({
          title: "Finish the check before saving.",
          color: "warning",
        });
        return;
      }
      await flow.finalize();
    } finally {
      savingOnBack.value = false;
    }
    return;
  }
  router.push("/");
}
</script>

<template>
  <div class="app-screen">
    <AppBar
      :title="stepInfo.title"
      :meta="`Step ${stepInfo.number} of 3`"
      :progress="stepInfo.number / 3"
      show-back
      @back="onBack"
    >
      <template v-if="!draft.editingCheckId" #trailing>
        <button
          type="button"
          class="iconbtn"
          aria-label="Check details"
          :aria-expanded="detailsOpen"
          @click="toggleDetails"
        >
          <UIcon name="i-lucide-ellipsis" class="size-5" aria-hidden="true" />
        </button>
      </template>
    </AppBar>

    <Transition name="step" mode="out-in" @after-leave="onStepAfterLeave">
      <Guests
        v-if="displayedStep === Step.Guests"
        :key="Step.Guests"
        :details-open="detailsOpen"
        @toggle-details="toggleDetails"
        @close-details="closeDetails"
      />
      <Items
        v-else-if="displayedStep === Step.Items"
        :key="Step.Items"
        :details-open="detailsOpen"
        @close-details="closeDetails"
      />
      <Receipt
        v-else
        :key="Step.Receipt"
        :details-open="detailsOpen"
        @close-details="closeDetails"
      />
    </Transition>
  </div>
</template>
