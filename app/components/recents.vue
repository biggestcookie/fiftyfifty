<script setup lang="ts">
import type { Check } from "~/types/check";
import {
  deleteSharedCheckPreview,
  getAllSharedCheckPreviews,
  type SharedCheckPreview,
} from "~/utils/db";

interface RecentRow {
  key: string;
  kind: "owner" | "shared";
  /** Local check id for owners, share id for linked checks. */
  id: string;
  title: string;
  currencySymbol: string;
  total: number;
  itemLabels: string[];
  createdAt: number;
  expired: boolean;
  activeShare: boolean;
}

const checkStore = useCheckStore();
const { revokeShare } = useCheckShare();
const toast = useToast();

const sharedPreviews = ref<SharedCheckPreview[]>([]);
const sharedLoaded = ref(false);
const actionKey = ref<string | null>(null);
const confirming = ref(false);
const busy = ref(false);

const loading = computed(() => !checkStore.loaded || !sharedLoaded.value);

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

function formatRelative(timestamp: number): string {
  const diff = (timestamp - Date.now()) / 1000;
  const abs = Math.abs(diff);

  const units: { unit: Intl.RelativeTimeFormatUnit; seconds: number }[] = [
    { unit: "year", seconds: 31536000 },
    { unit: "month", seconds: 2629800 },
    { unit: "week", seconds: 604800 },
    { unit: "day", seconds: 86400 },
    { unit: "hour", seconds: 3600 },
    { unit: "minute", seconds: 60 },
    { unit: "second", seconds: 1 },
  ];

  for (const { unit, seconds } of units) {
    if (abs >= seconds || unit === "second") {
      const value = Math.round(diff / seconds);
      return rtf.format(value, unit);
    }
  }

  return rtf.format(Math.round(diff), "second");
}

function ownerItemLabels(check: Check): string[] {
  return check.items
    .map((item) => item.label.trim())
    .filter((label) => label.length > 0);
}

function sharedTitle(preview: SharedCheckPreview): string {
  const name = preview.name?.trim();
  if (name) return name;
  const count = preview.guestCount;
  return `Check with ${count} ${count === 1 ? "person" : "people"}`;
}

const rows = computed<RecentRow[]>(() => {
  const ownerRows: RecentRow[] = checkStore.checks.map((check) => ({
    key: `owner:${check.id}`,
    kind: "owner",
    id: check.id,
    title: checkName(check),
    currencySymbol: check.currencySymbol,
    total: Object.values(check.totals).reduce((sum, value) => sum + value, 0),
    itemLabels: ownerItemLabels(check),
    createdAt: check.createdAt,
    expired: false,
    activeShare: Boolean(check.share && check.share.expiresAt > Date.now()),
  }));

  const sharedRows: RecentRow[] = sharedPreviews.value.map((preview) => ({
    key: `shared:${preview.shareId}`,
    kind: "shared",
    id: preview.shareId,
    title: sharedTitle(preview),
    currencySymbol: preview.currencySymbol,
    total: preview.total,
    itemLabels: preview.itemLabels,
    createdAt: preview.createdAt,
    expired: preview.expiresAt <= Date.now(),
    activeShare: false,
  }));

  return [...ownerRows, ...sharedRows].sort(
    (a, b) => b.createdAt - a.createdAt
  );
});

function rowMeta(row: RecentRow): string {
  const relative = formatRelative(row.createdAt);
  if (row.kind === "shared") {
    return row.expired
      ? `Link expired · ${relative}`
      : `Shared with you · ${relative}`;
  }
  if (row.itemLabels.length === 0) return relative;
  const preview = row.itemLabels.slice(0, 2).join(", ");
  const extra = row.itemLabels.length - 2;
  return extra > 0
    ? `${relative} · ${preview} +${extra} more`
    : `${relative} · ${preview}`;
}

onMounted(async () => {
  try {
    sharedPreviews.value = await getAllSharedCheckPreviews();
  } catch {
    sharedPreviews.value = [];
  } finally {
    sharedLoaded.value = true;
  }
});

const actionRow = computed(
  () => rows.value.find((row) => row.key === actionKey.value) ?? null
);

const sheetOpen = computed<boolean>({
  get: () => actionKey.value !== null,
  set: (value) => {
    if (!value) {
      actionKey.value = null;
      confirming.value = false;
    }
  },
});

const sheetTitle = computed(() => {
  const row = actionRow.value;
  if (!confirming.value) return "Check options";
  return row?.kind === "owner" ? "Delete this check?" : "Remove from recents?";
});

