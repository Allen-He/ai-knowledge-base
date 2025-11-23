import dotenv from "dotenv";
import type { NextConfig } from "next";

dotenv.config();

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // 使用Turbopack配置
  turbopack: {
    // 配置Turbopack
  },
};

export default nextConfig;
