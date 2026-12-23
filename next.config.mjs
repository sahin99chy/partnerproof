/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Amplify injects these per deployment; both safe in browser code (RLS).
  env: {
    AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL,
    AMPLIFY_BACKEND_PUBLISHABLE_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
  },
};
export default nextConfig;
