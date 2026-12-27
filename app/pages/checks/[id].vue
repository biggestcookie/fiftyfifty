<script setup lang="ts">
import QRCode from "qrcode-svg";
import type { Check } from "~/types/check";
import { normalizeZelleHandle } from "~/utils/zelle";
import { buildSharedCheckUrl } from "~/utils/share";
import SharePromptSheet from "~/components/check/SharePromptSheet.vue";
import ShareQrSheet from "~/components/check/ShareQrSheet.vue";
import ShareConsentSheet from "~/components/check/ShareConsentSheet.vue";

const route = useRoute();
const router = useRouter();
const checkStore = useCheckStore();
const flow = useSplitFlow();
const { share, isSharing } = useShareCheck();
const {
  isShareExpired,
  needsPaymentPrompt,
  ensureShare,
  retryPendingSync,
  revokeShare,
} = useCheckShare();
const toast = useToast();

const check = ref<Check | null>(null);
const checkViewRef = ref<{
  openPayment: (guestIds?: string[]) => void;
  closeDrawer: () => void;
} | null>(null);

const {
  acknowledged: shareConsentAcknowledged,
  acknowledge: acknowledgeShare,
} = useShareConsent();

const shareConsentOpen = ref(false);
const shareConsentDontAsk = ref(false);
const shareConsentAction = ref<"share" | "qr" | null>(null);
const sharePromptOpen = ref(false);
const sharePromptTarget = ref<"share" | "qr">("share");
const sharePromptVenmo = ref("");
const sharePromptZelle = ref("");
const sharePromptBusy = ref(false);
const sharePromptError = ref<string | null>(null);

const qrOpen = ref(false);
const qrLoading = ref(false);
const qrError = ref<string | null>(null);
const qrSvg = ref("");
const qrUrl = ref("");

const deleteOpen = ref(false);
const deleting = ref(false);
const hasActiveShare = computed(() => {
  const share = check.value?.share;
  return Boolean(share && share.expiresAt > Date.now());
});
const deleteCopy = computed(() =>
  hasActiveShare.value
    ? "Deletes this check from this device as well as its temporary upload."
    : "Deletes this check from this device."
);

const SHARE_ERROR =
  "Couldn't create a share link. Check your connection and try again.";

const shareButtonLabel = computed(() =>
  check.value?.share && isShareExpired(check.value)
    ? "Share link again"
    : "Share link"
);

function closeInlineDrawer() {
  checkViewRef.value?.closeDrawer();
}

function onEdit() {
  if (!check.value) return;
  closeInlineDrawer();
  flow.edit(check.value);
}

function openDeleteSheet() {
  if (!check.value) return;
  closeInlineDrawer();
  deleteOpen.value = true;
}

async function onConfirmDelete() {
  if (!check.value || deleting.value) return;
  deleting.value = true;
  try {
    const target = check.value;
    await revokeShare(target);
    await checkStore.remove(target.id);
    deleteOpen.value = false;
    toast.add({ title: "Check deleted" });
    await router.replace("/");
  } finally {
    deleting.value = false;
  }
}

function requestShareConsent(action: "share" | "qr"): boolean {
  if (shareConsentAcknowledged.value) return true;
  closeInlineDrawer();
  shareConsentAction.value = action;
  shareConsentDontAsk.value = false;
  shareConsentOpen.value = true;
  return false;
}

async function performShare() {
  if (!check.value) return;
  if (needsPaymentPrompt(check.value)) {
    openSharePrompt("share");
    return;
  }
  const updated = await share(check.value);
  if (updated) check.value = updated;
}

async function onShare() {
  if (!check.value) return;
  closeInlineDrawer();
  if (!requestShareConsent("share")) return;
  await performShare();
}

async function onConsentConfirm() {
  if (shareConsentDontAsk.value) acknowledgeShare();
  shareConsentOpen.value = false;
  const action = shareConsentAction.value;
  shareConsentAction.value = null;
  shareConsentDontAsk.value = false;
  if (action === "share") await performShare();
  else if (action === "qr") await performOpenQr();
}

function onConsentCancel() {
  shareConsentOpen.value = false;
  shareConsentAction.value = null;
  shareConsentDontAsk.value = false;
}

async function showQr(target: Check, includePayment: boolean) {
  const updated = await ensureShare(target, { includePayment });
  check.value = updated;
  if (!updated.share) throw new Error("Missing share");

  const url = buildSharedCheckUrl(updated.share.shareId);
  qrSvg.value = new QRCode({ content: url, width: 200, height: 200 }).svg();
  qrUrl.value = url;
}

async function performOpenQr() {
  if (!check.value) return;
  qrError.value = null;
  if (needsPaymentPrompt(check.value)) {
    openSharePrompt("qr");
    return;
  }
  qrOpen.value = true;
  qrLoading.value = true;
  qrSvg.value = "";
  qrUrl.value = "";
  try {
    // QR always encodes the short server link; create one when needed.
    await showQr(check.value, true);
  } catch {
    qrError.value = SHARE_ERROR;
  } finally {
    qrLoading.value = false;
  }
}

async function openQr() {
  if (!check.value) return;
  closeInlineDrawer();
  if (!requestShareConsent("qr")) return;
  await performOpenQr();
}

function onRetryQr() {
  qrOpen.value = false;
  void performOpenQr();
}

function openSharePrompt(target: "share" | "qr") {
  if (!check.value) return;
  closeInlineDrawer();
  sharePromptTarget.value = target;
  sharePromptVenmo.value = check.value.venmoHandle ?? "";
  sharePromptZelle.value = check.value.zelleHandle ?? "";
  sharePromptError.value = null;
  sharePromptOpen.value = true;
}

