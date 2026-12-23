import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as cheerio from "cheerio";
import { describe, expect, it } from "vitest";
import { scrambleByProgress } from "../src/scripts/fx/scramble";

const rootDir = resolve(".");
const distDir = resolve(rootDir, "dist");
const indexPath = resolve(distDir, "index.html");

describe("homepage build & DOM verification", () => {
  it("renders all portfolio sections, HUD hooks, and no-JS / reduced-motion fallbacks", () => {
    if (!existsSync(indexPath)) {
      execSync("npm run build", { cwd: rootDir, stdio: "pipe" });
    }

    const html = readFileSync(indexPath, "utf8");
    const $ = cheerio.load(html);

    expect($("html").hasClass("no-js")).toBe(true);
    expect($("h1.hero-title").text().replace(/\s+/g, "")).toBe("WELCOME!!!");
    expect($("#top [data-hero-neko]").length).toBe(1);
    expect($("#top [data-avatar-stage]").length).toBe(1);
    expect($("#top img[src='/avatar-aemeath.webp']").length).toBe(1);
    expect($("#top [data-acc-id]").length).toBe(8);
    expect($("#top").text()).toContain("jangan pegang pipi!!");
    expect($("#top").text()).toContain("siap ku tampung!");
    expect($("#skills h2").text()).toBe("MY STACK");
    expect($("#about h2").text()).toBe("ABOUT ME");
    expect($("#projects h2").text()).toBe("PROJECTS");
    const projectsText = $("#projects").text().replace(/\s+/g, " ");
    expect(projectsText).toContain("Cloud Archive");
    expect(projectsText).toContain("Amytl Translator");
    expect($("#projects [data-project-chapter]").length).toBe(2);
    expect($("#projects [data-project-gate]").length).toBe(1);
    expect($("#projects [data-gate-screen]").length).toBe(2);
    expect($("#projects [data-gate-panel]").length).toBe(2);
    expect($("#projects [data-gate-segment]").length).toBe(2);
    expect($("#projects [data-gate-specs-row]").length).toBe(2);
    expect($(".speed-lines").length).toBe(0);
    expect($("#about").nextAll("[data-sc-scope]").find("#poster-stage").length).toBe(1);
    expect($("#poster-stage").attr("data-sc-act")).toBe("pin");
    expect($("#poster-stage img[data-poster-subject]").attr("src")).toBe("/poster/aemeath-cutout.webp");
    expect($("#poster-stage img[data-poster-rim]").attr("src")).toBe("/poster/aemeath-rim.webp");
    expect($("#poster-stage [data-poster-plane]").length).toBe(1);
    expect($("#poster-stage .poster-katakana, #poster-stage .poster-sakura, #poster-stage .poster-stamp").length).toBe(0);
    expect($("[data-sc-scope]").nextAll("#projects").length).toBe(1);
    expect($("#about").nextAll("#projects").length).toBe(1);
    expect($("#projects").nextAll("#wife").length).toBe(1);
    expect($("ul.site-nav a").map((_, el) => $(el).text()).get()).toEqual([
      "Skills",
      "About",
      "Projects",
      "My Wife",
      "Playlist",
      "Contact",
    ]);
    expect($("#projects img[src='/projects/cloud-archive.webp']").length).toBe(2);
    expect($("#projects img[src='/projects/amytl.webp']").length).toBe(2);
    expect($("#wife .wife-item").length).toBe(5);
    expect($("#playlist h2").text()).toBe("TRACKLIST FAVORITE");
    expect($("#playlist [data-track-btn]").length).toBe(4);
    expect($("#playlist [data-vinyl-disc]").length).toBe(1);
    expect($("#playlist [data-lyric-line]").length).toBeGreaterThan(5);
    expect($("#contact [data-letter-launch]").text().trim()).toBe("KIRIM");
    expect($("#contact [data-contact-card]").length).toBe(3);
    expect($("#contact").text()).toContain("@Aureels");
    expect($("#contact").text()).toContain("+62 859-0037-0695");
    expect($("[data-magnetic]").length).toBeGreaterThan(3);
    expect($("[data-audio-player]").length).toBe(1);
    expect($("link[href*='fonts.googleapis.com']").length).toBe(0);
    expect($("link[rel='icon'][href='/icon.svg']").length).toBe(1);
    expect($("link[rel='apple-touch-icon'][href='/apple-touch-icon.png']").length).toBe(1);
    expect(existsSync(resolve(distDir, "apple-touch-icon.png"))).toBe(true);
    expect(existsSync(resolve(distDir, "icon.svg"))).toBe(true);
    expect(existsSync(resolve(distDir, "avatar-aemeath.webp"))).toBe(true);
    expect(existsSync(resolve(distDir, "poster/aemeath-cutout.webp"))).toBe(true);
    expect(existsSync(resolve(distDir, "poster/aemeath-cutout-m.webp"))).toBe(true);
    expect(existsSync(resolve(distDir, "poster/aemeath-rim.webp"))).toBe(true);
    expect(existsSync(resolve(distDir, "projects/cloud-archive.webp"))).toBe(true);
    expect(existsSync(resolve(distDir, "projects/amytl.webp"))).toBe(true);
    expect(existsSync(resolve(distDir, "upload/index.html"))).toBe(true);

    const uploadHtml = readFileSync(resolve(distDir, "upload/index.html"), "utf8");
    const $upload = cheerio.load(uploadHtml);
    expect($upload("[data-gallery-input]").attr("accept")).toBe("image/*,video/*");
    expect($upload("[data-pick-source='gallery']").length).toBe(1);
    expect($upload("[data-pick-source='files']").length).toBe(1);
    expect($upload("[data-source-menu]").is("[hidden]")).toBe(true);
    expect($upload("[data-dropzone]").text()).toContain("300 MB");
  }, 30000);

  it("deterministically decodes scramble text by scroll progress", () => {
    expect(scrambleByProgress("MY STACK", 0)).toHaveLength("MY STACK".length);
    expect(scrambleByProgress("MY STACK", 0.5).startsWith("MY S")).toBe(true);
    expect(scrambleByProgress("MY STACK", 1)).toBe("MY STACK");
  });
});
