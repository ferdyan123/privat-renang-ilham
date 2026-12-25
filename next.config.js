/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Alamat utama langsung ke dashboard. Landing page ada di /les
  redirects: async () => [{ source: '/', destination: '/dashboard', permanent: false }],
}

module.exports = nextConfig
