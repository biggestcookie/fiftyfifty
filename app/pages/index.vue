<script setup lang="ts">
import { Step } from "~/types/check";

const router = useRouter();
const draft = useDraftStore();
const startNewRequested = useState<boolean>("split-start-new", () => false);

const settingsOpen = ref(false);
const discardOpen = ref(false);

const stepLabel = computed(() => {
  const step = draft.draft?.currentStep ?? Step.Guests;
  if (step === Step.Items) return { label: "Items", number: 2 };
  if (step === Step.Receipt) return { label: "Assign", number: 3 };
  return { label: "Guests", number: 1 };
});

const draftMeta = computed(() => {
  const guests = draft.guestCount;
  return `Step ${stepLabel.value.number} of 3 · ${guests} ${
    guests === 1 ? "guest" : "guests"
  }`;
});

function continueSplit() {
  router.push("/split");
}

function startClean() {
  startNewRequested.value = true;
  router.push("/split");
}

function onStartNewCheck() {
  if (draft.hasContent) {
    discardOpen.value = true;
    return;
  }
  startClean();
}

function onDiscard() {
  discardOpen.value = false;
  startNewRequested.value = true;
  router.push("/split");
}
</script>

<template>
  <div class="app-screen">
    <AppBar wordmark>
      <template #trailing>
        <button
          type="button"
          class="iconbtn"
          aria-label="Settings"
          @click="settingsOpen = true"
        >
          <UIcon name="i-lucide-settings" class="size-5" aria-hidden="true" />
        </button>
      </template>
    </AppBar>

    <main class="app-scroll">
      <div class="home-intro">
        <h1 class="home-title">Just here to split the check.</h1>
        <p class="home-sub">No signups, no tracking. Just who owes what.</p>
      </div>

      <div class="home-cta">
        <template v-if="draft.isActive">
          <UButton
            class="btn btn-primary btn-block"
            icon="i-lucide-arrow-right"
            label="Continue split"
            @click="continueSplit"
          />
          <p class="home-draft-meta">{{ draftMeta }}</p>
          <UButton
            class="btn btn-secondary btn-block home-start-new"
            label="Start new check"
            @click="onStartNewCheck"
          />
        </template>
        <UButton
          v-else
          class="btn btn-primary btn-block"
          icon="i-lucide-plus"
          label="New check"
          @click="startClean"
        />
      </div>

      <InstallBanner />

      <Recents />

      <div class="home-footer">
        <NuxtLink to="/privacy" class="home-privacy-link">
          Privacy policy
        </NuxtLink>
      </div>
    </main>

    <SettingsSheet v-model="settingsOpen" />

    <AppSheet v-model="discardOpen" title="Discard this check?">
      <p class="sheet-copy">Your guests, items, and fees will be removed.</p>
      <template #footer>
        <button
          type="button"
          class="btn btn-danger btn-block"
          @click="onDiscard"
        >
          Discard
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-block"
          @click="discardOpen = false"
        >
          Cancel
        </button>
      </template>
    </AppSheet>
  </div>
</template>
