<script setup lang="ts">
const props = defineProps<{
  standalone?: boolean;
  label?: string;
}>();

const emit = defineEmits<{
  close: [];
}>();

const root = ref<HTMLElement | null>(null);
let previousFocus: HTMLElement | null = null;

function onPointerDown(event: PointerEvent) {
  if (!root.value) return;
  const target = event.target as Node | null;
  if (!target) return;
  if (root.value.contains(target)) return;
  const element = target as Element;
  if (
    typeof element.closest === "function" &&
    element.closest("[data-drawer-trigger]")
  ) {
    return;
  }
  emit("close");
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") emit("close");
}

onMounted(() => {
  const active = document.activeElement;
  previousFocus =
    active instanceof HTMLElement &&
    active !== document.body &&
    !root.value?.contains(active)
      ? active
      : null;
  document.addEventListener("pointerdown", onPointerDown, true);
  document.addEventListener("keydown", onKeydown);
  requestAnimationFrame(() => {
    root.value?.scrollIntoView({ block: "nearest" });
  });
});

onBeforeUnmount(() => {
  const active = document.activeElement;
  const hadFocusInside =
    root.value !== null &&
    active instanceof Node &&
    root.value.contains(active);
  document.removeEventListener("pointerdown", onPointerDown, true);
  document.removeEventListener("keydown", onKeydown);
  const target = previousFocus;
  previousFocus = null;
  if (hadFocusInside && target && target.isConnected) {
    requestAnimationFrame(() => target.focus({ preventScroll: true }));
  }
});
</script>

<template>
  <div
    ref="root"
    class="drawer-shell"
    :class="{ standalone: props.standalone }"
    :role="props.label ? 'region' : undefined"
    :aria-label="props.label"
  >
    <div class="inline-drawer">
      <slot />
    </div>
  </div>
</template>
