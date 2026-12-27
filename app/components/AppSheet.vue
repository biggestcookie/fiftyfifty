<script setup lang="ts">
const open = defineModel<boolean>({ default: false });

const props = withDefaults(
  defineProps<{
    title?: string;
    description?: string;
    dismissible?: boolean;
    close?: boolean;
  }>(),
  {
    dismissible: true,
    close: true,
  }
);

function onOpenChange(value: boolean) {
  if (!value && !props.dismissible) return;
  open.value = value;
}

let previousFocus: HTMLElement | null = null;

watch(
  () => open.value,
  (isOpen) => {
    if (!isOpen) return;
    const active = document.activeElement;
    previousFocus =
      active instanceof HTMLElement && active !== document.body ? active : null;
  },
  { flush: "sync" }
);

function onAfterLeave() {
  if (document.querySelector('[role="dialog"][data-state="open"]')) {
    previousFocus = null;
    return;
  }
  const target = previousFocus;
  previousFocus = null;
  if (target && target.isConnected) {
    target.focus({ preventScroll: true });
  }
}
</script>

<template>
  <USlideover
    :open="open"
    side="bottom"
    :dismissible="props.dismissible"
    :close="props.close"
    :title="title"
    :description="description"
    :ui="{
      overlay: 'app-sheet-overlay',
      content: 'app-sheet',
      header: 'sheet-head',
      wrapper: 'sheet-titles',
      title: 'sheet-title',
      description: 'sheet-sub',
      body: 'sheet-body',
      footer: 'sheet-footer',
      close: 'iconbtn sheet-close',
    }"
    @update:open="onOpenChange"
    @after:leave="onAfterLeave"
  >
    <template #body>
      <slot />
    </template>
    <template v-if="$slots.description" #description>
      <slot name="description" />
    </template>
    <template v-if="$slots.footer" #footer>
      <slot name="footer" />
    </template>
  </USlideover>
</template>
