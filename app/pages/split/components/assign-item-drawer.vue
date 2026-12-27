<script setup lang="ts">
const props = defineProps<{
  itemId: string;
}>();

const emit = defineEmits<{
  done: [];
}>();

const draft = useDraftStore();

const item = computed(
  () => draft.draft?.items.find((entry) => entry.id === props.itemId) ?? null
);
const guests = computed(() => draft.draft?.guests ?? []);

const count = computed(() => item.value?.guestIds.length ?? 0);
const totalGuests = computed(() => guests.value.length);
const allSelected = computed(
  () => totalGuests.value > 0 && count.value === totalGuests.value
);
const partiallySelected = computed(
  () => count.value > 0 && count.value < totalGuests.value
);
const countLabel = computed(
  () => `${count.value} ${count.value === 1 ? "person" : "people"}`
);
const checkState = computed(() => {
  if (allSelected.value) return "true";
  if (partiallySelected.value) return "mixed";
  return "false";
});
const checkboxIcon = computed(() => {
  if (allSelected.value) return "i-lucide-check";
  if (partiallySelected.value) return "i-lucide-minus";
  return "i-lucide-check";
});
const selectAllLabel = computed(() =>
  allSelected.value ? "Deselect all guests" : "Select all guests"
);

function toggleAll() {
  if (!item.value) return;
  if (allSelected.value) {
    draft.setItemGuests(item.value.id, []);
  } else {
    draft.setItemGuests(
      item.value.id,
      guests.value.map((guest) => guest.id)
    );
  }
}

function toggleGuest(guestId: string) {
  if (!item.value) return;
  draft.toggleItemGuest(item.value.id, guestId);
}
</script>

<template>
  <div v-if="item">
    <div class="drawer-title">Split between</div>
    <div class="assign-head">
      <span class="assign-count" :class="{ empty: count === 0 }">
        {{ countLabel }}
      </span>
      <button
        type="button"
        class="assign-check"
        role="checkbox"
        :aria-checked="checkState"
        :aria-label="selectAllLabel"
        @click="toggleAll"
      >
        <span
          class="check-box"
          :class="{ on: allSelected, partial: partiallySelected }"
        >
          <UIcon :name="checkboxIcon" class="size-3.5" aria-hidden="true" />
        </span>
      </button>
    </div>
    <div class="select-list">
      <button
        v-for="(guest, index) in guests"
        :key="guest.id"
        type="button"
        class="select-row"
        :class="{ selected: item.guestIds.includes(guest.id) }"
        @click="toggleGuest(guest.id)"
      >
        <span class="select-main">
          <span class="select-title">{{ guestDisplayName(guest, index) }}</span>
        </span>
        <span
          class="check-box"
          :class="{ on: item.guestIds.includes(guest.id) }"
        >
          <UIcon name="i-lucide-check" class="size-3.5" aria-hidden="true" />
        </span>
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
