<script setup lang="ts">
import { Step } from "~/types/check";
import type { SourceOrigin } from "~/stores/receiptScan";
import type { Item } from "~/types/check";
import CheckDetailsDrawer from "./check-details-drawer.vue";
import FeesDrawer from "./fees-drawer.vue";
import ItemEditorDrawer from "./item-editor-drawer.vue";
import ScanOptionsSheet from "./scan-options-sheet.vue";

const props = defineProps<{
  detailsOpen: boolean;
}>();

const emit = defineEmits<{
  closeDetails: [];
}>();

const draft = useDraftStore();
const flow = useSplitFlow();
const scanStore = useReceiptScanStore();
const toast = useToast();

type ActiveDrawer =
  | { type: "fees" }
  | { type: "item-editor"; itemId: string | null };

const activeDrawer = ref<ActiveDrawer | null>(null);
const scanSheetOpen = ref(false);

const items = computed(() => draft.draft?.items ?? []);
const itemCount = computed(() => draft.itemCount);
const currencySymbol = computed(() => draft.draft?.currencySymbol ?? "$");

const feesOpen = computed(() => activeDrawer.value?.type === "fees");

function isEditingItem(id: string): boolean {
  return (
    activeDrawer.value?.type === "item-editor" &&
    activeDrawer.value.itemId === id
  );
}

const newItemOpen = computed(
  () =>
    activeDrawer.value?.type === "item-editor" &&
    activeDrawer.value.itemId === null
);

const canContinue = computed(() => {
  if (itemCount.value === 0) return false;
  return items.value.every(
    (item) => item.label.trim().length > 0 && item.amount > 0
  );
});

const runningTotal = computed(
  () =>
    items.value.reduce((sum, item) => sum + item.amount, 0) + draft.feesTotal
);

watch(
  () => props.detailsOpen,
  (open) => {
    if (open) activeDrawer.value = null;
  }
);

function closeDrawer() {
  activeDrawer.value = null;
}

function toggleFees() {
  if (feesOpen.value) {
    activeDrawer.value = null;
    return;
  }
  if (props.detailsOpen) emit("closeDetails");
  activeDrawer.value = { type: "fees" };
}

function toggleItemEditor(id: string) {
  if (isEditingItem(id)) {
    activeDrawer.value = null;
    return;
  }
  if (props.detailsOpen) emit("closeDetails");
  activeDrawer.value = { type: "item-editor", itemId: id };
}

function toggleNewItem() {
  if (newItemOpen.value) {
    activeDrawer.value = null;
    return;
  }
  if (props.detailsOpen) emit("closeDetails");
  activeDrawer.value = { type: "item-editor", itemId: null };
}

function onItemDeleted(item: Item) {
  draft.removeItem(item.id);
  if (isEditingItem(item.id)) activeDrawer.value = null;
  toast.add({ title: "Item deleted" });
}

function onContinue() {
  flow.gotoStep(Step.Receipt);
}

const photoInput = ref<HTMLInputElement | null>(null);
const libraryInput = ref<HTMLInputElement | null>(null);
const scanPreviewUrl = ref<string | null>(null);
/** When true, skip the server and scan without uploading. */
const onDeviceOnly = ref(false);

/**
 * One-time server-scan disclosure. `privacyAck` is loaded from localStorage on
 * mount; the cropped blob waits in `pendingScanBlob` until the user chooses
 * server, device, or cancel.
 */
const PRIVACY_ACK_KEY = "fiftyfifty.ocr-server-notice";
const privacyAck = ref(false);
const privacyNoticeOpen = ref(false);
const pendingScanBlob = ref<Blob | null>(null);
/**
 * True when the camera permission is denied at the OS level. Triggers the
 * "Camera access blocked" banner so the user knows why the camera path is
 * silent and can fall back to library. Re-checked on each "Take photo"
 * tap so a user who unblocks the permission (in browser settings) sees
 * the banner clear without reloading the page.
 */
const cameraBlocked = ref(false);
const cameraAvailable = ref(true);

