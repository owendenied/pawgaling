/** @type {import("prettier").Config & import("prettier-plugin-tailwindcss").PluginOptions} */
const config = {
  plugins: ["prettier-plugin-tailwindcss"],
  // Tailwind v4 is configured in CSS, so the plugin reads the tokens from here.
  tailwindStylesheet: "./src/app/globals.css",
  // Also sort classes inside these helpers, not only in className.
  tailwindFunctions: ["cn", "cva"],
};

export default config;
