<script setup lang="ts">
defineProps<{
  summaryLabel?: string;
  summaryValue?: string;
  help?: string;
  helpInteractive?: boolean;
}>();

const emit = defineEmits<{
  helpClick: [];
}>();
</script>

<template>
  <footer class="dock">
    <button
      v-if="help && helpInteractive"
      type="button"
      class="dock-help"
      @click="emit('helpClick')"
    >
      {{ help }}
    </button>
    <p v-else-if="help" class="dock-help">{{ help }}</p>
    <div v-if="summaryValue" class="dock-summary">
      <span class="dock-caption">{{ summaryLabel }}</span>
      <span class="dock-amount">{{ summaryValue }}</span>
    </div>
    <div class="dock-actions">
      <slot />
    </div>
  </footer>
</template>
