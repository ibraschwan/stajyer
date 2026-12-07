/** Static export: the site is plain files, hostable anywhere (Cloudflare Pages, Vercel, GitHub Pages). */
const config = {
  output: 'export',
  images: { unoptimized: true },
  reactStrictMode: true,
  turbopack: { root: import.meta.dirname },
};
export default config;
