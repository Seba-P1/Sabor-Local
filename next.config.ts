
import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'storage.googleapis.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
  async headers() {
    return [
      {
        // For the Firebase Studio/Cloud Workstation dev environment proxy
        source: '/_workstation/:path*',
        headers: [
          {key: 'Access-Control-Allow-Origin', value: '*'},
          {key: 'Access-Control-Allow-Methods', value: 'GET, POST, OPTIONS'},
          {key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization'},
        ],
      },
      {
        // For the Firebase Studio/Cloud Workstation dev environment proxy
        source: '/',
         headers: [
          {key: 'Access-Control-Allow-Origin', value: '*'},
          {key: 'Access-Control-Allow-Methods', value: 'GET, POST, OPTIONS'},
          {key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization'},
        ],
      },
      {
        // For the PWA manifest file to be accessible by the browser in the dev env
        source: '/manifest.json',
        headers: [
            {key: 'Access-Control-Allow-Origin', value: '*'},
            {key: 'Access-Control-Allow-Methods', value: 'GET, OPTIONS'},
            {key: 'Access-Control-Allow-Headers', value: 'Content-Type'},
        ],
      },
    ];
  },
};

export default nextConfig;
