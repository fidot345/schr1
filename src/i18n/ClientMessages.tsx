import {
  type Messages,
  NextIntlClientProvider,
  useLocale,
  useMessages,
  useTimeZone,
} from "next-intl";
import type { ReactNode } from "react";

type Namespace = keyof Messages;

/**
 * What the client components of the page shell read: the language switch,
 * the phone's action bar and the phone menu (its button and its dialog).
 */
export const SHELL_MESSAGES = [
  "Header",
  "LocaleSwitcher",
  "MobileActionBar",
] as const satisfies readonly Namespace[];

/**
 * What a form reads besides its own namespace: the parts all forms share
 * (fields, the summary of errors, the stepper, the failed sending).
 */
export const FORM_MESSAGES = ["Form"] as const satisfies readonly Namespace[];

type ClientMessagesProps = {
  /** The namespaces of messages/*.json the client components inside read. */
  namespaces: readonly Namespace[];
  children: ReactNode;
};

/**
 * Hands the client components inside only the messages they read. next-intl
 * would give them all of messages/*.json, and with it write all of it into
 * the HTML of every page: 7 KB gzip (session 75). Server components read
 * their texts on the server and need nothing here. A client component that
 * reads a namespace not listed for it shows the key and reports
 * MISSING_MESSAGE: name its namespace where it is rendered.
 *
 * A server component (no async: it uses hooks). An inner one replaces the
 * messages of the outer one for what is inside it.
 */
export function ClientMessages({ namespaces, children }: ClientMessagesProps) {
  const all = useMessages();
  const locale = useLocale();
  const timeZone = useTimeZone();
  const messages = Object.fromEntries(
    namespaces.map((namespace) => [namespace, all[namespace]]),
  );

  return (
    <NextIntlClientProvider
      locale={locale}
      timeZone={timeZone}
      messages={messages}
    >
      {children}
    </NextIntlClientProvider>
  );
}
