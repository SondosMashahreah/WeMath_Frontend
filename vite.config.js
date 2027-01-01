import { emitSeo } from "./ops/seo.mjs";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({command, mode}) => {
  const base = loadEnv(mode, process.cwd(), 'VITE_API_BASE_URL').VITE_API_BASE_URL?.trim();
  if (command === 'build' && base) {
    const url = new URL(base);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
      throw new Error('Set VITE_API_BASE_URL to an HTTPS API URL without credentials.');
    }
  }
  return {
  plugins: [react(), {
    name: "wemath-public-pages",
    apply: "build",
    enforce: "post",
    writeBundle({dir}) { emitSeo(dir, process.env); },
  }],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {name:"three-core",test:/three[\\/]build[\\/]three\.core\.js/},
            {name:"three-renderer",test:/three[\\/]build[\\/]three\.module\.js/},
            {name:"formulas",test:/node_modules[\\/]katex[\\/]/},
          ],
        },
      },
    },
  },
  };
});
