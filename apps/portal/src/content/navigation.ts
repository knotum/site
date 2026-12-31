/** The admin's side navigation (docs/specs/admin-app.md, S6): the landmark, the brand block and one label per entry. */
export const navigation = {
  label: "Hauptnavigation",
  brand: { name: "Knotum", tagline: "Admin" },
  entries: {
    today: "Heute",
    calendar: "Kalender",
    students: "Schüler",
    registrations: "Anmeldungen",
    billing: "Abrechnen",
    invoices: "Rechnungen",
    subjects: "Fächer",
    overview: "Übersicht",
  },
  /** The footer's line under the entries: the last calendar import, `{time}` in Berlin time, with the date when not today. */
  synced: "Abgeglichen {time}",
  logout: "Abmelden",
} as const;
