import { createContext, useContext, type ReactNode } from "react";
import { MESSAGES, type Locale, type Messages } from "../../i18n/messages";

interface LocaleContextValue {
  locale: Locale;
  t: Messages;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: "en",
  t: MESSAGES.en,
});

export function MembershipsLocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  return (
    <LocaleContext.Provider value={{ locale, t: MESSAGES[locale] }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext);
}
