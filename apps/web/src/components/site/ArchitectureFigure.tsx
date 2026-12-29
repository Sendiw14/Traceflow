/** The data path as one drawing (redesign spec §6.6), on `/` and `/docs/architecture`. Real text; it turns from vertical to horizontal when its container is wide enough. */
const NODES = [
  { name: "Your services", note: "export spans", link: "OTLP/HTTP" },
  { name: "Collector", note: "removes common secret-bearing attributes", link: "OTLP/HTTP" },
  { name: "Receiver", note: "Go, binary Protobuf traces only", link: "writes" },
  { name: "PostgreSQL", note: "spans, unique by trace and span ID", link: "reads" },
  { name: "Query API", note: "Go, private network", link: "REST" },
  { name: "Web app", note: "Next.js, the only thing a browser reaches", link: "HTTP" },
  { name: "Your browser", note: "talks only to the web app", link: "" },
];

export function ArchitectureFigure({ className = "" }: { className?: string }) {
  return (
    <figure className={`@container m-0 ${className}`} data-testid="architecture.figure">
      <ol className="relative m-0 flex list-none flex-col p-0 @4xl:flex-row">
        {NODES.map((n, i) => {
          const last = i === NODES.length - 1, edge = i === NODES.length - 2;
          return (
            <li key={n.name} className={`relative flex min-w-0 pl-9 @4xl:block @4xl:pl-0 @4xl:pt-12 ${last ? "@4xl:flex-[0.8]" : edge ? "pb-24 @4xl:flex-[1.45] @4xl:pb-0" : "pb-12 @4xl:flex-1 @4xl:pb-0"}`}>
              {!last && <span aria-hidden="true" className="tf-mark absolute bottom-0 left-[9px] top-2 w-0.5 bg-ink @4xl:bottom-auto @4xl:left-2 @4xl:right-0 @4xl:top-[27px] @4xl:h-0.5 @4xl:w-auto" />}
              <span aria-hidden="true" className={`absolute left-0 top-0.5 h-5 w-5 border-2 border-ink @4xl:top-[18px] ${last ? "bg-paper" : "tf-mark bg-ink"}`} />
              <div className="min-w-0 @4xl:pr-5">
                <p className="m-0 text-lg font-bold leading-tight">{n.name}</p>
                <p className="m-0 mt-1 text-sm leading-snug text-ink-2">{n.note}</p>
              </div>
              {n.link && <span className={`absolute left-9 text-[13px] font-medium text-ink-3 @4xl:left-8 @4xl:top-0 ${edge ? "bottom-[68px]" : "bottom-3"} @4xl:bottom-auto`}>{n.link}</span>}
              {edge && (
                <span className="absolute bottom-7 left-0 right-0 border-t-[6px] border-ink pl-9 pt-1 text-[13px] font-semibold leading-tight @4xl:-bottom-6 @4xl:left-auto @4xl:right-6 @4xl:top-0 @4xl:w-0 @4xl:border-l-[6px] @4xl:border-t-0 @4xl:p-0">
                  <span className="@4xl:sr-only">Browser boundary</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <figcaption className="mt-8 text-sm text-ink-3">The heavy line is the browser boundary. A browser reaches the web app and nothing behind it.</figcaption>
    </figure>
  );
}
