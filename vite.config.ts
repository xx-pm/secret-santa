import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// Exactly two public Supabase values are baked into the bundle. Vercel's Supabase integration
// provides them as SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY; locally, VITE_* from .env works too.
// Never map SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY here: everything in `define` is public.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const supabaseUrl = (env.VITE_SUPABASE_URL || env.SUPABASE_URL || "").replace(/\/+$/, "");
  const supabaseKey =
    env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY || "";

  // Fail the deploy loudly instead of shipping a page that can't reach the database.
  if (mode === "production" && (!supabaseUrl || !supabaseKey)) {
    throw new Error(
      "Supabase config missing: set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY).",
    );
  }

  return {
    plugins: [react(), tailwindcss()],
    define: {
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(supabaseUrl),
      "import.meta.env.VITE_SUPABASE_ANON_KEY": JSON.stringify(supabaseKey),
    },
  };
});
