import { Step, type Check } from "~/types/check";

async function waitForPageTransition(): Promise<void> {
  await nextTick();
  const started = Date.now();
  while (
    typeof document !== "undefined" &&
    document.querySelector(".page-leave-active, .page-enter-active") &&
    Date.now() - started < 650
  ) {
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
}

export function useSplitFlow() {
  const draft = useDraftStore();
  const router = useRouter();
  const { syncSharedCheck } = useCheckShare();

  function start(step: Step = Step.Guests) {
    draft.start();
    draft.setStep(step);
  }

  function gotoStep(step: Step) {
    if (!draft.draft) return;
    draft.setStep(step);
  }

  function discard() {
    draft.reset();
  }

  async function edit(check: Check) {
    await draft.startEditing(check);
    await router.push("/split");
  }

  async function finalize() {
    const check = await draft.finalize();
    if (!check) return;

    // Local save is the source of truth; push the projection to the server
    // without blocking navigation.
    if (check.share) void syncSharedCheck(check);

    await router.replace(`/checks/${check.id}`);
    // Keep the outgoing page's data stable while it animates out.
    await waitForPageTransition();
    draft.reset();
  }

  return { start, gotoStep, discard, edit, finalize };
}
