// The PDF of one document tree (spec `docs/specs/documents.md`, A3b), typeset with the print kit. `src/pdf.ts`
// compiles it from the package directory:
//
//   typst compile --root . --font-path node_modules/@skillsite/print-kit/fonts --ignore-system-fonts \
//     --pdf-standard a-2a,ua-1 --input doc=/dist/typst/<slug>.json typst/document.typ <slug>.pdf
//
// The input (`src/pdf.ts`, `typstInput`) is `{ document, letterhead }`: the tree as the build writes it, and the
// brand and provider data the letterhead prints (E-12).
#import "/node_modules/@skillsite/print-kit/lib.typ": letterhead
#import "nodes.typ": render

#assert("doc" in sys.inputs, message: "documents: pass the input JSON as --input doc=/<path inside the root>")
#let input = json(sys.inputs.doc)
#let tree = input.document
#let meta = tree.meta
#let print = input.letterhead

// The title without its soft hyphens (U+00AD): they help a phone break the web's h1, while the PDF's title
// breaks at its spaces, and the metadata, the bookmarks and the head of the following pages want the plain words.
#let title = meta.title.replace("\u{ad}", "")

// The effective date, as the PDF's date: the same bytes on every build of one version.
#let (year, month, day) = meta.effectiveDate.split("-").map(int)

#show: letterhead.with(
  brand: print.brand,
  tagline: print.tagline,
  domain: print.domain,
  title: title,
  eyebrow: meta.at("badge", default: none),
  lead: meta.at("lead", default: none),
  date-label: meta.effectiveDateLabel,
  labels: (page: tree.labels.page, date: tree.labels.effectiveDate),
  author: print.author,
  date: datetime(year: year, month: month, day: day),
  lang: "de",
  region: "DE",
)

#for block in tree.body {
  render(block, (site: "https://" + print.domain, level: 2))
}
