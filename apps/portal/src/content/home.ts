/**
 * The placeholder at `/`, behind the login, until the app shell exists (S6 in docs/specs/admin-app.md).
 * Its dialog is the one the smoke opens to check the CSP with an open dialog.
 */
export const homePage = {
  eyebrow: "Portal",
  title: "Hier entsteht das Portal.",
  lead: "Abrechnung und Rechnungen folgen Schritt für Schritt.",
  actions: {
    status: "Stand anzeigen",
    logout: "Abmelden",
  },
  statusDialog: {
    title: "Im Aufbau",
    body: "Die Anmeldung steht. Als Nächstes kommen die Navigation und die Abrechnung.",
    close: "Schließen",
  },
};
