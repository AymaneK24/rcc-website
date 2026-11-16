/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static HTML export for GitHub Pages: `next build` writes the site to ./out
  output: "export",
  // The site is served from the root of rootcauseconsole.online, so no basePath is needed.
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
