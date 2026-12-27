<script setup lang="ts">
defineProps<{
  icon?: string;
  title: string;
  message?: string;
}>();
</script>

<template>
  <div class="empty-block">
    <span v-if="icon" class="empty-icon">
      <UIcon :name="icon" class="size-6" aria-hidden="true" />
    </span>
    <div class="empty-title">{{ title }}</div>
    <div v-if="message" class="empty-sub">{{ message }}</div>
    <div v-if="$slots.actions" class="empty-actions">
      <slot name="actions" />
    </div>
  </div>
</template>
