import type { NextConfig } from "next";
const wp = new URL(process.env.NEXT_PUBLIC_WORDPRESS_API_URL!);
const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns: [
      {
        protocol: wp.protocol.replace(":", "") as "http" | "https",
        hostname: wp.hostname,
        port: wp.port,
        pathname: "/**",
      },
    ],
  },
};


export default nextConfig;
