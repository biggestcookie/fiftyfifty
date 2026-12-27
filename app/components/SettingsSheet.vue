<script setup lang="ts">
const open = defineModel<boolean>({ default: false });

const colorMode = useColorMode();
const { state: installState, install } = usePwaInstall();
const config = useRuntimeConfig();
const toast = useToast();
const { acknowledged: shareConsentAcknowledged, reset: resetShareConsent } =
  useShareConsent();

function onResetShareConsent() {
  resetShareConsent();
  toast.add({ title: "Share confirmation reset" });
}

const version = computed(() => config.public.appVersion);

type AppearanceOption = {
  label: string;
  value: "light" | "dark" | "system";
  icon: string;
  helper: string;
};

const appearanceOptions: AppearanceOption[] = [
  {
    label: "Light",
    value: "light",
    icon: "i-lucide-sun",
    helper: "Always use light appearance",
  },
  {
    label: "Dark",
    value: "dark",
    icon: "i-lucide-moon",
    helper: "Always use dark appearance",
  },
  {
    label: "System",
    value: "system",
    icon: "i-lucide-monitor",
    helper: "Match this device",
  },
];

const preference = computed<AppearanceOption["value"]>(() => {
  const current = colorMode.preference;
  if (current === "light" || current === "dark" || current === "system") {
    return current;
  }
  return "system";
});

function setPreference(value: AppearanceOption["value"]) {
  colorMode.preference = value;
}

async function onInstall() {
  await install();
}
</script>

<template>
  <AppSheet v-model="open" title="Settings">
    <div class="sheet-section-label">Appearance</div>
    <div class="select-list">
      <button
        v-for="option in appearanceOptions"
        :key="option.value"
        type="button"
        class="select-row radio"
        :class="{ selected: preference === option.value }"
        role="radio"
        :aria-checked="preference === option.value"
        @click="setPreference(option.value)"
      >
        <span class="tile tile-muted">
          <UIcon :name="option.icon" class="size-5" aria-hidden="true" />
        </span>
        <span class="select-main">
          <span class="select-title">{{ option.label }}</span>
          <span class="select-sub">{{ option.helper }}</span>
        </span>
        <span class="check-circle" :class="{ on: preference === option.value }">
          <UIcon name="i-lucide-check" class="size-3.5" aria-hidden="true" />
        </span>
      </button>
    </div>

    <template v-if="installState === 'supported' || installState === 'partial'">
      <div class="sheet-section-label">App</div>
      <div class="list">
        <button
          v-if="installState === 'supported'"
          type="button"
          class="row"
          @click="onInstall"
        >
          <span class="tile tile-muted">
            <UIcon name="i-lucide-download" class="size-5" aria-hidden="true" />
          </span>
          <span class="row-main">
            <span class="row-title">Install app</span>
            <span class="row-sub">Open it like an app, even offline.</span>
          </span>
          <span class="row-chev">
            <UIcon
              name="i-lucide-chevron-right"
              class="size-4"
              aria-hidden="true"
            />
          </span>
        </button>
        <a
          v-else
          class="row"
          :href="IOS_INSTALL_INSTRUCTIONS_URL"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span class="tile tile-muted">
            <UIcon name="i-lucide-download" class="size-5" aria-hidden="true" />
          </span>
          <span class="row-main">
            <span class="row-title">How to add to Home Screen</span>
            <span class="row-sub">Open it like an app, even offline.</span>
          </span>
          <span class="row-chev">
            <UIcon
              name="i-lucide-external-link"
              class="size-4"
              aria-hidden="true"
            />
          </span>
        </a>
      </div>
    </template>

    <div class="sheet-section-label">Sharing</div>
    <div class="list">
      <div class="row">
        <span class="tile tile-muted">
          <UIcon
            name="i-lucide-shield-check"
            class="size-5"
            aria-hidden="true"
          />
        </span>
        <span class="row-main">
          <span class="row-title">Reset share confirmation</span>
          <span class="row-sub">Ask again before sharing a link or QR.</span>
        </span>
        <button
          type="button"
          class="btn btn-secondary btn-compact"
          :disabled="!shareConsentAcknowledged"
          @click="onResetShareConsent"
        >
          Reset
        </button>
      </div>
    </div>

    <div class="sheet-section-label">About</div>
    <div class="list">
      <div class="row">
        <span class="tile tile-muted">
          <UIcon name="i-lucide-info" class="size-5" aria-hidden="true" />
        </span>
        <span class="row-main">
          <span class="row-title">Version</span>
          <span class="row-sub">v{{ version }}</span>
        </span>
      </div>
    </div>

    <template #footer>
      <button
        type="button"
        class="btn btn-primary btn-block"
        @click="open = false"
      >
        Done
      </button>
    </template>
  </AppSheet>
</template>
