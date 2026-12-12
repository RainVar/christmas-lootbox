import type { NextConfig } from "next";
import { exchangePage, organizerPage } from "./app/exchange-id";

const config: NextConfig = {
  async redirects() {
    return [
      { source: "/apos/:path*", destination: `${exchangePage("apos")}/:path*`, permanent: true },
      { source: "/admin/apos", destination: organizerPage("apos"), permanent: true },
    ];
  },
};

export default config;