async function refreshCameraPermission() {
  try {
    // Permissions API isn't supported in all browsers; if absent we just
    // stay silent and rely on the file input to surface any real block.
    const status = await navigator.permissions?.query({
      name: "camera" as PermissionName,
    });
    if (status) {
      cameraBlocked.value = status.state === "denied";
      status.addEventListener("change", () => {
        cameraBlocked.value = status.state === "denied";
      });
    }
  } catch {
    // Some browsers throw on `name: 'camera'`; treat as unknown, don't
    // surface the banner.
  }
}

async function refreshCameraCapability() {
  if (typeof navigator === "undefined") return;
  const media = navigator.mediaDevices;
  if (!media || typeof media.getUserMedia !== "function") {
    cameraAvailable.value = false;
    return;
  }
  if (typeof media.enumerateDevices !== "function") return;
  try {
    const devices = await media.enumerateDevices();
    // Some browsers return an empty list before camera permission is
    // granted; treat that as unknown rather than hiding the option.
    if (devices.length === 0) return;
    cameraAvailable.value = devices.some(
      (device) => device.kind === "videoinput"
    );
  } catch {
    // Leave the option available when probing fails.
  }
}

onMounted(() => {
  // Probe camera permission so the "Camera access blocked" banner can
  // surface immediately on mount if the user previously denied it.
  void refreshCameraPermission();
  void refreshCameraCapability();
  try {
    privacyAck.value = localStorage.getItem(PRIVACY_ACK_KEY) === "1";
  } catch {
    // Storage can be unavailable in private modes; prompt again.
  }
});

/**
 * Single source of truth for the post-scan notice. Only one notice is ever
 * rendered; the UX rules in `.plans/receipt-ocr/ux.md` say "low-confidence
 * always wins" (it's a strict superset of the standard success notice) and
 * "errors are mutually exclusive — only the most recent error is shown".
 * A discriminated union enforces both rules at the type level.
 */
type ScanNotice =
  | { kind: "success"; confidence: "high" }
  | { kind: "low-confidence"; confidence: "low" }
  | { kind: "error"; message: string };
const scanNotice = ref<ScanNotice | null>(null);

const scanner = useReceiptScan();

const {
  status: scanStatus,
  source: scanSource,
  fellBack: scanFellBack,
  deviceSupported,
} = scanner;

const isScanning = computed(() =>
  ["preparing", "uploading", "downloading", "reading"].includes(
    scanStatus.value
  )
);

const scanStatusLabel = computed(() => {
  if (scanStatus.value === "preparing") return "Preparing scanner…";
  if (scanStatus.value === "uploading")
    return "Scanning receipt on our server…";
  if (scanStatus.value === "downloading") return "Downloading scanner…";
  if (scanStatus.value === "reading") return "Reading receipt…";
  if (scanStatus.value === "done")
    return scanSource.value === "device"
      ? "Receipt scanned on this device"
      : "Receipt scanned";
  if (scanStatus.value === "error")
    return "Scan failed — items below unchanged";
  return "";
});

function openScanSheet() {
  activeDrawer.value = null;
  if (props.detailsOpen) emit("closeDetails");
  scanSheetOpen.value = true;
}

function openPhotoPicker() {
  // Re-check permission so the banner updates if the user unblocked since
  // last visit. The click itself proceeds either way — the OS will surface
  // a prompt or silently no-op depending on browser state.
  void refreshCameraPermission();
  photoInput.value?.click();
}

function openLibraryPicker() {
  libraryInput.value?.click();
}

function onTakePhoto() {
  // Close the sheet and trigger the picker synchronously in the original
  // click gesture so iOS/Android open the OS picker reliably.
  scanSheetOpen.value = false;
  openPhotoPicker();
}

function onChooseLibrary() {
  scanSheetOpen.value = false;
  openLibraryPicker();
}

function dismissCameraBanner() {
  cameraBlocked.value = false;
}

function dismissNotice() {
  scanNotice.value = null;
}

