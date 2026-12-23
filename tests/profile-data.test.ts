import { describe, expect, it } from "vitest";

import { getSkillCount, profile } from "../src/data/profile";

describe("profile data", () => {
  it("describes linaturial with grouped skill architecture", () => {
    expect(profile.name).toBe("lntrl");
    expect(profile.title).toBe("Junior Fullstack Developer");
    expect(profile.location).toBe("Kebumen, Jawa Tengah");
    expect(profile.hobbies).toEqual(["Membaca manga", "Bermain game"]);
    expect(profile.skillGroups.map((group) => group.title)).toEqual([
      "Backend",
      "Frontend",
      "Animations"
    ]);
    expect(getSkillCount(profile)).toBe(15);
    expect(profile.projects?.map((project) => project.title)).toEqual([
      "Cloud Archive",
      "Amytl Translator"
    ]);
    expect(profile.projects?.map((project) => project.id)).toEqual(["01", "02"]);
  });
});
