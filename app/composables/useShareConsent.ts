const SHARE_CONSENT_KEY = "fiftyfifty.share-consent";

export function useShareConsent() {
  const acknowledged = useState<boolean>("share-consent-ack", () => false);
  const loaded = useState<boolean>("share-consent-loaded", () => false);

  if (import.meta.client && !loaded.value) {
    loaded.value = true;
    try {
      acknowledged.value = localStorage.getItem(SHARE_CONSENT_KEY) === "1";
    } catch {
      acknowledged.value = false;
    }
  }

  function acknowledge() {
    acknowledged.value = true;
    try {
      localStorage.setItem(SHARE_CONSENT_KEY, "1");
    } catch {
      // Best effort; the prompt may return next visit.
    }
  }

  function reset() {
    acknowledged.value = false;
    try {
      localStorage.removeItem(SHARE_CONSENT_KEY);
    } catch {
      // Best effort; the prompt still reappears for this session.
    }
  }

  return { acknowledged, acknowledge, reset };
}
