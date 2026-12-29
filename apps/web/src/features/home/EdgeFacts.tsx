import { serviceColorVar } from "@/lib/service-color";
import { PARALLEL_EDGES } from "./data";

/** The two observed edges of the parallel trace as a table. No links: the app's own edge table needs a signed-in area. */
export function EdgeFacts({ className = "" }: { className?: string }) {
  return (
    <table className={`data ${className}`}>
      <caption>Edges observed in the parallel demo trace</caption>
      <thead><tr><th scope="col">Caller</th><th scope="col">Callee</th><th scope="col" className="num">Parent-child pairs</th></tr></thead>
      <tbody>
        {PARALLEL_EDGES.map((e) => (
          <tr key={e.target}><td className="font-semibold" style={{ color: serviceColorVar(e.source) }}>{e.source}</td><td className="font-semibold" style={{ color: serviceColorVar(e.target) }}>{e.target}</td><td className="num">{e.pairs}</td></tr>
        ))}
      </tbody>
    </table>
  );
}
