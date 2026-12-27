<script setup lang="ts">
const props = defineProps<{
  itemId: string | null;
}>();

const emit = defineEmits<{
  close: [];
}>();

const draft = useDraftStore();

const existing = computed(() =>
  props.itemId
    ? draft.draft?.items.find((item) => item.id === props.itemId) ?? null
    : null
);

const label = ref(existing.value?.label ?? "");
const amount = ref(existing.value?.amount ?? 0);

const decimals = computed(() => {
  const symbol = draft.draft?.currencySymbol ?? "$";
  return symbol === "¥" || symbol === "¢" ? 0 : 2;
});

const isNew = computed(() => !props.itemId);
const canSave = computed(
  () => label.value.trim().length > 0 && amount.value > 0
);

function onLabelInput(event: Event) {
  const target = event.target as HTMLInputElement;
  label.value = target.value;
}

function onSave() {
  if (!canSave.value) return;
  if (props.itemId) {
    draft.updateItem(props.itemId, {
      label: label.value.trim(),
      amount: amount.value,
    });
  } else {
    draft.addItem(label.value.trim(), amount.value);
  }
  emit("close");
}
</script>

<template>
  <div data-item-editor>
    <div class="drawer-title">{{ isNew ? "Add item" : "Edit item" }}</div>
    <div class="field-list">
      <label class="field-row item-field-row">
        <span class="field-label">Name</span>
        <input
          class="input"
          :value="label"
          placeholder="Item name"
          aria-label="Item name"
          autocomplete="off"
          @input="onLabelInput"
        />
      </label>
      <label class="field-row item-field-row">
        <span class="field-label">Amount</span>
        <CurrencyInput
          v-model="amount"
          :decimals="decimals"
          placeholder="0.00"
          aria-label="Amount"
          class="item-amount-input"
        />
      </label>
    </div>
    <div class="drawer-foot">
      <button
        type="button"
        class="btn btn-ghost btn-compact"
        @click="emit('close')"
      >
        Cancel
      </button>
      <UButton
        class="btn btn-primary btn-compact"
        label="Save"
        :disabled="!canSave"
        @click="onSave"
      />
    </div>
  </div>
</template>