/**
 * Focus the first incomplete item so the user can keep typing without
 * hunting. Used by the "Enter manually" affordance on error notices.
 */
async function focusFirstEmptyItem() {
  const target = items.value.find(
    (item) => item.label.trim() === "" || item.amount <= 0
  );
  if (props.detailsOpen) emit("closeDetails");
  activeDrawer.value = {
    type: "item-editor",
    itemId: target ? target.id : null,
  };
  await nextTick();
  const input = document.querySelector<HTMLInputElement>(
    "[data-item-editor] input"
  );
  input?.focus();
  input?.scrollIntoView({ behavior: "smooth", block: "center" });
}

async function onFileSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  // The two file inputs are wired identically; which one fired tells us the
  // source, which the store uses later to decide Retake visibility.
  const origin: SourceOrigin =
    input === photoInput.value ? "camera" : "library";

  const items = draft.draft?.items ?? [];
  const fees = draft.draft?.fees ?? [];
  // "User content" = a non-zero amount the user has actually entered. The
  // default draft ships with two zero-amount fee rows (Tax, Tip) so the
  // labels alone are not a reliable signal — a non-zero amount is what
  // means the user committed to something we'd be discarding on rescan.
  const hasUserContent =
    items.some((i) => i.amount > 0) || fees.some((f) => f.amount > 0);
  if (hasUserContent) {
    const ok = window.confirm(
      "Scanning will replace your current items and fees. Continue?"
    );
    if (!ok) {
      // Reset the input so re-selecting the same file fires change again.
      input.value = "";
      return;
    }
  }

  // Open the crop modal instead of scanning directly; the cropped blob comes
  // back through onCroppedForScan once the user confirms.
  scanNotice.value = null;
  scanner.reset();
  scanStore.openModal(file, origin);
  // Reset the input so re-selecting the same file fires change again.
  input.value = "";
}

/**
 * Runs the scan pipeline with the cropped blob from the crop modal.
 * `mode` is chosen by the one-time privacy notice or the on-device toggle.
 */
async function runCroppedScan(blob: Blob, mode: "auto" | "device") {
  try {
    // Server-first unless the user explicitly chose on-device scanning. The
    // cropper has already produced the final crop; only the upload copy is
    // resized/re-encoded inside useReceiptScan.
    const parsed = await scanner.scan(blob, { mode });
    draft.replaceFromScan({
      items: parsed.items,
      fees: parsed.fees,
    });
    scanNotice.value =
      parsed.confidence === "low"
        ? { kind: "low-confidence", confidence: "low" }
        : { kind: "success", confidence: "high" };
  } catch (e) {
    console.error(
      "receipt scan failed:",
      e instanceof Error ? e.message : "unknown error"
    );
    // Every recoverable error offers "try again" + "enter manually". The
    // composable supplies specific copy for 4xx/unsupported failures.
    scanNotice.value = {
      kind: "error",
      message:
        scanner.error.value ??
        "Couldn't read that receipt — hold it flat and try again, or enter items manually.",
    };
  }
}

function acknowledgePrivacyNotice() {
  privacyAck.value = true;
  try {
    localStorage.setItem(PRIVACY_ACK_KEY, "1");
  } catch {
    // Best effort; the notice reappears next visit.
  }
}

async function onCroppedForScan(blob: Blob) {
  if (scanPreviewUrl.value) URL.revokeObjectURL(scanPreviewUrl.value);
  scanPreviewUrl.value = URL.createObjectURL(blob);
  scanNotice.value = null;

  const willUseServer =
    !onDeviceOnly.value &&
    (typeof navigator === "undefined" || navigator.onLine !== false);

  if (willUseServer && !privacyAck.value) {
    pendingScanBlob.value = blob;
    privacyNoticeOpen.value = true;
    return;
  }

  await runCroppedScan(blob, onDeviceOnly.value ? "device" : "auto");
}

