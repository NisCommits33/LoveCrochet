/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lets a phone on the local network open the dev server. Development only.
  allowedDevOrigins: ['192.168.100.164'],
  // Product photos from a device are resized to under 900 KB before upload.
  experimental: { serverActions: { bodySizeLimit: '2mb' } },
};

export default nextConfig;
