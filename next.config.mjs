/** @type {import('next').NextConfig} */
const nextConfig = {
  // Windows + リブート後の .next ファイルキャッシュ破損を防ぐ（dev のみメモリキャッシュ）
  webpack: (config, { dev }) => {
    if (dev && process.platform === 'win32') {
      config.cache = { type: 'memory' }
    }
    return config
  },
}

export default nextConfig
