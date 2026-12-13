import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lesson markdown files are read at request time from ./content
  outputFileTracingIncludes: { "/*": ["./content/**/*"] },
};

export default nextConfig;
