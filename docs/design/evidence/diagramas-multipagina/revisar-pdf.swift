import PDFKit
import AppKit
let args = CommandLine.arguments
let url = URL(fileURLWithPath: args[1])
let outDir = args[2]
guard let doc = PDFDocument(url: url) else { print("NO SE PUDO ABRIR"); exit(1) }
print("páginas: \(doc.pageCount)")
var outline = [String]()
if let root = doc.outlineRoot { for i in 0..<root.numberOfChildren { if let c = root.child(at: i) { outline.append("\(c.label ?? "") -> p\((c.destination?.page).map { doc.index(for: $0) + 1 } ?? -1)") } } }
print("marcadores: \(outline)")
for i in 0..<doc.pageCount {
  let page = doc.page(at: i)!
  var links = [String]()
  for a in page.annotations where a.type == "Link" {
    if let d = a.destination, let p = d.page { links.append("p\(doc.index(for: p) + 1)") } else { links.append("SIN-DESTINO") }
  }
  print("página \(i + 1): enlaces → \(links)")
  let box = page.bounds(for: .mediaBox)
  let scale: CGFloat = 1.6
  let img = NSImage(size: NSSize(width: box.width * scale, height: box.height * scale))
  img.lockFocus()
  NSColor.white.set(); NSRect(origin: .zero, size: img.size).fill()
  let ctx = NSGraphicsContext.current!.cgContext
  ctx.scaleBy(x: scale, y: scale)
  page.draw(with: .mediaBox, to: ctx)
  img.unlockFocus()
  let rep = NSBitmapImageRep(data: img.tiffRepresentation!)!
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "\(outDir)/pdf-p\(i + 1).png"))
}
