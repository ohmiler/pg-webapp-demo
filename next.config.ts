import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // สร้างโฟลเดอร์ .next/standalone ที่รันได้ด้วย node server.js ทำให้ Docker image เล็ก
  output: "standalone",
};

export default nextConfig;
