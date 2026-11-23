// Tailwind v4 through PostCSS. (The @tailwindcss/vite plugin is the usual route, but it has had build problems with
// the Vite that newer Astro versions bundle; PostCSS works with any Vite. Astro/Vite pick this file up automatically.)
export default {
  plugins: { '@tailwindcss/postcss': {} },
};
