/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  transpilePackages: ["@heliannuuthus/unified"],
  images: {
    unoptimized: true
  },
  trailingSlash: false,
};

export default nextConfig;
