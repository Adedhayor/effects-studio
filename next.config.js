const path = require("path")

/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    webpack: (config) => {
        // Make `import ... from "framer"` resolve to our local preview shim.
        config.resolve.alias["framer"] = path.resolve(__dirname, "lib/framer.tsx")
        return config
    },
}

module.exports = nextConfig
