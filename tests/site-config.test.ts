import { describe, expect, it } from "vitest";

import { buildSeoMetadata, siteConfig } from "../src/data/site";

describe("site config", () => {
  it("builds canonical metadata for lntrl.dev", () => {
    expect(siteConfig.siteUrl).toBe("https://lntrl.dev");

    const metadata = buildSeoMetadata("/");

    expect(metadata.canonical).toBe("https://lntrl.dev/");
    expect(metadata.title).toContain("linaturial");
    expect(metadata.description).toContain("Junior Fullstack Developer");
  });
});
