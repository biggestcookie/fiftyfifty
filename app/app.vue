<script setup lang="ts">
useHead({
  meta: [
    {
      name: "viewport",
      content: "width=device-width, initial-scale=1, viewport-fit=cover",
    },
  ],
  link: [
    { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
    { rel: "apple-touch-icon", href: "/icons/icon-192.png" },
    {
      rel: "preload",
      href: "/fonts/geist/geist-latin-variable.woff2",
      as: "font",
      type: "font/woff2",
      crossorigin: "",
    },
  ],
  htmlAttrs: {
    lang: "en",
  },
});

const title = "FiftyFifty";
const description =
  "Quickly split bills with friends. No accounts, no tracking, and shared links expire.";

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  twitterCard: "summary",
});

const checkStore = useCheckStore();
const { flushPendingRevocations } = useCheckShare();

onMounted(async () => {
  await checkStore.loadAll();
  void flushPendingRevocations();
});

useEventListener(window, "online", () => {
  void flushPendingRevocations();
});
</script>

<template>
  <UApp>
    <VitePwaManifest />

    <div class="app-stage">
      <div class="app-frame">
        <NuxtPage />
      </div>
    </div>
  </UApp>
</template>
