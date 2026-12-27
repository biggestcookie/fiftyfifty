<script setup lang="ts">
import { FeesMode } from "~/types/check";

const emit = defineEmits<{
  done: [];
}>();

const draft = useDraftStore();

const feesMode = computed<FeesMode>({
  get: () => draft.draft?.feesMode ?? FeesMode.Proportional,
  set: (value) => {
    draft.setFeesMode(value);
  },
});

const options = [
  {
    label: "Proportional",
    value: FeesMode.Proportional,
    description: "Split fees based on each guest's share of items",
  },
  {
    label: "Equal",
    value: FeesMode.Equal,
    description: "Split fees evenly across all guests",
  },
];
</script>

<template>
  <div>
    <div class="drawer-title">Tax &amp; tip split</div>
    <div class="select-list">
      <button
        v-for="option in options"
        :key="option.value"
        type="button"
        class="select-row radio"
        :class="{ selected: feesMode === option.value }"
        role="radio"
        :aria-checked="feesMode === option.value"
        @click="feesMode = option.value"
      >
        <span class="select-main">
          <span class="select-title">{{ option.label }}</span>
          <span class="select-sub">{{ option.description }}</span>
        </span>
        <span class="check-circle" :class="{ on: feesMode === option.value }">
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
