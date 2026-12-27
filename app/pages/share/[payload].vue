<script setup lang="ts">
import { Step, type Check } from "~/types/check";
import { decodeCheck } from "~/utils/share";
import { computeTotals } from "~~/shared/utils/check-totals";

const route = useRoute();
const router = useRouter();
const checkStore = useCheckStore();

onMounted(async () => {
  try {
    const { payload } = route.params;
    if (typeof payload !== "string") {
      throw new Error("Invalid share link");
    }

    const decoded = await decodeCheck(payload);
    const totals = computeTotals(decoded);

    const check: Check = {
      ...decoded,
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      totals,
      currentStep: Step.Receipt,
    };

    await checkStore.add(check);
    await router.replace(`/checks/${check.id}`);
    // Scrub the long /share/... URL out of the address bar.
    history.replaceState(history.state, "", `/checks/${check.id}`);
  } catch (error) {
    console.warn("Failed to open shared check:", error);
    await router.replace("/");
  }
});
</script>

<template>
  <div class="app-screen">
    <AppBar
      title="Shared check"
      show-back
      back-aria-label="Back to home"
      @back="router.push('/')"
    />
    <main class="app-scroll">
      <div class="loading-line" role="status" aria-live="polite">
        <span class="spinner" aria-hidden="true" />
        <span>Opening shared check…</span>
      </div>
    </main>
  </div>
</template>
