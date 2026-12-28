import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Separate from vite.config.ts, which only concerns the built site. The tests
// never reach the real database: this address leads nowhere.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    env: { VITE_SUPABASE_URL: "http://localhost:1", VITE_SUPABASE_ANON_KEY: "test" },
  },
});
