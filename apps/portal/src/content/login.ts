/**
 * The login (`/login`) and its messages (docs/specs/admin-app.md, Session, Login). A wrong password, a locked
 * login, a missing scope and an account without the admin role share one message: the API answers the first
 * three with the same code, and the page never tells them apart.
 */
export const loginPage = {
  metadata: {
    title: "Anmelden",
  },
  title: "Anmelden",
  fields: {
    email: "E-Mail",
    password: "Passwort",
  },
  submit: "Anmelden",
  messages: {
    invalidCredentials:
      "Die Anmeldung hat nicht geklappt. Prüf E-Mail und Passwort; nach mehreren Fehlversuchen ist die Anmeldung einige Minuten gesperrt.",
    unavailable: "Die Anmeldung ist gerade nicht verfügbar.",
    failed:
      "Die Anmeldung hat gerade nicht geklappt. Bitte versuch es gleich noch einmal.",
    notConfigured: "Das Portal ist noch nicht eingerichtet.",
    rateLimited:
      "Zu viele Anmeldeversuche. Bitte warte ein paar Minuten und versuch es dann noch einmal.",
  },
};

/** The login messages, by the outcome a server action reports. */
export type LoginMessage = keyof typeof loginPage.messages;
