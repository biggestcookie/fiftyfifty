<script setup lang="ts">
const open = defineModel<boolean>({ default: false });
const onDeviceOnly = defineModel<boolean>("onDeviceOnly", { default: false });

const props = defineProps<{
  deviceSupported?: boolean | null;
  cameraBlocked?: boolean;
  cameraAvailable?: boolean;
}>();

const emit = defineEmits<{
  takePhoto: [];
  chooseLibrary: [];
}>();

const GEMINI_DATA_RETENTION_URL =
  "https://docs.cloud.google.com/gemini/platform/resources/zero-data-retention";

const unsupported = computed(() => props.deviceSupported === false);
const cameraIntrinsicAvailable = computed(
  () => props.cameraAvailable !== false
);
const showTakePhoto = computed(
  () => cameraIntrinsicAvailable.value && !props.cameraBlocked
);
const modeTitle = computed(() =>
  onDeviceOnly.value ? "Scan offline" : "Scan receipt with AI"
);

function toggleOnDevice() {
  if (unsupported.value) return;
  onDeviceOnly.value = !onDeviceOnly.value;
}
</script>

<template>
  <AppSheet v-model="open" title="Scan receipt">
    <div class="select-list">
      <button
        v-if="showTakePhoto"
        type="button"
        class="select-row"
        @click="emit('takePhoto')"
      >
        <span class="tile tile-muted">
          <UIcon name="i-lucide-camera" class="size-5" aria-hidden="true" />
        </span>
        <span class="select-main">
          <span class="select-title">Take photo</span>
        </span>
        <span class="row-chev">
          <UIcon
            name="i-lucide-chevron-right"
            class="size-5"
            aria-hidden="true"
          />
        </span>
      </button>
      <button type="button" class="select-row" @click="emit('chooseLibrary')">
        <span class="tile tile-muted">
          <UIcon name="i-lucide-image" class="size-5" aria-hidden="true" />
        </span>
        <span class="select-main">
          <span class="select-title">Choose from library</span>
        </span>
        <span class="row-chev">
          <UIcon
            name="i-lucide-chevron-right"
            class="size-5"
            aria-hidden="true"
          />
        </span>
      </button>
    </div>

    <div
      v-if="props.cameraBlocked"
      class="scan-panel warning gap-top-sm"
      role="alert"
    >
      <span class="scan-panel-icon">
        <UIcon name="i-lucide-shield-alert" class="size-5" aria-hidden="true" />
      </span>
      <div class="scan-panel-body">
        <div class="scan-panel-title">Camera access blocked</div>
        <div class="scan-panel-sub">
          You can still pick a photo from your library.
        </div>
      </div>
    </div>

    <div class="select-list gap-top-sm">
      <div
        class="switch-row"
        role="switch"
        :aria-checked="!onDeviceOnly"
        :aria-disabled="unsupported ? 'true' : undefined"
        :tabindex="unsupported ? -1 : 0"
        @click="toggleOnDevice"
        @keydown.enter.prevent="toggleOnDevice"
        @keydown.space.prevent="toggleOnDevice"
      >
        <span class="tile tile-muted">
          <UIcon name="i-lucide-smartphone" class="size-5" aria-hidden="true" />
        </span>
        <span class="select-main">
          <span class="select-title">{{ modeTitle }}</span>
          <span v-if="onDeviceOnly" class="select-sub">
            Read by OCR on your device.
          </span>
          <span v-else class="select-sub">
            Read by Gemini AI, and image is not retained.
            <a
              class="sheet-link"
              :href="GEMINI_DATA_RETENTION_URL"
              target="_blank"
              rel="noopener noreferrer"
              @click.stop
              @keydown.stop
            >
              Read more
            </a>
          </span>
        </span>
        <span class="switch" :class="{ on: !onDeviceOnly }">
          <span class="switch-thumb" />
        </span>
      </div>
    </div>

    <p v-if="unsupported" class="sheet-note">
      Offline scanning isn't supported on this browser. AI scanning still works.
    </p>
  </AppSheet>
</template>
