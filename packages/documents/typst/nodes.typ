// The Typst renderer of the document trees (spec `docs/specs/documents.md`, E-04): one function per node type of
// the registry in `src/schema/nodes.ts`, each drawing its node with the print kit. `render` dispatches on a node's
// `type` and fails on a type that has no function here; `src/walker.test.ts` keeps `nodes` equal to the registry.
//
// Text reaches Typst only as JSON strings and is set as it stands: nothing here parses it as markup.
//
// Every function takes the node, the render context and `render` itself, for the node's children. The context:
// - `site`: the https origin a `route` link resolves against ("https://example.org").
// - `level`: the heading level of the next title, 2 at the top of the body; a section or subsection sets its
//   children one level deeper, so a subsection is an h3 inside a section and an h2 in a body without sections.
#import "/node_modules/@skillsite/print-kit/lib.typ": eyebrow, field, form, note, panel, signature

// Block children in order; `first` styles the first one. The block right before a form, its introduction, stays on
// the page of the form: the form never breaks (the kit's `form`), and its introduction does not end the page before
// it alone.
#let blocks(children, ctx, render, first: body => body) = {
  children
    .enumerate()
    .map(((index, child)) => {
      let body = render(child, ctx)
      if index == 0 { body = first(body) }
      let next = children.at(index + 1, default: none)
      if next != none and next.type == "form" { block(sticky: true, body) } else { body }
    })
    .join()
}

// Inline children in order.
#let inlines(children, ctx, render) = children.map(child => render(child, ctx)).join()

// The context of a titled container's children: one heading level deeper.
#let deeper(ctx) = ctx + (level: ctx.level + 1)

// A detail list's content: its title in bold, then its items as a list.
#let detail-list-body(node, ctx, render) = {
  block(below: 2mm, strong(node.title))
  list(..node.items.map(item => inlines(item, ctx, render)))
}

// The gap between the detail lists of a grid, and the number of lists side by side.
#let detail-gap = 4mm
#let detail-columns = 2

#let nodes = (
  // A section: its heading (the number is part of it), with the section id as its label for anchor links.
  section: (node, ctx, render) => {
    [#heading(level: ctx.level, node.heading)#label(node.id)]
    blocks(node.children, deeper(ctx), render)
  },
  subsection: (node, ctx, render) => {
    heading(level: ctx.level, node.title)
    blocks(node.children, deeper(ctx), render)
  },
  // A group: its title in spaced capitals, which stays with the group's first block. A heading that opens the group
  // sits as close below the title as the title block's heading below its eyebrow, so the title reads as its label.
  group: (node, ctx, render) => {
    {
      set block(above: 7mm)
      eyebrow(node.title)
    }
    let opening(body) = {
      show heading: set block(above: 3mm)
      body
    }
    blocks(node.children, ctx, render, first: opening)
  },
  paragraph: (node, ctx, render) => {
    set text(weight: 500) if node.weight == "medium"
    par(inlines(node.children, ctx, render))
  },
  list: (node, ctx, render) => list(..node.items.map(item => inlines(item, ctx, render))),
  legalBasis: (node, ctx, render) => note(label: node.label, inlines(node.children, ctx, render)),
  providerLink: (node, ctx, render) => par(link(node.href, node.text)),
  linkList: (node, ctx, render) => list(..node.links.map(item => render(item, ctx))),
  // The detail lists side by side; the boxes of one row share the height of the tallest.
  detailGrid: (node, ctx, render) => layout(size => {
    let width = (size.width - detail-gap * (detail-columns - 1)) / detail-columns
    let rows = node.children.chunks(detail-columns).map(row => {
      let bodies = row.map(child => detail-list-body(child, ctx, render))
      let heights = bodies.map(body => measure(width: width, note(body)).height)
      let tallest = calc.max(..heights)
      bodies.zip(heights).map(((body, height)) => note(body + v(tallest - height)))
    })
    grid(
      columns: (1fr,) * detail-columns,
      column-gutter: detail-gap,
      row-gutter: detail-gap,
      ..rows.flatten(),
    )
  }),
  detailList: (node, ctx, render) => note(detail-list-body(node, ctx, render)),
  // An entry, such as a hosting provider: its blocks, set apart from the next entry.
  entry: (node, ctx, render) => block(width: 100%, above: 5mm, below: 5mm, blocks(node.children, ctx, render)),
  // The provider's postal address, one line each, with the room below it that the web leaves above the next paragraph.
  contactAddress: (node, ctx, render) => block(below: 6mm, par(node.lines.join(linebreak()))),
  // The panel: it may break between its parts, such as the three parts of the statutory notice, but never inside one.
  panel: (node, ctx, render) => panel(
    node.children.map(child => block(width: 100%, breakable: false, render(child, ctx))).join(),
  ),
  // A form: its lines in source order, and its note (the last line, if any) in small print below.
  form: (node, ctx, render) => {
    let footnote = node.children.find(item => item.type == "formNote")
    form(
      note: if footnote != none { render(footnote, ctx) },
      node.children.filter(item => item.type != "formNote").map(item => render(item, ctx)).join(),
    )
  },
  formLine: (node, ctx, render) => par(node.text),
  field: (node, ctx, render) => field(node.label),
  signature: (node, ctx, render) => signature(node.label),
  formNote: (node, ctx, render) => node.text,
  text: (node, ctx, render) => node.value,
  "break": (node, ctx, render) => linebreak(),
  // A link: a route resolves against the site, an anchor goes to its section's label, a phone number drops its
  // spaces (a tel: URI has none); mailto: and https: links stay as they are.
  link: (node, ctx, render) => {
    let target = if node.kind == "route" {
      ctx.site + node.href
    } else if node.kind == "anchor" {
      label(node.href.slice(1))
    } else if node.kind == "tel" {
      node.href.replace(" ", "")
    } else {
      node.href
    }
    link(target, node.text)
  },
)

// Draws one node of a tree; a type without a function fails the build.
#let render(node, ctx) = {
  let draw = nodes.at(node.type, default: none)
  if draw == none {
    panic("documents: the node type \"" + node.type + "\" has no Typst function in typst/nodes.typ")
  }
  draw(node, ctx, render)
}