function continueWithServer() {
  acknowledgePrivacyNotice();
  privacyNoticeOpen.value = false;
  const blob = pendingScanBlob.value;
  pendingScanBlob.value = null;
  if (blob) void runCroppedScan(blob, "auto");
}

function scanPendingOnDevice() {
  // Choosing either path means the user has seen and acted on the notice, so
  // it never comes back.
  acknowledgePrivacyNotice();
  privacyNoticeOpen.value = false;
  const blob = pendingScanBlob.value;
  pendingScanBlob.value = null;
  if (blob) void runCroppedScan(blob, "device");
}

function cancelPendingScan() {
  privacyNoticeOpen.value = false;
  pendingScanBlob.value = null;
  if (scanPreviewUrl.value) {
    URL.revokeObjectURL(scanPreviewUrl.value);
    scanPreviewUrl.value = null;
  }
  scanner.reset();
  scanNotice.value = null;
}

function undoScan() {
  draft.undoScan();
  if (scanPreviewUrl.value) {
    URL.revokeObjectURL(scanPreviewUrl.value);
    scanPreviewUrl.value = null;
  }
  pendingScanBlob.value = null;
  privacyNoticeOpen.value = false;
  scanner.reset();
  scanNotice.value = null;
}

onBeforeUnmount(() => {
  if (scanPreviewUrl.value) URL.revokeObjectURL(scanPreviewUrl.value);
  pendingScanBlob.value = null;
});
</script>

