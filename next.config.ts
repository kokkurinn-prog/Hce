import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  /* config options here */
};

// org/project/authToken eru sjálfkrafa lesin úr SENTRY_ORG / SENTRY_PROJECT /
// SENTRY_AUTH_TOKEN umhverfisbreytum ef þær eru settar — annars er
// source-map-upphal einfaldlega sleppt (hljótt, silent: true), án áhrifa á
// build eða keyrslu. Villu- og atburðaeftirlit sjálft er alveg óháð þessu og
// stýrist af NEXT_PUBLIC_SENTRY_DSN (sjá instrumentation.ts/instrumentation-client.ts).
export default withSentryConfig(nextConfig, {
  silent: true,
  widenClientFileUpload: true,
});
