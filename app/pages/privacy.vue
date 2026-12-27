<script setup lang="ts">
const router = useRouter();
const version = useRuntimeConfig().public.appVersion;
</script>

<template>
  <div class="app-screen">
    <AppBar
      title="Privacy"
      show-back
      back-icon="i-lucide-house"
      back-aria-label="Back to home"
      @back="router.push('/')"
    />

    <main class="app-scroll">
      <article class="policy">
        <h1 class="policy-title">Privacy policy</h1>
        <p class="policy-meta">
          Last updated December 27, 2026 · Applies to FiftyFifty v{{ version }}
        </p>

        <p class="policy-summary">
          FiftyFifty splits a check without accounts, signups, analytics, or
          tracking. Your checks stay on your device unless you choose to share
          one. Receipt photos are only processed after you choose a scan option:
          either transiently by our server and Gemini, or entirely on your
          device.
        </p>

        <section class="policy-section">
          <h2>What stays on your device</h2>
          <ul>
            <li>
              <strong>Local checks</strong> are stored in your browser’s
              IndexedDB: the check name, guest names, item names and prices,
              fees, fee-split setting, currency, any Venmo or Zelle handle you
              enter, totals, timestamps, and share metadata (share ID, expiry,
              version, and the edit token that proves ownership). This lets the
              app work offline and keep your check private until you share it.
              Shared-link previews are also stored locally for Recent checks:
              only the share ID, check name, total, item names, guest count,
              currency symbol, and created/expiry timestamps—never guest names
              or IDs, payment handles, assignments, or the full check. Opening a
              shared link always fetches the live copy; no shared check content
              is cached for offline use.
            </li>
            <li>
              <strong>Pending deletions</strong> are stored in IndexedDB if you
              delete a check while offline or the server cannot be reached. The
              share ID and edit token wait there so the server copy can be
              deleted when you reconnect, then are removed after the server
              confirms.
            </li>
            <li>
              <strong>Small browser flags</strong> live in localStorage: your
              appearance choice (Light, Dark, or System), whether you dismissed
              the install banner, whether you acknowledged the first server-scan
              notice, and whether you chose “Yes, don’t ask me again” for the
              share prompt. These are used only for app behaviour.
            </li>
            <li>
              <strong>PWA caches</strong> hold the app shell, fonts, icons, and
              on-device OCR model files so the app can work offline. API
              requests are never cached, and shared checks are not stored in the
              service-worker cache.
            </li>
          </ul>
          <p>
            There are no accounts, profiles, advertising identifiers, analytics
            scripts, or cross-site trackers. Unshared checks are never uploaded
            anywhere.
          </p>
        </section>

        <section class="policy-section">
          <h2>Receipt scanning</h2>
          <p>
            Before scanning, you crop the receipt inside the app. Only that
            cropped image is processed. The cropped image and the OCR result are
            transient and are never written to Netlify Blobs, logs, telemetry,
            or IndexedDB. Your original photo remains in your camera or photo
            library until you delete it there.
          </p>
          <ul>
            <li>
              <strong>Scan receipt with AI (on by default):</strong> the cropped
              image is sent over HTTPS to our Netlify Function, forwarded
              through Netlify AI Gateway, and sent to Google Gemini for text
              extraction. The extracted items, fees, and confidence are returned
              to your device. Our request asks Gemini not to store the
              request/response (<code>store: false</code>), and Netlify states
              that its AI Gateway does not store prompts or model outputs. We do
              not use Gemini’s Interactions API, Grounding, file stores, or
              agent tools.
            </li>
            <li>
              <strong>Provider-side retention:</strong> Google’s Gemini platform
              may still retain limited data independently for abuse-monitoring
              logging and implicit/durable caching (up to 24 hours). Durable
              caching can be disabled only at the Google Cloud project level.
              See
              <a
                class="policy-link"
                href="https://docs.cloud.google.com/gemini/platform/resources/zero-data-retention"
                target="_blank"
                rel="noopener noreferrer"
              >
                Google’s zero-data-retention documentation
              </a>
              for details.
            </li>
            <li>
              <strong>Scan offline (switch off):</strong> PaddleOCR runs in a
              local Web Worker on your device. The photo never leaves your
              device. The OCR model files are downloaded from this site and
              cached for offline use. Some browsers do not support this local
              path; the app disables the option when support is unavailable.
            </li>
          </ul>
          <p>
            The first server scan shows a one-time notice with the choice to
            continue with the server, scan offline instead, or cancel. If the
            server is unreachable or returns a server error, the app may fall
            back to on-device scanning; it does not silently fall back after a
            client-side rejection. OCR text is only sent back to your device and
            is not stored by us.
          </p>
        </section>

        <section class="policy-section">
          <h2>When you share a check</h2>
          <p>
            Sharing is optional and starts only after you choose Share link or
            QR and confirm the first-time notice. We upload a temporary copy of
            the check to Netlify Blobs. The shared copy contains the check name,
            guest names and random guest/item identifiers, item names and
            amounts, fees, the fee-split setting, currency symbol, computed
            totals, and payment handles. Payment handles you have added are
            included by default; when replacing an expired link you can choose
            to share without payment details. Receipt images are never part of a
            shared check and are never uploaded with it.
          </p>
          <ul>
            <li>
              <strong>Anyone with the link can view it</strong> until it expires
              or is revoked. The share ID in the link acts as a read
              capability—treat the link like a secret.
            </li>
            <li>
              <strong>The edit token stays on your device.</strong> It is
              returned only once when the link is created, never appears in a
              URL or log, and the server stores only its SHA-256 hash. It
              authorizes updates and deletion of the shared copy.
            </li>
            <li>
              <strong>Expiry:</strong> an active shared copy expires 7 days
              after it is created or 7 days after the last successful edit from
              the owner’s device. After that the link stops working, and the
              shared copy is replaced by a tombstone containing only the share
              ID, status, timestamp, and version—no check content, guest names,
              payment handles, or edit-token hash.
            </li>
            <li>
              <strong>Deletion and revocation:</strong> deleting a check from
              the check page or Recent checks deletes it locally and revokes its
              shared link on the server. If you are offline, the deletion is
              queued and retried later. Revoked and expired tombstones are
              deleted by a daily cleanup job once the tombstone is 30 days old.
            </li>
            <li>
              <strong>Recipients</strong> keep only the non-PII preview
              described above in Recent checks. A recipient can remove that
              preview from their device; it does not affect the host’s check.
            </li>
          </ul>
          <p>
            Payments are handled by Venmo, Zelle, or your bank’s app. FiftyFifty
            does not process payments or receive payment confirmation. Content
            that someone screenshots or saves outside the app cannot be revoked
            by us.
          </p>
        </section>

        <section class="policy-section">
          <h2>Service providers and technical data</h2>
          <ul>
            <li>
              <strong>Netlify</strong> hosts the site and provides serverless
              functions, Netlify Blobs, the AI Gateway, and edge rate limiting.
              Netlify may process standard technical request metadata—such as IP
              address, request path and time, and browser user agent—to deliver,
              secure, rate-limit, and bill the service. Rate limits count API
              requests per IP address and domain. We do not add analytics or
              telemetry to the app.
            </li>
            <li>
              <strong>Google Gemini</strong> receives the cropped receipt image
              and extraction instructions only when you use the server AI scan.
              Google processes that request under its terms; see the retention
              information above.
            </li>
            <li>
              <strong>Logging:</strong> our API responses are marked no-store,
              noindex, and no-referrer. Our code does not log request bodies,
              check content, receipt text, merchant data, payment handles, or
              edit tokens. The daily cleanup function logs counts only.
            </li>
            <li>
              We do not sell data, serve ads, or use third-party tracking or
              social plugins.
            </li>
          </ul>
        </section>

        <section class="policy-section">
          <h2>Your choices</h2>
          <ul>
            <li>
              <strong>Delete a local check:</strong> use the trash button on the
              check page or the options button on a Recent checks row. This
              removes the local check and revokes its shared link if one is
              active.
            </li>
            <li>
              <strong>Scan offline:</strong> turn the scan mode switch off in
              the Scan receipt sheet to keep receipt photos on your device when
              your browser supports local OCR.
            </li>
            <li>
              <strong>Share controls:</strong> in Settings, reset the share
              confirmation so the first-time prompt appears again. Choose “Share
              without payment details” when replacing an expired link if you do
              not want handles included.
            </li>
            <li>
              <strong>Clear local data:</strong> clearing this site’s browser
              data (or uninstalling the PWA) removes local checks, previews,
              flags, and caches. It does not revoke a link already uploaded to
              the server; delete the check in the app first if you want its
              server copy revoked.
            </li>
          </ul>
        </section>

        <section class="policy-section">
          <h2>Retention at a glance</h2>
          <ul>
            <li>
              Local checks, previews, and browser flags: on your device until
              you delete them or clear site data.
            </li>
            <li>
              Pending deletion queue: until the server confirms deletion
              succeeds.
            </li>
            <li>
              Active shared-check upload: up to 7 days after creation or last
              successful edit.
            </li>
            <li>
              Revoked or expired tombstone (no check content): up to 30 days,
              then removed by the daily cleanup job.
            </li>
            <li>
              Receipt images and OCR text: transient; not retained by
              FiftyFifty. Provider-side processing is described above.
            </li>
            <li>
              PWA/OCR asset cache: until the app updates or you clear browser
              data.
            </li>
          </ul>
        </section>

        <section class="policy-section">
          <h2>Children, changes, and questions</h2>
          <p>
            FiftyFifty is a general-purpose utility and is not directed to
            children under 13. Because there are no accounts, we do not
            knowingly collect personal information from children.
          </p>
          <p>
            We may update this policy as the app changes; the date at the top
            shows the latest revision. Because the app has no account or contact
            system, questions about this copy of FiftyFifty should go to whoever
            operates or provided it to you.
          </p>
        </section>
      </article>
    </main>
  </div>
</template>
