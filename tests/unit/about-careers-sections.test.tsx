import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { AboutIntro } from "@/components/about/AboutIntro";
import { AboutPrinciples } from "@/components/about/AboutPrinciples";
import { TeamList } from "@/components/about/TeamList";
import { CareersBenefits } from "@/components/careers/CareersBenefits";
import { CareersFaq } from "@/components/careers/CareersFaq";
import { CareersIntro } from "@/components/careers/CareersIntro";
import { JobDetails } from "@/components/careers/JobDetails";
import { JobIntro } from "@/components/careers/JobIntro";
import { OpenJobs } from "@/components/careers/OpenJobs";
import { TrialDay } from "@/components/careers/TrialDay";
import type { JobListItem, TeamMember } from "@/lib/content";
import type { JobPay } from "@/lib/job-pay";
import de from "../../messages/de.json";
import en from "../../messages/en.json";
import {
  altsOf,
  foreignImagesOf,
  headingOf,
  photosOf,
  render,
  tagWithId,
} from "./support/render";

type MockHref =
  | string
  | {
      pathname: string;
      params?: Record<string, string>;
      query?: Record<string, string>;
      hash?: string;
    };

/** The href of a plain <a>: the params filled in, then the query and the hash. */
const hrefOf = (href: MockHref): string => {
  if (typeof href === "string") {
    return href;
  }
  const path = href.pathname.replace(
    /\[(\w+)\]/g,
    (_, key: string) => href.params?.[key] ?? "",
  );
  const query = href.query ? `?${new URLSearchParams(href.query)}` : "";
  return `${path}${query}${href.hash ? `#${href.hash}` : ""}`;
};

/* next-intl's Link needs a Next.js request: here it is a plain <a>. */
/* The masters are imported as files, which only the Next.js build reads. */
vi.mock("@/lib/photo-files", () => ({
  photoFile: (photo: { file: string; width: number; height: number }) => ({
    src: `/_next/static/media/${photo.file}`,
    width: photo.width,
    height: photo.height,
  }),
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    className,
    children,
  }: {
    href: MockHref;
    className?: string;
    children: ReactNode;
  }) => (
    <a href={hrefOf(href)} className={className}>
      {children}
    </a>
  ),
}));

const count = (html: string, pattern: RegExp): number =>
  html.match(pattern)?.length ?? 0;

const hourly: JobPay = {
  text: null,
  salary: { min: 19, max: 23, unit: "hour" },
};

const apprenticeship: JobPay = {
  text: "1. Jahr 900 €, 2. Jahr 1.000 €, 3. Jahr 1.100 € im Monat",
  salary: null,
};

const job = (
  id: number,
  slug: string,
  title: string,
  overrides: Partial<JobListItem> = {},
): JobListItem => ({
  id,
  slug,
  title,
  employmentType: "full_time",
  start: "ab sofort",
  hours: "Mo–Do 7:00–16:30, Fr 7:00–12:00",
  pay: hourly,
  ...overrides,
});

const items = (...texts: string[]) =>
  texts.map((text, index) => ({ id: String(index), text }));

const PHONE = "089 99998 412";

describe("CareersIntro", () => {
  it("is the page's h1 and the lead text from Payload", () => {
    const html = render(
      <CareersIntro intro={["Wir suchen Verstärkung.", "Feste Zeiten."]} />,
    );

    expect(tagWithId(html, "karriere-titel")).toMatch(/^<h1 /);
    expect(html).toContain('aria-labelledby="karriere-titel"');
    expect(headingOf(html, "karriere-titel")).toBe("Karriere");
    expect(html).toContain("Wir suchen Verstärkung.");
    expect(html).toContain("Feste Zeiten.");
    expect(count(html, /text-lead/g)).toBe(1);
  });

  it("shows a joiner planing beside the text, first and never lazily (photo 17, by block)", () => {
    const html = render(<CareersIntro intro={["Feste Zeiten."]} />);

    expect(foreignImagesOf(html)).toEqual([]);
    expect(photosOf(html)).toEqual([17]);
    expect(altsOf(html)).toEqual([de.Photos["17"]]);
    expect(html).toContain('fetchPriority="high"');
  });

  it("is in English on /en", () => {
    const html = render(<CareersIntro intro={["We are hiring."]} />, "en");

    expect(headingOf(html, "karriere-titel")).toBe("Careers");
    expect(altsOf(html)).toEqual([en.Photos["17"]]);
  });
});

