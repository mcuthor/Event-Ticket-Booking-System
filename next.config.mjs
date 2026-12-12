/** @type {import('next').NextConfig} */
const nextConfig = {
  // Native SQLite driver must not be bundled by webpack.
  serverExternalPackages: ["better-sqlite3"],
};
export default nextConfig;
