<script setup lang="ts">
import { Step } from "~/types/check";
import CheckDetailsDrawer from "./check-details-drawer.vue";

const props = defineProps<{
  detailsOpen: boolean;
}>();

const emit = defineEmits<{
  toggleDetails: [];
  closeDetails: [];
}>();

const draft = useDraftStore();
const flow = useSplitFlow();

function updateGuestName(id: string, event: Event) {
  const target = event.target as HTMLInputElement;
  draft.setGuestName(id, target.value);
}

function onContinue() {
  flow.gotoStep(Step.Items);
}

function incrementGuests() {
  if (!draft.draft) return;
  draft.setGuestCount(draft.guestCount + 1);
}

function decrementGuests() {
  if (!draft.draft) return;
  draft.setGuestCount(Math.max(0, draft.guestCount - 1));
}
</script>

<template>
  <div class="step-screen">
    <main class="app-scroll">
      <div class="flow-head">
        <h1 class="screen-title">Who's splitting?</h1>
        <p class="screen-sub">Add the people splitting this check.</p>
      </div>

      <div class="stepper">
        <button
          type="button"
          class="stepper-btn"
          aria-label="Remove a guest"
          :disabled="draft.guestCount === 0"
          @click="decrementGuests"
        >
          <UIcon name="i-lucide-minus" class="size-6" aria-hidden="true" />
        </button>
        <div class="stepper-value">
          <span class="stepper-count">{{ draft.guestCount }}</span>
          <span class="stepper-label">
            {{ draft.guestCount === 1 ? "guest" : "guests" }}
          </span>
        </div>
        <button
          type="button"
          class="stepper-btn"
          aria-label="Add a guest"
          @click="incrementGuests"
        >
          <UIcon name="i-lucide-plus" class="size-6" aria-hidden="true" />
        </button>
      </div>

      <template v-if="draft.draft && draft.draft.guests.length > 0">
        <div class="section-head">
          <h2 class="section-title">
            Names <span class="muted" style="font-weight: 500">(optional)</span>
          </h2>
        </div>
        <div class="field-list">
          <label
            v-for="(guest, index) in draft.draft.guests"
            :key="guest.id"
            class="field-row"
          >
            <span class="field-label">Guest {{ index + 1 }}</span>
            <input
              class="input"
              :value="guest.name ?? ''"
              :placeholder="`Guest ${String.fromCharCode(65 + index)}`"
              autocomplete="off"
              @input="updateGuestName(guest.id, $event)"
            />
          </label>
        </div>
      </template>

      <div class="list gap-top">
        <button
          type="button"
          class="row"
          data-drawer-trigger
          :class="{ 'drawer-open': props.detailsOpen }"
          :aria-expanded="props.detailsOpen"
          @click="emit('toggleDetails')"
        >
          <span class="tile">
            <UIcon name="i-lucide-wallet" class="size-5" aria-hidden="true" />
          </span>
          <span class="row-main">
            <span class="row-title">Check details</span>
            <span class="row-sub">Name &amp; payment · optional</span>
          </span>
          <span class="row-chev">
            <UIcon
              :name="
                props.detailsOpen
                  ? 'i-lucide-chevron-down'
                  : 'i-lucide-chevron-right'
              "
              class="size-5"
              aria-hidden="true"
            />
          </span>
        </button>
        <AppDrawer
          v-if="props.detailsOpen"
          label="Check details"
          @close="emit('closeDetails')"
        >
          <CheckDetailsDrawer @done="emit('closeDetails')" />
        </AppDrawer>
      </div>

      <p v-if="draft.guestCount === 0" class="helper center">
        Add at least one guest to continue.
      </p>
    </main>

    <ActionDock>
      <UButton
        class="btn btn-primary btn-block"
        label="Continue"
        :disabled="draft.guestCount === 0"
        @click="onContinue"
      />
    </ActionDock>
  </div>
</template>
