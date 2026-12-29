import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'

export default defineConfig(({ command }) => {
  const isServe = command === 'serve'
  const keyPath = path.resolve('certs/localhost-key.pem')
  const certPath = path.resolve('certs/localhost.pem')
  const hasTrustedCert = fs.existsSync(keyPath) && fs.existsSync(certPath)
  const enableHttps = isServe && process.env.HTTPS !== 'false'

  const httpsConfig =
    enableHttps && hasTrustedCert
      ? {
          key: fs.readFileSync(keyPath),
          cert: fs.readFileSync(certPath),
        }
      : undefined

  return {
    plugins: [
      react(),
      tailwindcss(),
      ...(enableHttps && !hasTrustedCert ? [basicSsl()] : []),
    ],
    server: {
      https: httpsConfig,
    },
    preview: {
      https: httpsConfig,
    },
  }
})
