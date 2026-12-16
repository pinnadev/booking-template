/**
 * Tailwind runs as a PostCSS plugin, so the CSS builds the same way with Turbopack
 * (`next dev`) and with webpack (`next build --webpack`, used where Turbopack's
 * native bindings cannot load, e.g. an older Linux on Plesk).
 */
const config = {
  plugins: { "@tailwindcss/postcss": {} },
};

export default config;
