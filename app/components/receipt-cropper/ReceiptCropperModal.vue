<script setup lang="ts">
import { ref } from "vue";
import type { CropBoxBounds } from "~/stores/receiptScan";

const scanStore = useReceiptScanStore();

const cropperRef = ref<{
  getCroppedBlob(): Promise<Blob | null>;
  getBounds(): CropBoxBounds | null;
} | null>(null);

const isReady = ref(false);
const errorMessage = ref<string | null>(null);

const emit = defineEmits<{
  (e: "scanned", blob: Blob): void;
}>();

async function onScan() {
  if (!cropperRef.value) return;
  const blob = await cropperRef.value.getCroppedBlob();
  if (!blob) {
    errorMessage.value =
      "Could not produce cropped image. Try a different crop.";
    return;
  }
  const bounds = cropperRef.value.getBounds();
  scanStore.setCropped(
    blob,
    bounds ?? { x: 0, y: 0, width: 0, height: 0, rotate: 0 },
    false
  );
  scanStore.closeModal();
  // Items.vue owns the post-scan UI (preprocess, OCR, notice) from here.
  emit("scanned", blob);
}

function onReady() {
  isReady.value = true;
}
</script>

<template>
  <UModal
    :open="scanStore.isModalOpen"
    :dismissible="false"
    :close="false"
    fullscreen
    :ui="{
      content: 'cropper-modal-content',
      overlay: 'cropper-modal-overlay',
    }"
  >
    <template #content>
      <div class="cropper-screen">
        <AppBar title="Crop receipt" centered>
          <template #leading>
            <span class="topbar-spacer" aria-hidden="true" />
          </template>
          <template #trailing>
            <span class="topbar-spacer" aria-hidden="true" />
          </template>
        </AppBar>

        <main class="cropper-body">
          <p class="cropper-hint">
            For best results, crop to only the check items and subtotal.
          </p>
          <div class="cropper-canvas">
            <!-- No escape hatch: the crop is mandatory. ReceiptCropper mounts
                 immediately so its init/cropperjs import can run; the skeleton
                 overlay hides once the image is loaded and ready. -->
            <div v-if="!isReady" class="cropper-loading">Loading…</div>
            <div class="cropper-stage">
              <ClientOnly>
                <ReceiptCropper
                  ref="cropperRef"
                  :source="scanStore.sourceBlob"
                  @ready="onReady"
                  @change="() => {}"
                />
              </ClientOnly>
            </div>
          </div>
        </main>

        <p v-if="errorMessage" class="cropper-error" role="alert">
          {{ errorMessage }}
        </p>

        <ActionDock>
          <UButton
            class="btn btn-primary btn-block"
            label="Scan"
            :disabled="!isReady"
            @click="onScan"
          />
        </ActionDock>
      </div>
    </template>
  </UModal>
</template>
