/** @type {import('next').NextConfig} */
const nextConfig = {
  // Standalone output produces a compact Docker image for the production runtime.
  output: "standalone",
  reactStrictMode: true,
};

export default nextConfig;
