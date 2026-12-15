/** The 404 page. */
export const notFoundPage = {
  metadata: {
    title: "Seite nicht gefunden",
  },
  eyebrow: "Fehler 404",
  title: "Seite nicht gefunden.",
  lead: "Diese Seite gibt es nicht.",
  actions: {
    home: "Zur Startseite",
  },
};

/** The error page; `global-error.tsx` also names its tab after the eyebrow. */
export const errorPage = {
  eyebrow: "Ein Fehler ist aufgetreten",
  title: "Da ist etwas schiefgelaufen.",
  lead: "Bitte versuch es noch einmal.",
  actions: {
    retry: "Nochmal versuchen",
    home: "Zur Startseite",
  },
};
