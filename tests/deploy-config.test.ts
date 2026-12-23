import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

describe("deployment config", () => {
  it("documents Cloudflare-compatible SSL requirements for lntrl.dev", () => {
    const nginxConfig = readFileSync(resolve("nginx/lntrl.dev.conf"), "utf8");
    const readme = readFileSync(resolve("README.md"), "utf8");

    expect(nginxConfig).toContain("listen 443 ssl http2");
    expect(nginxConfig).toContain("ssl_certificate");
    expect(nginxConfig).toContain("/etc/ssl/cloudflare/lntrl.dev.origin.crt");
    expect(nginxConfig).toContain("return 301 https://lntrl.dev$request_uri;");
    expect(readme).toContain("Cloudflare");
    expect(readme).toContain("Origin CA");
    expect(readme).toContain("Full (strict)");
    expect(readme).toContain("525");
  });
});