describe("CareersBenefits", () => {
  const html = render(
    <CareersBenefits
      benefits={items(
        "Feste Arbeitszeiten, freitags ist um 12 Uhr Schluss",
        "Moderne Maschinen in der Werkstatt",
        "Eigenes Fahrzeug für die Montage",
        "Unterstützung, wenn du deinen Meister machen willst",
      )}
    />,
  );

  it("is named by its h2 and lists every point", () => {
    expect(tagWithId(html, "vorteile-titel")).toMatch(/^<h2 /);
    expect(html).toContain('aria-labelledby="vorteile-titel"');
    expect(headingOf(html, "vorteile-titel")).toBe("Was wir bieten");
    expect(count(html, /<li /g)).toBe(4);
    expect(html).toContain("freitags ist um 12 Uhr Schluss");
  });

  it("is the dark band of the workshop, with the wall of tools (photo 18)", () => {
    expect(html).toMatch(/^<section [^>]*class="[^"]*bg-nacht/);
    expect(photosOf(html)).toEqual([18]);
    expect(html).toMatch(/data-motion="open"[^>]*data-photo="18"/);
  });

  it("is in English on /en, and the workshop alone without points", () => {
    expect(
      headingOf(
        render(<CareersBenefits benefits={items("Fixed hours")} />, "en"),
        "vorteile-titel",
      ),
    ).toBe("What we offer");
    const empty = render(<CareersBenefits benefits={[]} />);
    expect(photosOf(empty)).toEqual([18]);
    expect(empty).not.toContain("<li");
  });
});

describe("CareersFaq", () => {
  const faq = [
    { id: "1", title: "Brauche ich einen Lebenslauf?", text: "Nein." },
    { id: "2", title: "Wann fange ich an?", text: "Wenn es dir passt." },
  ];
  const html = render(<CareersFaq faq={faq} />);

  it("is named by its h2 and has every question with its answer", () => {
    expect(tagWithId(html, "fragen-titel")).toMatch(/^<h2 /);
    expect(headingOf(html, "fragen-titel")).toBe("Häufige Fragen");
    expect(count(html, /<dt /g)).toBe(2);
    expect(count(html, /<dd /g)).toBe(2);
    expect(html).toMatch(
      /Brauche ich einen Lebenslauf\?<\/dt><dd [^>]*>Nein\.</,
    );
  });

  it("shows the answers open, without a button or details element", () => {
    expect(html).not.toContain("<button");
    expect(html).not.toContain("<details");
  });

  it("is in English on /en and left out without questions", () => {
    expect(
      headingOf(render(<CareersFaq faq={faq} />, "en"), "fragen-titel"),
    ).toBe("Frequently asked questions");
    expect(render(<CareersFaq faq={[]} />)).toBe("");
  });
});

