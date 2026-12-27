<script setup lang="ts">
const open = defineModel<boolean>({ default: false });
const dontAsk = defineModel<boolean>("dontAsk", { default: false });

const emit = defineEmits<{
  confirm: [];
  cancel: [];
}>();

function toggleDontAsk() {
  dontAsk.value = !dontAsk.value;
}
</script>

<template>
  <AppSheet v-model="open" title="Share this check?">
    <ul class="sheet-bullets">
      <li>
        Sharing uploads this check temporarily and deletes it after 7 days.
      </li>
      <li>
        Your payment handles (Venmo, Zelle), if provided, will be uploaded as
        well.
      </li>
      <li>Images are never uploaded or stored.</li>
    </ul>
    <p class="sheet-copy">Continue?</p>
    <div class="select-list gap-top-sm">
      <button
        type="button"
        class="select-row"
        :class="{ selected: dontAsk }"
        role="checkbox"
        :aria-checked="dontAsk"
        @click="toggleDontAsk"
      >
        <span class="select-main">
          <span class="select-title">Yes, don't ask me again</span>
        </span>
        <span class="check-box" :class="{ on: dontAsk }">
          <UIcon name="i-lucide-check" class="size-3.5" aria-hidden="true" />
        </span>
      </button>
    </div>
    <template #footer>
      <UButton
        class="btn btn-primary btn-block"
        label="Continue"
        @click="emit('confirm')"
      />
      <button
        type="button"
        class="btn btn-ghost btn-block"
        @click="emit('cancel')"
      >
        Cancel
      </button>
    </template>
  </AppSheet>
</template>
