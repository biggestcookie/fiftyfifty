<script setup lang="ts">
const DISMISS_KEY = "fiftyfifty.install-banner-dismissed";

const { state: installState, install } = usePwaInstall();
const dismissed = ref(false);
const mounted = ref(false);

onMounted(() => {
  mounted.value = true;
  try {
    dismissed.value = localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    // Storage can be unavailable in private modes; dismissal still applies
    // for this session.
  }
});

const visible = computed(
  () =>
    mounted.value &&
    !dismissed.value &&
    (installState.value === "supported" || installState.value === "partial")
);

function dismiss() {
  dismissed.value = true;
  try {
    localStorage.setItem(DISMISS_KEY, "1");
  } catch {
    // Best effort; the banner stays hidden for this session.
  }
}
</script>

<template>
  <div
    v-if="visible"
    class="install-banner"
    role="region"
    aria-label="Install app"
  >
    <span class="install-icon">
      <UIcon name="i-lucide-download" class="size-5" aria-hidden="true" />
    </span>
    <div class="install-copy">
      <template v-if="installState === 'supported'">
        <div class="install-title">Install FiftyFifty</div>
        <div class="install-sub">Open it like an app, even offline.</div>
      </template>
      <template v-else>
        <div class="install-title">Add FiftyFifty to your Home Screen</div>
        <div class="install-sub">Tap Share, then Add to Home Screen.</div>
      </template>
    </div>
    <button
      v-if="installState === 'supported'"
      type="button"
      class="btn btn-secondary btn-compact"
      @click="install"
    >
      Install
    </button>
    <a
      v-else
      class="btn btn-secondary btn-compact"
      :href="IOS_INSTALL_INSTRUCTIONS_URL"
      target="_blank"
      rel="noopener noreferrer"
    >
      How to add
    </a>
    <button
      type="button"
      class="iconbtn"
      aria-label="Dismiss install banner"
      @click="dismiss"
    >
      <UIcon name="i-lucide-x" class="size-5" aria-hidden="true" />
    </button>
  </div>
</template>