describe("OpenJobs", () => {
  const jobs = [
    job(1, "schreiner", "Schreiner (m/w/d)"),
    job(3, "ausbildung-schreiner", "Ausbildung zum Schreiner (m/w/d)", {
      employmentType: "apprenticeship",
      start: "September 2027",
      pay: apprenticeship,
    }),
  ];

  it("is an h2 with a link per job to its page", () => {
    const html = render(<OpenJobs jobs={jobs} phone={PHONE} />);

    expect(tagWithId(html, "stellen-titel")).toMatch(/^<h2 /);
    expect(html).toContain('aria-labelledby="stellen-titel"');
    expect(headingOf(html, "stellen-titel")).toBe("Offene Stellen");
    expect(html).toMatch(/href="\/karriere\/schreiner"/);
    expect(html).toMatch(/href="\/karriere\/ausbildung-schreiner"/);
    expect(count(html, /<h3[ >]/g)).toBe(2);
    // "(m/w/d)" on one line: Firefox would break it after a slash.
    expect(html).toMatch(
      /<h3 [^>]*><span class="link-line[^"]*">Schreiner <span class="whitespace-nowrap">\(m\/w\/d\)<\/span><\/span><\/h3>/,
    );
  });

  it("names type, start and pay under the title", () => {
    const html = render(<OpenJobs jobs={jobs} phone={PHONE} />);

    expect(html).toContain("Vollzeit, ab sofort, 19–23 € pro Stunde");
    expect(html).toContain(
      "Ausbildung, September 2027, 1. Jahr 900 €, 2. Jahr 1.000 €, 3. Jahr 1.100 € im Monat",
    );
  });

  it("writes the pay in English on /en", () => {
    const html = render(
      <OpenJobs
        jobs={[job(1, "joiner", "Joiner (m/f/d)", { start: "immediately" })]}
        phone={PHONE}
      />,
      "en",
    );

    expect(html).toContain("Full-time, immediately, €19–23 per hour");
  });

  it("leaves out the pay of a job that has none", () => {
    const html = render(
      <OpenJobs
        jobs={[
          job(1, "praktikum", "Praktikum", {
            pay: { text: null, salary: null },
          }),
        ]}
        phone={PHONE}
      />,
    );

    expect(html).toContain("Vollzeit, ab sofort<");
  });

  it("says so and gives the phone when no job is open", () => {
    const html = render(<OpenJobs jobs={[]} phone={PHONE} />);

    expect(html).toContain("Zurzeit ist keine Stelle offen.");
    expect(html).toContain(PHONE);
    expect(html).not.toContain("<ul");
  });
});

describe("TrialDay", () => {
  it("is a band under a line with its heading and a button to the form", () => {
    const html = render(<TrialDay />);

    expect(tagWithId(html, "schnuppertag-titel")).toMatch(/^<h2 /);
    expect(html).toContain('aria-labelledby="schnuppertag-titel"');
    expect(html).not.toContain("bg-moos");
    expect(html).toMatch(/<section [^>]*class="[^"]*border-t border-linie/);
    expect(headingOf(html, "schnuppertag-titel")).toBe(
      "Schnuppertag für Schüler:innen",
    );
    // The form further down, with "Schnuppertag / Praktikum" chosen.
    expect(html).toMatch(
      /href="\/karriere\?stelle=schnuppertag#bewerben"[^>]*>[\s\S]*Schnuppertag anfragen/,
    );
    expect(html).toContain("Formular weiter unten");
    expect(html).not.toContain("tel:");
  });
});

describe("JobIntro", () => {
  const props = {
    title: "Schreiner (m/w/d)",
    intro: ["Du hast deine Ausbildung abgeschlossen?"],
    employmentType: "full_time" as const,
    start: "ab sofort",
    hours: "Mo–Do 7:00–16:30, Fr 7:00–12:00",
    pay: hourly,
  };

  it("has the h1, the introduction and the four facts", () => {
    const html = render(<JobIntro {...props} />);

    expect(tagWithId(html, "stelle-titel")).toMatch(/^<h1 /);
    // Word by word in boxes as wide as the display font sets each word
    // (SizedWords, session 81), read as one phrase; "(m/w/d)" is one box,
    // on one line: Firefox would break it after a slash.
    const h1 = html.slice(html.indexOf("<h1 "), html.indexOf("</h1>"));
    expect(h1).toContain('data-motion="enter-words"');
    expect(h1).toContain('aria-label="Schreiner (m/w/d)"');
    expect(h1).toContain('class="words-sized"');
    expect(h1).toMatch(
      /<span class="word word-end" style="--em:[\d.]+"><span style="--word:1">\(m\/w\/d\)<\/span><\/span>/,
    );
    expect(html).toContain('aria-labelledby="stelle-titel"');
    expect(html).toContain("Du hast deine Ausbildung abgeschlossen?");
    for (const [label, value] of [
      ["Art der Stelle", "Vollzeit"],
      ["Start", "ab sofort"],
      ["Arbeitszeit", "Mo–Do 7:00–16:30, Fr 7:00–12:00"],
      ["Lohn", "19–23 € pro Stunde"],
    ]) {
      expect(html).toMatch(
        new RegExp(
          `<dt [^>]*>${label}</dt><dd [^>]*>${value}<span aria-hidden="true" class="mass-line`,
        ),
      );
    }
    // Hands marking a board beside it (photo 3, by block), first.
    expect(photosOf(html)).toEqual([3]);
    expect(html).toContain('fetchPriority="high"');
  });

  it("shows the text of an apprenticeship instead of figures", () => {
    const html = render(
      <JobIntro
        {...props}
        employmentType="apprenticeship"
        pay={apprenticeship}
      />,
    );

    expect(html).toMatch(/<dd [^>]*>Ausbildung<span aria-hidden/);
    expect(html).toContain(
      "1. Jahr 900 €, 2. Jahr 1.000 €, 3. Jahr 1.100 € im Monat",
    );
  });

  it("leaves out the pay row when there is nothing to show", () => {
    const html = render(
      <JobIntro {...props} pay={{ text: null, salary: null }} />,
    );

    expect(html).not.toContain("Lohn");
    expect(count(html, /<dt /g)).toBe(3);
  });

  it("is in English on /en", () => {
    const html = render(<JobIntro {...props} />, "en");

    expect(html).toMatch(
      /<dt [^>]*>Type of job<\/dt><dd [^>]*>Full-time<span aria-hidden/,
    );
    expect(html).toMatch(
      /<dt [^>]*>Pay<\/dt><dd [^>]*>€19–23 per hour<span aria-hidden/,
    );
  });
});

