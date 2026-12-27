<script setup lang="ts">
import { Step, type Check, type SharedCheck } from "~/types/check";
import { markSharedCheckExpired, putSharedCheckPreview } from "~/utils/db";

interface SharedCheckResponse {
  shareId: string;
  version: number;
  createdAt?: number;
  updatedAt: number;
  expiresAt: number;
  check: SharedCheck;
  totals: Record<string, number>;
}

type LoadState =
  | "loading"
  | "ready"
  | "expired"
  | "revoked"
  | "not_found"
  | "offline";

const route = useRoute();
const router = useRouter();
const state = ref<LoadState>("loading");
const check = ref<Check | null>(null);
const checkViewRef = ref<{
  openPayment: (guestIds?: string[]) => void;
  closeDrawer: () => void;
} | null>(null);

const hasHandles = computed(() =>
  Boolean(check.value?.venmoHandle || check.value?.zelleHandle)
);

async function load() {
  state.value = "loading";
  check.value = null;

  const { id } = route.params;
  if (typeof id !== "string" || id.length === 0) {
    state.value = "not_found";
    return;
  }

  try {
    const response = await fetch(`/api/checks/${id}`);

    if (response.status === 410) {
      const body = (await response.json().catch(() => null)) as {
        error?: { code?: string };
      } | null;
      state.value = body?.error?.code === "revoked" ? "revoked" : "expired";
      try {
        await markSharedCheckExpired(id);
      } catch {
        // Preview storage is best-effort.
      }
      return;
    }

    if (response.status === 404) {
      state.value = "not_found";
      return;
    }

    if (!response.ok) {
      state.value = "offline";
      return;
    }

    const data = (await response.json()) as SharedCheckResponse;
    check.value = {
      ...data.check,
      id: data.shareId,
      createdAt: data.createdAt ?? data.updatedAt,
      updatedAt: data.updatedAt,
      totals: data.totals,
      currentStep: Step.Receipt,
    };
    // Cache only a small, non-PII preview for the recipient's recents list.
    // Save before rendering so navigating away immediately can't drop it.
    try {
      await putSharedCheckPreview({
        shareId: data.shareId,
        createdAt: data.createdAt ?? data.updatedAt,
        expiresAt: data.expiresAt,
        name: data.check.name,
        guestCount: data.check.guests.length,
        currencySymbol: data.check.currencySymbol,
        total: Object.values(data.totals).reduce(
          (sum, value) => sum + value,
          0
        ),
        itemLabels: data.check.items
          .map((item) => item.label.trim())
          .filter((label) => label.length > 0),
      });
    } catch {
      // Preview storage is best-effort; the live view still renders.
    }

    state.value = "ready";
  } catch {
    state.value = "offline";
  }
}

const errorState = computed(() => {
  switch (state.value) {
    case "expired":
      return {
        title: "This shared check expired",
        message: "Ask your host to share it again.",
        icon: "i-lucide-clock",
      };
    case "revoked":
      return {
        title: "This shared link was revoked",
        message: "Ask your host for a new link.",
        icon: "i-lucide-link-2-off",
      };
    case "not_found":
      return {
        title: "Couldn't find this check",
        message: "Ask your host to share it again.",
        icon: "i-lucide-search-x",
      };
    default:
      return {
        title: "Couldn't load this shared check",
        message: "Check your connection and try again.",
        icon: "i-lucide-wifi-off",
      };
  }
});

function onPay() {
  checkViewRef.value?.openPayment();
}

onMounted(load);
</script>

<template>
  <div class="app-screen">
    <AppBar
      title="Shared check"
      show-back
      back-icon="i-lucide-house"
      back-aria-label="Back to home"
      @back="router.push('/')"
    />

    <main v-if="state === 'loading'" class="app-scroll">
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

    <template v-else-if="state === 'ready' && check">
      <CheckView ref="checkViewRef" :check="check" />
      <ActionDock v-if="hasHandles">
        <UButton
          class="btn btn-primary btn-block"
          icon="i-lucide-send"
          label="Pay"
          @click="onPay"
        />
      </ActionDock>
    </template>

    <main v-else class="app-scroll">
      <div class="list check-section">
        <EmptyState
          :icon="errorState.icon"
          :title="errorState.title"
          :message="errorState.message"
        >
          <template #actions>
            <button
              v-if="state === 'offline'"
              type="button"
              class="btn btn-primary btn-compact"
              @click="load"
            >
              <UIcon
                name="i-lucide-refresh-cw"
                class="size-4"
                aria-hidden="true"
              />
              Try again
            </button>
            <NuxtLink class="btn btn-ghost btn-compact" to="/">
              Go to FiftyFifty
            </NuxtLink>
          </template>
        </EmptyState>
      </div>
    </main>
  </div>
</template>
