<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string;
    meta?: string;
    showBack?: boolean;
    backIcon?: string;
    backAriaLabel?: string;
    progress?: number;
    centered?: boolean;
    wordmark?: boolean;
  }>(),
  {
    backIcon: "i-lucide-chevron-left",
    backAriaLabel: "Back",
  }
);

const emit = defineEmits<{
  back: [];
}>();
</script>

<template>
  <header class="app-topbar">
    <div class="topbar-leading">
      <slot name="leading">
        <button
          v-if="showBack"
          type="button"
          class="iconbtn"
          :aria-label="backAriaLabel"
          @click="emit('back')"
        >
          <UIcon :name="backIcon" class="size-6" aria-hidden="true" />
        </button>
      </slot>
    </div>
    <div class="topbar-titles" :class="{ centered }">
      <slot name="title">
        <div v-if="wordmark" class="wordmark">FiftyFifty</div>
        <div v-else-if="title" class="topbar-title">{{ title }}</div>
      </slot>
      <div v-if="meta" class="topbar-meta">{{ meta }}</div>
    </div>
    <div class="topbar-trailing">
      <slot name="trailing" />
    </div>
    <div
      v-if="progress !== undefined"
      class="progress"
      role="progressbar"
      :aria-valuenow="Math.round(progress * 100)"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-label="Split progress"
    >
      <span :style="{ width: `${Math.round(progress * 100)}%` }" />
    </div>
  </header>
</template>
