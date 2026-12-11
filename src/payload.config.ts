import path from "node:path";
import { fileURLToPath } from "node:url";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { de } from "@payloadcms/translations/languages/de";
import { buildConfig } from "payload";
import { Jobs } from "./collections/Jobs";
import { Projects } from "./collections/Projects";
import { Services } from "./collections/Services";
import { Team } from "./collections/Team";
import { Testimonials } from "./collections/Testimonials";
import { Users } from "./collections/Users";
import { HomePage } from "./globals/HomePage";
import { SiteSettings } from "./globals/SiteSettings";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

export default buildConfig({
  admin: {
    user: Users.slug,
    // Payload's default, gravatar, would load each user's picture from
    // www.gravatar.com: another host, which the Content-Security-Policy of
    // next.config.ts blocks. The built-in icon comes from our own domain.
    avatar: "default",
    components: {
      graphics: {
        Logo: "/components/admin/AdminGraphics#AdminLogo",
        Icon: "/components/admin/AdminGraphics#AdminIcon",
      },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  // No Media collection: the pictures are drawn in code (AGENTS.md rule 5),
  // so nothing is uploaded and no file storage is needed.
  collections: [Services, Projects, Jobs, Team, Testimonials, Users],
  globals: [HomePage, SiteSettings],
  i18n: {
    supportedLanguages: { de },
    fallbackLanguage: "de",
  },
  localization: {
    locales: [
      { code: "de", label: "Deutsch" },
      { code: "en", label: "English" },
    ],
    defaultLocale: "de",
    fallback: true,
  },
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || "",
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI || "",
    },
  }),
});