/** Persist only when the owner chose to include payment details. */
async function persistPromptHandles(current: Check): Promise<Check> {
  const venmo = sharePromptVenmo.value.trim().replace(/^@/, "");
  const zelle = normalizeZelleHandle(sharePromptZelle.value);

  const next: Check = { ...current };
  if (venmo) next.venmoHandle = venmo;
  else delete next.venmoHandle;
  if (zelle) next.zelleHandle = zelle;
  else delete next.zelleHandle;

  await checkStore.add(next);
  return next;
}

async function onConfirmSharePrompt(includePayment: boolean) {
  if (!check.value || sharePromptBusy.value) return;
  sharePromptBusy.value = true;
  sharePromptError.value = null;

  try {
    let target = check.value;
    if (includePayment) {
      target = await persistPromptHandles(target);
      check.value = target;
    }

    if (sharePromptTarget.value === "qr") {
      try {
        await showQr(target, includePayment);
      } catch {
        // Keep the prompt open so the user can retry.
        sharePromptError.value = SHARE_ERROR;
        return;
      }
      sharePromptOpen.value = false;
      qrError.value = null;
      qrOpen.value = true;
      return;
    }

    const updated = await share(target, { includePayment });
    // Keep the prompt open on failure so the user can retry.
    if (!updated) {
      sharePromptError.value = SHARE_ERROR;
      return;
    }
    check.value = updated;
    sharePromptOpen.value = false;
  } finally {
    sharePromptBusy.value = false;
  }
}

onMounted(async () => {
  const { id } = route.params;
  const loaded = await checkStore.loadById(typeof id === "string" ? id : "");
  if (!loaded) {
    await router.replace("/");
    return;
  }
  check.value = loaded;

  if (loaded.share?.pendingSync) {
    const updated = await retryPendingSync(loaded);
    if (updated) check.value = updated;
  }
});

useEventListener(window, "online", async () => {
  if (!check.value?.share?.pendingSync) return;
  const updated = await retryPendingSync(check.value);
  if (updated) check.value = updated;
});
</script>

<template>
  <div class="app-screen">
    <AppBar
      title="Check"
      show-back
      back-icon="i-lucide-house"
      back-aria-label="Back to home"
      @back="router.push('/')"
    >
      <template #trailing>
        <button
          v-if="check"
          type="button"
          class="iconbtn delete-check-btn"
          aria-label="Delete check"
          :disabled="deleting"
          @click="openDeleteSheet"
        >
          <UIcon name="i-lucide-trash-2" class="size-4" aria-hidden="true" />
        </button>
        <span v-else class="topbar-spacer" aria-hidden="true" />
      </template>
    </AppBar>

    <template v-if="!check">
      <main class="app-scroll">
        <div class="skeleton-summary">
          <div class="skeleton-box skeleton-title" />
          <div class="skeleton-box skeleton-meta" />
          <div class="skeleton-box skeleton-total" />
        </div>
        <div class="list check-section">
          <div v-for="n in 3" :key="n" class="skeleton-row">
            <div class="row-main">
              <div class="skeleton-box skeleton-line-lg" />
              <div class="skeleton-box skeleton-line-sm" />
            </div>
            <div class="skeleton-box skeleton-amount" />
          </div>
        </div>
      </main>
    </template>

    <template v-else>
      <CheckView ref="checkViewRef" :check="check" owner />

      <ActionDock>
        <button
          type="button"
          class="dock-icon"
          aria-label="Edit check"
          :disabled="isSharing"
          @click="onEdit"
        >
          <UIcon name="i-lucide-pencil" class="size-5" aria-hidden="true" />
        </button>
        <UButton
          class="btn btn-primary btn-block"
          :label="shareButtonLabel"
          icon="i-lucide-share-2"
          :loading="isSharing"
          :disabled="isSharing"
          @click="onShare"
        />
        <UButton
          class="btn btn-secondary dock-qr-btn"
          icon="i-lucide-qr-code"
          label="QR"
          aria-label="Show QR code"
          :disabled="isSharing"
          @click="openQr"
        />
      </ActionDock>
    </template>

    <SharePromptSheet
      v-model="sharePromptOpen"
      v-model:venmo="sharePromptVenmo"
      v-model:zelle="sharePromptZelle"
      :busy="sharePromptBusy"
      :error="sharePromptError"
      @confirm="onConfirmSharePrompt"
    />

    <ShareQrSheet
      v-model="qrOpen"
      :qr-svg="qrSvg"
      :url="qrUrl"
      :loading="qrLoading"
      :error="qrError"
      @retry="onRetryQr"
    />

    <ShareConsentSheet
      v-model="shareConsentOpen"
      v-model:dont-ask="shareConsentDontAsk"
      @confirm="onConsentConfirm"
      @cancel="onConsentCancel"
    />

    <AppSheet v-model="deleteOpen" title="Delete this check?">
      <p class="sheet-copy">{{ deleteCopy }}</p>
      <template #footer>
        <UButton
          class="btn btn-danger btn-block"
          label="Delete check"
          :loading="deleting"
          :disabled="deleting"
          @click="onConfirmDelete"
        />
        <button
          type="button"
          class="btn btn-ghost btn-block"
          :disabled="deleting"
          @click="deleteOpen = false"
        >
          Cancel
        </button>
      </template>
    </AppSheet>
  </div>
</template>