describe("JobDetails", () => {
  it("is on paper with the three lists under h3 headings", () => {
    const html = render(
      <JobDetails
        tasks={items("Küchen fertigen")}
        requirements={items("Führerschein Klasse B")}
        benefits={items("Eigenes Fahrzeug", "Freitags um 12 Uhr Schluss")}
      />,
    );

    expect(tagWithId(html, "details-titel")).toMatch(/^<h2 /);
    expect(html).not.toContain("bg-moos");
    for (const title of [
      "Deine Aufgaben",
      "Was du mitbringst",
      "Was wir bieten",
    ]) {
      expect(html).toMatch(
        new RegExp(
          `>${title}<span aria-hidden="true" class="mass-line[^>]*></span></h3>`,
        ),
      );
    }
    expect(count(html, /<li /g)).toBe(4);
  });

  it("leaves out an empty list, and the band when all are empty", () => {
    const html = render(
      <JobDetails
        tasks={items("Küchen fertigen")}
        requirements={[]}
        benefits={[]}
      />,
    );

    expect(html).toContain("Deine Aufgaben");
    expect(html).not.toContain("Was du mitbringst");
    expect(
      render(<JobDetails tasks={[]} requirements={[]} benefits={[]} />),
    ).toBe("");
  });
});

describe("AboutIntro", () => {
  it("is the h1 from Payload, the story and the mark Meisterbetrieb", () => {
    const html = render(
      <AboutIntro
        title="Familienbetrieb seit 1989"
        story={[
          "Georg Tannrieder hat die Werkstatt 1989 gegründet.",
          "Wir arbeiten im Umkreis von 40 km.",
        ]}
      />,
    );

    expect(tagWithId(html, "ueber-uns-titel")).toMatch(/^<h1 /);
    expect(html).toContain('aria-labelledby="ueber-uns-titel"');
    expect(headingOf(html, "ueber-uns-titel")).toBe(
      "Familienbetrieb seit 1989",
    );
    expect(html).toContain(
      "Georg Tannrieder hat die Werkstatt 1989 gegründet.",
    );
    expect(html).toContain("Wir arbeiten im Umkreis von 40 km.");
    expect(html).toMatch(
      /<p [^>]*>Meisterbetrieb<span aria-hidden="true" class="mass-line/,
    );
  });

  it("is in English on /en", () => {
    const html = render(
      <AboutIntro
        title="Family business since 1989"
        story={["Founded in 1989."]}
      />,
      "en",
    );

    expect(html).toContain("Master craftsman&#x27;s workshop");
    expect(altsOf(html)).toEqual([en.Photos["02"]]);
  });

  it("shows the workbench at the window beside the story, first (photo 2, by block)", () => {
    const html = render(
      <AboutIntro
        title="Familienbetrieb seit 1989"
        story={["Gegründet 1989."]}
      />,
    );

    expect(foreignImagesOf(html)).toEqual([]);
    expect(photosOf(html)).toEqual([2]);
    expect(altsOf(html)).toEqual([de.Photos["02"]]);
    expect(html).toContain('fetchPriority="high"');
  });
});