const sheetDescription = computed(() =>
  confirming.value ? undefined : actionRow.value?.title
);

const ownerDeleteCopy = computed(() =>
  actionRow.value?.activeShare
    ? "Deletes this check from this device as well as its temporary upload."
    : "Deletes this check from this device."
);

const actionSub = computed(() =>
  actionRow.value?.kind === "owner"
    ? ownerDeleteCopy.value
    : "Removes the preview from this device only."
);

const confirmCopy = computed(() =>
  actionRow.value?.kind === "owner"
    ? ownerDeleteCopy.value
    : "This removes the preview from this device. The host's check isn't affected."
);

function openRowActions(row: RecentRow) {
  actionKey.value = row.key;
  confirming.value = false;
}

function closeSheet() {
  actionKey.value = null;
  confirming.value = false;
}

async function onConfirmDelete() {
  const row = actionRow.value;
  if (!row || busy.value) return;
  busy.value = true;
  try {
    if (row.kind === "owner") {
      const check = checkStore.checks.find((c) => c.id === row.id);
      // Best effort; the local check is deleted even when offline.
      if (check) await revokeShare(check);
      await checkStore.remove(row.id);
      toast.add({ title: "Check deleted" });
    } else {
      // Removing a linked preview never touches the owner's server copy.
      await deleteSharedCheckPreview(row.id);
      sharedPreviews.value = sharedPreviews.value.filter(
        (preview) => preview.shareId !== row.id
      );
      toast.add({ title: "Removed from recents" });
    }
    closeSheet();
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="section-head">
    <h2 class="section-title">Recent checks</h2>
    <span v-if="!loading" class="section-meta">{{ rows.length }} saved</span>
  </div>

  <div v-if="loading" class="list" aria-hidden="true">
    <div v-for="n in 3" :key="n" class="skeleton-row">
      <div class="row-main">
        <div class="skeleton-box skeleton-line-lg" />
        <div class="skeleton-box skeleton-line-sm" />
      </div>
      <div class="skeleton-box skeleton-amount" />
    </div>
  </div>

  <div v-else-if="rows.length === 0" class="list">
    <EmptyState
      icon="i-lucide-receipt"
      title="No checks yet"
      message="Start a check and it will show up here."
    />
  </div>

  <div v-else class="list recent-list">
    <div v-for="row in rows" :key="row.key" class="recent-item">
      <NuxtLink
        :to="row.kind === 'owner' ? `/checks/${row.id}` : `/s/${row.id}`"
        class="row recent-main"
      >
        <span class="row-main">
          <span class="row-title">{{ row.title }}</span>
          <span
            class="row-sub"
            :class="{
              'error-text': row.kind === 'shared' && row.expired,
            }"
          >
            {{ rowMeta(row) }}
          </span>
        </span>
        <span class="row-side">
          <span class="amount">
            {{ formatCurrency(row.total, row.currencySymbol) }}
          </span>
        </span>
      </NuxtLink>
      <button
        type="button"
        class="iconbtn recent-more"
        :aria-label="`Options for ${row.title}`"
        @click="openRowActions(row)"
      >
        <UIcon name="i-lucide-ellipsis" class="size-5" aria-hidden="true" />
      </button>
    </div>
  </div>

  <AppSheet
    v-model="sheetOpen"
    :title="sheetTitle"
    :description="sheetDescription"
  >
    <template v-if="!confirming">
      <div class="list">
        <button type="button" class="row" @click="confirming = true">
          <span class="tile tile-muted">
            <UIcon name="i-lucide-trash-2" class="size-5" aria-hidden="true" />
          </span>
          <span class="row-main">
            <span class="row-title error-text">
              {{
                actionRow?.kind === "owner"
                  ? "Delete check"
                  : "Remove from recents"
              }}
            </span>
            <span class="row-sub">{{ actionSub }}</span>
          </span>
        </button>
      </div>
    </template>
    <p v-else class="sheet-copy">{{ confirmCopy }}</p>

    <template #footer>
      <template v-if="!confirming">
        <button
          type="button"
          class="btn btn-ghost btn-block"
          @click="closeSheet"
        >
          Cancel
        </button>
      </template>
      <template v-else>
        <UButton
          class="btn btn-danger btn-block"
          :label="actionRow?.kind === 'owner' ? 'Delete check' : 'Remove'"
          :loading="busy"
          :disabled="busy"
          @click="onConfirmDelete"
        />
        <button
          type="button"
          class="btn btn-ghost btn-block"
          :disabled="busy"
          @click="closeSheet"
        >
          Cancel
        </button>
      </template>
    </template>
  </AppSheet>
</template>
