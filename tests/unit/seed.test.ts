import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  homePage,
  jobs,
  projects,
  services,
  siteSettings,
  team,
  testimonials,
} from "../../seed/data";
import { richText } from "../../seed/lexical";
import { SLUG_PATTERN } from "../../src/lib/slugify";
import { VISUAL_MOTIFS } from "../../src/lib/visuals";

const langs = ["de", "en"] as const;

describe("seed without photos", () => {
  it("uploads no files: the pictures are drawn in code", () => {
    const seed = readFileSync("seed/content.ts", "utf8");
    expect(seed).not.toMatch(/collection: "media"|filePath|readFile/);
    expect(existsSync("seed/images")).toBe(false);
  });
});

describe("seed content", () => {
  it("has the amounts from the brief", () => {
    expect(services).toHaveLength(4);
    expect(projects).toHaveLength(6);
    expect(jobs).toHaveLength(3);
    expect(team).toHaveLength(10);
    expect(testimonials).toHaveLength(3);
    for (const lang of langs) {
      expect(homePage.text[lang].processSteps).toHaveLength(4);
      expect(homePage.text[lang].sceneCaptions).toHaveLength(6);
      expect(homePage.text[lang].hero.facts).toHaveLength(3);
      expect(homePage.text[lang].careers.benefits).toHaveLength(4);
    }
    expect(homePage.featuredProjects).toHaveLength(3);
  });

  it("gives every service, project and home page block a drawn motif", () => {
    const motifs: readonly string[] = VISUAL_MOTIFS;
    for (const entry of [...services, ...projects]) {
      expect(motifs, entry.text.de.slug).toContain(entry.visual);
    }
    expect(motifs).toContain(homePage.heroVisual);
    expect(motifs).toContain(homePage.aboutVisual);
    expect(motifs).toContain(homePage.careersVisual);
  });

  it("gives every project a drawing of its own, so no two cards of /referenzen are alike", () => {
    const drawings = projects.map(({ visual }) => visual);
    expect(new Set(drawings).size).toBe(projects.length);
    // A service shares a drawing with one of its projects at most.
    expect(
      Object.fromEntries(
        projects.map(({ text, visual }) => [text.de.slug, visual]),
      ),
    ).toEqual({
      "wohnkueche-in-eiche": "kueche",
      "einbauschrank-unter-der-dachschraege": "dachschraege",
      "garderobe-mit-sitzbank": "garderobe",
      "innentueren-fuer-einen-altbau": "tuer",
      "buecherwand-im-wohnzimmer": "buecherwand",
      "badmoebel-aus-massivholz": "badmoebel",
    });
  });

  it("starts every scene caption with the step's name", () => {
    for (const lang of langs) {
      for (const caption of homePage.text[lang].sceneCaptions) {
        expect(caption).toMatch(/^[^:.]{1,30}[:.] \S/);
      }
    }
  });

  it("has the button of the last scene step from the brief", () => {
    expect(homePage.text.de.sceneButton).toBe("Projekt anfragen");
    expect(homePage.text.en.sceneButton).toBe("Request a project");
  });

  it("has a footer line in both languages within the field limit", () => {
    for (const lang of langs) {
      expect(siteSettings.tagline[lang].length).toBeGreaterThan(0);
      expect(siteSettings.tagline[lang].length).toBeLessThanOrEqual(120);
    }
  });

  it("uses valid slugs, unique per language", () => {
    for (const docs of [services, projects, jobs]) {
      for (const lang of langs) {
        const slugs = docs.map((doc) => doc.text[lang].slug);
        for (const slug of slugs) {
          expect(slug).toMatch(SLUG_PATTERN);
        }
        expect(new Set(slugs).size).toBe(slugs.length);
      }
    }
    expect(services.map((service) => service.text.de.slug)).toContain(
      "kuechen",
    );
    expect(services.map((service) => service.text.en.slug)).toContain(
      "kitchens",
    );
    expect(projects.map((project) => project.text.de.slug)).toContain(
      "wohnkueche-in-eiche",
    );
    expect(jobs.map((job) => job.text.de.slug)).toContain("schreiner");
  });

  it("links only to services and projects that exist", () => {
    const serviceSlugs = services.map((service) => service.text.de.slug);
    const projectSlugs = projects.map((project) => project.text.de.slug);
    for (const project of projects) {
      expect(serviceSlugs).toContain(project.service);
    }
    for (const slug of [
      ...homePage.featuredProjects,
      ...testimonials.map((testimonial) => testimonial.project),
    ]) {
      expect(projectSlugs).toContain(slug);
    }
    expect(new Set(homePage.featuredProjects).size).toBe(3);
  });

  it("uses the same English and German lists, item by item", () => {
    for (const service of services) {
      expect(service.text.en.included).toHaveLength(
        service.text.de.included.length,
      );
      expect(service.text.en.materials).toHaveLength(
        service.text.de.materials.length,
      );
    }
    for (const job of jobs) {
      for (const list of ["tasks", "requirements", "benefits"] as const) {
        expect(job.text.en[list]).toHaveLength(job.text.de[list].length);
      }
    }
  });

  it("keeps the search texts within the field limits", () => {
    for (const lang of langs) {
      expect(homePage.text[lang].meta.title.length).toBeLessThanOrEqual(70);
      expect(homePage.text[lang].meta.description.length).toBeLessThanOrEqual(
        160,
      );
    }
  });

  it("follows the demo rules for contact data", () => {
    expect(siteSettings.company.phone).toBe("089 99998 412");
    expect(siteSettings.company.email).toMatch(/@[a-z0-9.-]+\.example$/);
    expect(siteSettings.company.postalCode).toMatch(/^\d{5}$/);
  });

  it("puts the family name next to the logo mark", () => {
    expect(siteSettings.company.logoWord).toBe("Tannrieder");
    expect(siteSettings.company.name).toContain(siteSettings.company.logoWord);
  });

  it("has no placeholder text or invented counters", () => {
    const text = JSON.stringify({
      services,
      projects,
      jobs,
      team,
      testimonials,
      homePage,
      siteSettings,
    });
    expect(text).not.toMatch(/lorem|ipsum|\d+\s*\+/i);
  });

  /*
   * The texts say the wood the photos show. Until session 81 the seed had
   * no walnut at all: the brief's «Badmöbel aus Nussbaum» had a photo of
   * light wood (seed/images/MANIFEST.md, November 2026). Since decision 16
   * the dressing room under the eaves (photo 9) and the hallway unit (photo
   * 10) are walnut, and decision 17 rewrote their texts for it; nothing
   * else says walnut.
   */
  it("says walnut only where the photo shows walnut (decision 17)", () => {
    const walnut = /Nussbaum|walnut/i;
    for (const project of projects) {
      expect(
        walnut.test(JSON.stringify(project.text)),
        project.text.de.slug,
      ).toBe(
        project.visual === "dachschraege" || project.visual === "garderobe",
      );
    }
    expect(
      JSON.stringify({
        services,
        jobs,
        team,
        testimonials,
        homePage,
        siteSettings,
      }),
    ).not.toMatch(walnut);
  });

  it("states the pay the brief gives", () => {
    const [joiner, fitter, apprenticeship] = jobs;
    expect([joiner?.payMin, joiner?.payMax, joiner?.payUnit]).toEqual([
      19,
      23,
      "hour",
    ]);
    expect([fitter?.payMin, fitter?.payMax, fitter?.payUnit]).toEqual([
      18,
      21,
      "hour",
    ]);
    expect(apprenticeship?.employmentType).toBe("apprenticeship");
    expect(apprenticeship?.text.de.payText).toBe(
      "1. Jahr 900 €, 2. Jahr 1.000 €, 3. Jahr 1.100 € im Monat",
    );
  });
});

describe("richText", () => {
  it("builds a Lexical root with headings and paragraphs", () => {
    const state = richText([{ h2: "Titel" }, { p: "Absatz" }]);
    expect(state.root.type).toBe("root");
    expect(state.root.children.map((child) => child.type)).toEqual([
      "heading",
      "paragraph",
    ]);
    expect(state.root.children[0]).toMatchObject({
      tag: "h2",
      children: [{ type: "text", text: "Titel" }],
    });
  });
});