describe("AboutPrinciples", () => {
  const principles = [
    { id: "1", title: "Aus einer Werkstatt", text: "Alles entsteht bei uns." },
    { id: "2", title: "Ein Team", text: "Wer baut, montiert auch." },
    { id: "3", title: "Feste Termine", text: "Was wir zusagen, halten wir." },
  ];
  const html = render(<AboutPrinciples principles={principles} />);

  it("is the dark band of the workshop named by its h2, a heading and text per principle", () => {
    expect(tagWithId(html, "grundsaetze-titel")).toMatch(/^<h2 /);
    expect(headingOf(html, "grundsaetze-titel")).toBe("So arbeiten wir");
    expect(html).toMatch(/^<section [^>]*class="[^"]*bg-nacht/);
    // The workshop across the window (photo 19, by block).
    expect(photosOf(html)).toEqual([19]);
    expect(count(html, /<h3 /g)).toBe(3);
    expect(html).toContain("Was wir zusagen, halten wir.");
  });

  it("has no numbers: the principles have no order", () => {
    expect(html).not.toContain("<ol");
    expect(html).not.toMatch(/>[1-3]</);
  });

  it("is in English on /en, and the workshop alone without principles", () => {
    expect(
      headingOf(
        render(<AboutPrinciples principles={principles} />, "en"),
        "grundsaetze-titel",
      ),
    ).toBe("How we work");
    const empty = render(<AboutPrinciples principles={[]} />);
    expect(photosOf(empty)).toEqual([19]);
    expect(empty).not.toContain("<li");
    // Named for what it shows, not for principles it has not.
    expect(headingOf(empty, "grundsaetze-titel")).toBe("Unsere Werkstatt");
  });
});

describe("TeamList", () => {
  const team: TeamMember[] = [
    {
      id: 1,
      name: "Johannes Tannrieder",
      role: "Schreinermeister, Inhaber",
      since: 2003,
    },
    {
      id: 2,
      name: "Georg Tannrieder",
      role: "Gründer, im Ruhestand",
      since: 1989,
    },
  ];

  it("lists name, role and the year, without photos", () => {
    const html = render(<TeamList team={team} />);

    expect(tagWithId(html, "team-titel")).toMatch(/^<h2 /);
    expect(html).toContain('aria-labelledby="team-titel"');
    expect(headingOf(html, "team-titel")).toBe("Das Team");
    expect(html).toMatch(
      /<dt [^>]*>Johannes Tannrieder<\/dt><dd>Schreinermeister, Inhaber<\/dd><dd [^>]*>seit 2003<\/dd>/,
    );
    expect(html).toContain("seit 1989");
    expect(count(html, /<dt /g)).toBe(2);
    expect(html).not.toContain("<img");
  });

  it("leads to the open jobs from its head, where the band at the foot of the page did until session 79", () => {
    const html = render(<TeamList team={team} />);
    expect(html).toMatch(
      /href="\/karriere"[^>]*><span class="link-line">Offene Stellen ansehen</,
    );
    expect(html.indexOf('href="/karriere"')).toBeLessThan(
      html.indexOf("Johannes Tannrieder"),
    );
    expect(render(<TeamList team={team} />, "en")).toMatch(
      /><span class="link-line">See open positions</,
    );
  });

  it("writes the year in English on /en and without a thousands separator", () => {
    const html = render(<TeamList team={team} />, "en");

    expect(headingOf(html, "team-titel")).toBe("The team");
    expect(html).toContain("since 2003");
    expect(html).not.toContain("2.003");
  });

  it("is not there without people", () => {
    expect(render(<TeamList team={[]} />)).toBe("");
  });
});