<template>
  <div class="step-screen">
    <main class="app-scroll">
      <AppDrawer
        v-if="props.detailsOpen"
        standalone
        label="Check details"
        @close="emit('closeDetails')"
      >
        <CheckDetailsDrawer @done="emit('closeDetails')" />
      </AppDrawer>

      <div
        v-if="cameraBlocked"
        class="scan-panel warning"
        role="alert"
        aria-live="assertive"
      >
        <span class="scan-panel-icon">
          <UIcon
            name="i-lucide-shield-alert"
            class="size-5"
            aria-hidden="true"
          />
        </span>
        <div class="scan-panel-body">
          <div class="scan-panel-title">Camera access blocked</div>
          <div class="scan-panel-sub">
            You can still pick a photo from your library.
          </div>
        </div>
        <button
          type="button"
          class="panel-close"
          aria-label="Dismiss camera warning"
          @click="dismissCameraBanner"
        >
          <UIcon name="i-lucide-x" class="size-5" aria-hidden="true" />
        </button>
      </div>

      <div
        v-if="isScanning"
        class="scan-panel"
        role="status"
        aria-live="polite"
      >
        <span class="scan-panel-icon">
          <span class="spinner" aria-hidden="true" />
        </span>
        <div class="scan-panel-body">
          <div class="scan-panel-title">{{ scanStatusLabel }}</div>
        </div>
      </div>

      <div
        v-else-if="scanNotice?.kind === 'success'"
        class="scan-panel"
        role="status"
        aria-live="polite"
      >
        <span class="scan-panel-icon">
          <img
            v-if="scanPreviewUrl"
            :src="scanPreviewUrl"
            alt="Scanned receipt"
            class="scan-thumb"
          />
          <UIcon
            v-else
            name="i-lucide-check"
            class="size-5"
            aria-hidden="true"
          />
        </span>
        <div class="scan-panel-body">
          <div class="scan-panel-title">Items added from your receipt</div>
          <div class="scan-panel-sub">
            {{
              scanFellBack
                ? "Couldn't reach the server — scanned on this device. Double-check the entries."
                : "Double-check the entries — Scanning isn't perfect."
            }}
          </div>
          <div v-if="draft.canUndoScan" class="scan-panel-actions">
            <button type="button" class="panel-action" @click="undoScan">
              Undo scan
            </button>
          </div>
        </div>
        <button
          type="button"
          class="panel-close"
          aria-label="Dismiss scan result"
          @click="dismissNotice"
        >
          <UIcon name="i-lucide-x" class="size-5" aria-hidden="true" />
        </button>
      </div>

      <div
        v-else-if="scanNotice?.kind === 'low-confidence'"
        class="scan-panel warning"
        role="alert"
        aria-live="assertive"
      >
        <span class="scan-panel-icon">
          <UIcon
            name="i-lucide-triangle-alert"
            class="size-5"
            aria-hidden="true"
          />
        </span>
        <div class="scan-panel-body">
          <div class="scan-panel-title">
            Some values may be off — edit if needed
          </div>
          <div class="scan-panel-copy">
            <p v-if="scanFellBack">
              Couldn't reach the server — scanned on this device.
            </p>
            <p>Scanning isn't perfect. For a better result next time:</p>
            <ul>
              <li>Use good, even lighting — avoid shadows on the receipt.</li>
              <li>
                Hold the receipt upright and flat so the text isn't skewed.
              </li>
              <li>
                Or
                <button
                  type="button"
                  class="inline-link"
                  @click="focusFirstEmptyItem"
                >
                  enter items manually
                </button>
                below.
              </li>
            </ul>
          </div>
          <div v-if="draft.canUndoScan" class="scan-panel-actions">
            <button type="button" class="panel-action" @click="undoScan">
              Undo scan
            </button>
          </div>
        </div>
        <button
          type="button"
          class="panel-close"
          aria-label="Dismiss scan warning"
          @click="dismissNotice"
        >
          <UIcon name="i-lucide-x" class="size-5" aria-hidden="true" />
        </button>
      </div>

      <div
        v-else-if="scanNotice?.kind === 'error'"
        class="scan-panel error"
        role="alert"
        aria-live="assertive"
      >
        <span class="scan-panel-icon">
          <UIcon
            name="i-lucide-circle-alert"
            class="size-5"
            aria-hidden="true"
          />
        </span>
        <div class="scan-panel-body">
          <div class="scan-panel-title">{{ scanNotice.message }}</div>
          <div class="scan-panel-actions">
            <button
              type="button"
              class="btn btn-secondary btn-compact"
              @click="openLibraryPicker"
            >
              Try again
            </button>
            <button
              type="button"
              class="panel-action"
              @click="focusFirstEmptyItem"
            >
              Enter manually
            </button>
            <button
              v-if="draft.canUndoScan"
              type="button"
              class="panel-action"
              @click="undoScan"
            >
              Undo scan
            </button>
          </div>
        </div>
        <button
          type="button"
          class="panel-close"
          aria-label="Dismiss scan error"
          @click="dismissNotice"
        >
          <UIcon name="i-lucide-x" class="size-5" aria-hidden="true" />
        </button>
      </div>

      <input
        ref="photoInput"
        type="file"
        accept="image/*"
        capture="environment"
        class="hidden"
        @change="onFileSelected"
      />
      <input
        ref="libraryInput"
        type="file"
        accept="image/*"
        class="hidden"
        @change="onFileSelected"
      />

      <div class="items-toolbar">
        <button
          type="button"
          class="btn btn-soft btn-block"
          @click="openScanSheet"
        >
          <UIcon name="i-lucide-scan" class="size-4" aria-hidden="true" />
          Scan receipt
        </button>
      </div>

      <TransitionGroup name="item-list" tag="div" class="list">
        <EmptyState
          v-if="itemCount === 0"
          key="empty"
          icon="i-lucide-receipt"
          title="No items yet"
          message="Scan a receipt or add the first item."
        />
        <div v-for="item in items" :key="item.id" class="item-group">
          <div class="item-row">
            <button
              type="button"
              class="row item-main"
              data-drawer-trigger
              :class="{ 'drawer-open': isEditingItem(item.id) }"
              :aria-expanded="isEditingItem(item.id)"
              @click="toggleItemEditor(item.id)"
            >
              <span class="row-main">
                <span class="row-title">{{
                  item.label || "Unnamed item"
                }}</span>
              </span>
              <span class="amount">
                {{ formatCurrency(item.amount, currencySymbol) }}
              </span>
              <span class="row-chev">
                <UIcon
                  :name="
                    isEditingItem(item.id)
                      ? 'i-lucide-chevron-down'
                      : 'i-lucide-chevron-right'
                  "
                  class="size-5"
                  aria-hidden="true"
                />
              </span>
            </button>
            <button
              type="button"
              class="iconbtn item-delete"
              :aria-label="`Delete ${item.label || 'item'}`"
              @click="onItemDeleted(item)"
            >
              <UIcon
                name="i-lucide-trash-2"
                class="size-4"
                aria-hidden="true"
              />
            </button>
          </div>
          <AppDrawer
            v-if="isEditingItem(item.id)"
            :key="`drawer-${item.id}`"
            label="Edit item"
            @close="closeDrawer"
          >
            <ItemEditorDrawer :item-id="item.id" @close="closeDrawer" />
          </AppDrawer>
        </div>
      </TransitionGroup>

      <UButton
        v-if="!newItemOpen"
        class="btn btn-secondary btn-block add-item-btn"
        icon="i-lucide-plus"
        label="Add item"
        @click="toggleNewItem"
      />

      <AppDrawer
        v-if="newItemOpen"
        standalone
        label="Add item"
        @close="closeDrawer"
      >
        <ItemEditorDrawer :item-id="null" @close="closeDrawer" />
      </AppDrawer>

      <div class="list">
        <button
          type="button"
          class="row"
          data-drawer-trigger
          :class="{ 'drawer-open': feesOpen }"
          :aria-expanded="feesOpen"
          @click="toggleFees"
        >
          <span class="tile">
            <UIcon name="i-lucide-receipt" class="size-5" aria-hidden="true" />
          </span>
          <span class="row-main">
            <span class="row-title">Tax, tip &amp; currency</span>
            <span class="row-sub">
              {{ formatCurrency(draft.feesTotal, currencySymbol) }} in fees ·
              Currency {{ currencySymbol }}
            </span>
          </span>
          <span class="row-chev">
            <UIcon
              :name="
                feesOpen ? 'i-lucide-chevron-down' : 'i-lucide-chevron-right'
              "
              class="size-5"
              aria-hidden="true"
            />
          </span>
        </button>
        <AppDrawer v-if="feesOpen" label="Fees & currency" @close="closeDrawer">
          <FeesDrawer @done="closeDrawer" />
        </AppDrawer>
      </div>
    </main>

    <ActionDock
      :help="
        itemCount > 0 && !canContinue
          ? `Finish each item's name and price to continue.`
          : undefined
      "
      summary-label="Total"
      :summary-value="formatCurrency(runningTotal, currencySymbol)"
    >
      <UButton
        class="btn btn-primary btn-block"
        label="Continue"
        :disabled="!canContinue"
        @click="onContinue"
      />
    </ActionDock>

    <ReceiptCropperModal @scanned="onCroppedForScan" />

    <ScanOptionsSheet
      v-model="scanSheetOpen"
      v-model:on-device-only="onDeviceOnly"
      :device-supported="deviceSupported"
      :camera-blocked="cameraBlocked"
      :camera-available="cameraAvailable"
      @take-photo="onTakePhoto"
      @choose-library="onChooseLibrary"
    />

    <AppSheet
      v-model="privacyNoticeOpen"
      title="Scan this receipt on our server?"
      :dismissible="false"
      :close="false"
    >
      <p class="sheet-copy">
        Receipt photos are sent to our server and Google Gemini for scanning.
        Images are not retained.
      </p>
      <p class="sheet-copy">
        You can scan offline instead — the photo never leaves your phone.
      </p>
      <template #footer>
        <UButton
          class="btn btn-primary btn-block"
          label="Continue with server"
          @click="continueWithServer"
        />
        <button
          type="button"
          class="btn btn-soft btn-block"
          @click="scanPendingOnDevice"
        >
          Scan offline
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-block"
          @click="cancelPendingScan"
        >
          Cancel
        </button>
      </template>
    </AppSheet>
  </div>
</template>
