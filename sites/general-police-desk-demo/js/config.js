// Where this desk accepts reports from. Only these sites may send it a message.
//
// The public Vercel origin is used by the hosted site. The loopback origin lets the
// local Qwen development server exercise the same demo flow. Keep both exact: never
// replace this allowlist with a wildcard.
export const ALLOWED_CALLER_ORIGINS = [
  "https://civic-bridge-fawn.vercel.app",
  "http://127.0.0.1:8080",
];
