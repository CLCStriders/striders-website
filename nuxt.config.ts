import tailwindcss from "@tailwindcss/vite";
import { readdirSync } from "node:fs";
import { join } from "node:path";

const sliderImages = (() => {
  try {
    const sliderDir = join(process.cwd(), "public", "images", "sliders");

    return readdirSync(sliderDir, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .filter((name) => /\.(avif|gif|jpe?g|png|webp)$/i.test(name))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }))
      .map((name) => `/images/sliders/${name}`);
  } catch {
    return [];
  }
})();

export default defineNuxtConfig({
  studio: {
    // Git repository configuration (owner and repo are required)
    repository: {
      provider: "github", // 'github' or 'gitlab'
      owner: "CLCStriders", // your GitHub/GitLab username or organization
      repo: "striders-website", // your repository name
      branch: "main", // the branch to commit to (default: 'main')
      // The repo is public, so editors only grant access to public repos when signing in.
      private: false,
    },
    route: '/admin',
  },

  nitro: {
    rollupConfig: {
      onwarn(warning, warn) {
        if (
          warning.code === "CIRCULAR_DEPENDENCY"
          && typeof warning.message === "string"
          && warning.message.includes("node_modules/")
        ) {
          return;
        }

        // Ignore a known Nitro virtual storage warning on Windows builds.
        if (
          warning.code === "UNRESOLVED_IMPORT"
          && typeof warning.message === "string"
          && warning.message.includes("virtual:#nitro-internal-virtual/storage")
          && /cache-driver\.m?js/.test(warning.message)
        ) {
          return;
        }

        warn(warning);
      },
    },
    prerender: {
      crawlLinks: true,
      routes: ["/"],
    },
  },

  modules: [
    "@nuxt/content",
    "@nuxt/icon",
    "@nuxt/eslint",
    "@nuxtjs/color-mode",
    "@nuxtjs/sitemap",
    "nuxt-studio",
  ],

  icon: {
    serverBundle: {
      collections: ["lucide", "simple-icons"],
    },
    clientBundle: {
      icons: [
        "lucide:moon",
        "lucide:sun",
        "simple-icons:github",
      ],
    },
  },

  css: ["assets/css/main.css"],
  colorMode: { classSuffix: "" },

  runtimeConfig: {
    public: {
      sliderImages,
    },
  },

  content: {
    experimental: {
      // Use Node's built-in node:sqlite (Node 22.13+) instead of the
      // better-sqlite3 native addon, which has to be compiled per Node version.
      sqliteConnector: "native",
    },
    build: {
      markdown: {
        highlight: {
          // See the available themes on https://github.com/shikijs/shiki/blob/main/docs/themes.md#all-theme
          theme: {
            dark: "github-dark",
            default: "github-light",
          },
        },
      },
    },
  },

  future: {
    compatibilityVersion: 4,
  },

  compatibilityDate: "2025-02-19",

  site: { url: "https://striders-nuxt.vercel.app" },

  vite: {
    plugins: [tailwindcss()],
    build: {
      sourcemap: false,
      chunkSizeWarningLimit: 3500,
      rolldownOptions: {
        // Rolldown reports how long plugins took on every build; it's informational only.
        checks: { bundlerTimings: false },
      },
    },
    css: { devSourcemap: false },
  },

  devtools: {
    enabled: true,
  },
});
