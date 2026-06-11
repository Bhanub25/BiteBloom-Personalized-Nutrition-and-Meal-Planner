import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import os from 'os'

function getLocalIP() {
  const interfaces = os.networkInterfaces();
  let fallbackIP = 'localhost';
  for (const name of Object.keys(interfaces)) {
    const lowerName = name.toLowerCase();
    if (
      lowerName.includes('virtual') || 
      lowerName.includes('vbox') || 
      lowerName.includes('vmware') || 
      lowerName.includes('wsl') || 
      lowerName.includes('hyper-v') ||
      lowerName.includes('loopback')
    ) {
      continue;
    }
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        if (iface.address.startsWith('169.254')) {
          continue;
        }
        if (
          iface.address.startsWith('192.168') || 
          iface.address.startsWith('10.') || 
          iface.address.startsWith('172.')
        ) {
          return iface.address;
        }
        fallbackIP = iface.address;
      }
    }
  }
  return fallbackIP;
}

const localIP = getLocalIP();
console.log(`\n>>> [BITE-BLOOM] Running on network IP: ${localIP}\n`);

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: true
  },
  define: {
    'import.meta.env.VITE_LOCAL_IP': JSON.stringify(localIP)
  }
})
