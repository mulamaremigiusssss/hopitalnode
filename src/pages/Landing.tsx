import { Link } from "react-router-dom";
import { ShieldCheck, BarChart3, ClipboardCheck, Network } from "lucide-react";

export default function Landing() {
  return (
    <main>
      <section className="border-b border-border bg-gradient-to-b from-accent/40 to-background">
        <div className="mx-auto max-w-7xl px-4 py-20 text-center">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Distributed Compliance Assessment System
          </div>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Data Privacy Risk Mitigation Framework for Healthcare Facilities in Kenya..
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
            DDPCAS lets each hospital independently assess Data Protection Act compliance against a 10-component framework, then aggregates results into a county-wide risk dashboard.
          </p>
         
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: ClipboardCheck, title: "10-Component Survey", desc: "Risk identification, governance, safeguards & more — weighted to 100%." },
            { icon: BarChart3, title: "Interactive Dashboard", desc: "Compliance scores, risk heat maps and component-level analytics." },
            { icon: Network, title: "Distributed Nodes", desc: "Each hospital scores locally; only metadata reaches the central server." },
            { icon: ShieldCheck, title: "Risk Classification", desc: "Automatic Low / Moderate / High / Critical labeling per facility." },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-xl border border-border bg-card p-5">
              <Icon className="h-6 w-6 text-primary" />
              <h3 className="mt-3 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
