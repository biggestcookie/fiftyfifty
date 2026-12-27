<script setup lang="ts">
import { normalizeZelleHandle } from "~/utils/zelle";

const emit = defineEmits<{
  done: [];
}>();

const draft = useDraftStore();

const venmoPattern = "[A-Za-z0-9_\\-]+";

function onNameInput(event: Event) {
  const target = event.target as HTMLInputElement;
  draft.setName(target.value);
}

function onVenmoInput(event: Event) {
  const target = event.target as HTMLInputElement;
  const cleaned = target.value.replace(/[^A-Za-z0-9_-]/g, "");
  if (cleaned !== target.value) {
    target.value = cleaned;
  }
  draft.setVenmoHandle(cleaned);
}

function onZelleInput(event: Event) {
  const target = event.target as HTMLInputElement;
  const cleaned = normalizeZelleHandle(target.value);
  if (cleaned !== target.value) {
    target.value = cleaned;
  }
  draft.setZelleHandle(cleaned);
}
</script>

<template>
  <div>
    <div class="drawer-title">Check details</div>
    <div class="field-list">
      <label class="field-row">
        <span class="field-label">Name</span>
        <input
          class="input"
          :value="draft.draft?.name ?? ''"
          placeholder="e.g. Joe's Pizza"
          autocomplete="off"
          @input="onNameInput"
        />
      </label>
      <label class="field-row">
        <span class="field-label">Venmo</span>
        <input
          class="input"
          :value="draft.draft?.venmoHandle ?? ''"
          placeholder="Username (no @)"
          :pattern="venmoPattern"
          type="text"
          inputmode="text"
          autocomplete="off"
          @input="onVenmoInput"
        />
      </label>
      <label class="field-row">
        <span class="field-label">Zelle</span>
        <input
          class="input"
          :value="draft.draft?.zelleHandle ?? ''"
          placeholder="Email or phone"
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
