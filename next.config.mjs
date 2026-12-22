/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lets a phone on the local network open the dev server. Development only.
  allowedDevOrigins: ['192.168.100.164'],
  // Device photos are resized before upload: the main one under 900 KB, up to five extras under 600 KB each.
  // Kept below the 4.5 MB request limit of the host.
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
};

export default nextConfig;
