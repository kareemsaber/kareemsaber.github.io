import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  ...(process.env.PORTFOLIO_REVIEW_MEDIA === "1" && { distDir: process.env.PORTFOLIO_REVIEW_DIR || ".private/review-export" }),
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  devIndicators: false,
};

export default nextConfig;
