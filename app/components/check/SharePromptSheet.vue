<script setup lang="ts">
const open = defineModel<boolean>({ default: false });
const venmo = defineModel<string>("venmo", { default: "" });
const zelle = defineModel<string>("zelle", { default: "" });

const props = defineProps<{
  busy?: boolean;
  error?: string | null;
}>();

const emit = defineEmits<{
  confirm: [includePayment: boolean];
}>();

const hasHandle = computed(
  () => venmo.value.trim().length > 0 || zelle.value.trim().length > 0
);

function onVenmoInput(event: Event) {
  const target = event.target as HTMLInputElement;
  const cleaned = target.value.replace(/^@/, "").replace(/[^A-Za-z0-9_-]/g, "");
  if (cleaned !== target.value) target.value = cleaned;
  venmo.value = cleaned;
}

function onZelleInput(event: Event) {
  const target = event.target as HTMLInputElement;
  zelle.value = target.value;
}
</script>

<template>
  <AppSheet v-model="open" title="Share a new link?">
    <p class="sheet-copy">
      Your previous share link expired. Include payment details in the new link?
    </p>

    <div class="field-list gap-top-sm">
      <label class="field-row">
        <span class="field-label">Venmo</span>
        <input
          class="input"
          :value="venmo"
          placeholder="Username (no @)"
          type="text"
          autocomplete="off"
          @input="onVenmoInput"
        />
      </label>
      <label class="field-row">
        <span class="field-label">Zelle</span>
        <input
          class="input"
          :value="zelle"
          placeholder="Email or phone number"
          type="email"
          inputmode="email"
          autocomplete="off"
          @input="onZelleInput"
        />
      </label>
    </div>

    <p class="sheet-note">
      Sharing without payment details leaves your saved handles untouched.
    </p>

    <p v-if="props.error" class="sheet-error" role="alert">
      {{ props.error }}
    </p>

    <template #footer>
      <UButton
        class="btn btn-primary btn-block"
        label="Create link with payment details"
        :loading="props.busy"
        :disabled="props.busy || !hasHandle"
        @click="emit('confirm', true)"
      />
      <button
        type="button"
        class="btn btn-soft btn-block"
        :disabled="props.busy"
        @click="emit('confirm', false)"
      >
        Share without payment details
      </button>
      <button
        type="button"
        class="btn btn-ghost btn-block"
        :disabled="props.busy"
        @click="open = false"
      >
        Cancel
      </button>
    </template>
  </AppSheet>
</template>
