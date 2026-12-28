/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingExcludes: {
    "*": ["public/images/**"],
  },
};

module.exports = nextConfig;
