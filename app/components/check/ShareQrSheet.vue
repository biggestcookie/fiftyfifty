<script setup lang="ts">
const open = defineModel<boolean>({ default: false });

const props = defineProps<{
  qrSvg?: string;
  url?: string;
  loading?: boolean;
  error?: string | null;
}>();

const emit = defineEmits<{
  retry: [];
}>();
</script>

<template>
  <AppSheet v-model="open" title="QR code">
    <div v-if="props.error" class="sheet-copy" role="alert">
      <p class="sheet-error" style="margin-top: 0">{{ props.error }}</p>
    </div>
    <div v-else class="qr-wrap">
      <div class="qr-card">
        <div v-if="props.loading || !props.qrSvg" class="qr-card-placeholder" />
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div v-else style="width: 100%; height: 100%" v-html="props.qrSvg" />
      </div>
      <p v-if="props.url" class="qr-url">{{ props.url }}</p>
    </div>

    <template #footer>
      <template v-if="props.error">
        <UButton
          class="btn btn-primary btn-block"
          label="Try again"
          :loading="props.loading"
          :disabled="props.loading"
          @click="emit('retry')"
        />
        <button
          type="button"
          class="btn btn-ghost btn-block"
          @click="open = false"
        >
          Done
        </button>
      </template>
      <button
        v-else
        type="button"
        class="btn btn-primary btn-block"
        @click="open = false"
      >
        Done
      </button>
    </template>
  </AppSheet>
</template>
