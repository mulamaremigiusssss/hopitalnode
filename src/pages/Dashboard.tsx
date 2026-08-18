import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { COMPONENTS } from "@/lib/assessment";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  Cell,
} from "recharts";
import { AlertTriangle, TrendingUp, Building2, Activity, ArrowLeft } from "lucide-react";
import { isAdminEmail } from "@/lib/admin";


type Assessment = {
  id: string;
  user_id: string;
  facility_name: string;
  sub_county: string | null;
  total_score: number;
  risk_level: string;
  created_at: string;
} & Record<string, number | string | null>;

type Profile = {
  facility_name: string;
  role: string | null;
};

const RISK_COLORS: Record<string, string> = {
  Low: "oklch(0.65 0.16 155)",
  Moderate: "oklch(0.78 0.15 85)",
  High: "oklch(0.68 0.18 45)",
  Critical: "oklch(0.58 0.22 27)",
};

export default function Dashboard() {
  const [rows, setRows] = useState<Assessment[] | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [emailsByUser, setEmailsByUser] = useState<Record<string, string>>({});
  const [authReady, setAuthReady] = useState(false);
  const [selectedFacility, setSelectedFacility] = useState<Assessment | null>(null);

  function openFacility(r: Assessment) {
    setSelectedFacility(r);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeFacility() {
    setSelectedFacility(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

 const [assessed, setAssessed] = useState(false);

useEffect(() => {
  async function load() {
    const { data: u } = await supabase.auth.getUser();

    const id = u.user?.id ?? null;

    setUserId(id);
    setUserEmail(u.user?.email ?? null);

    if (id) {
      const { data: p } = await supabase
        .from("profiles")
        .select("facility_name, role")
        .eq("id", id)
        .maybeSingle();

      setProfile(p ?? null);
    }

    const { data } = await supabase
      .from("assessments")
      .select("*")
      .order("created_at", { ascending: false });

    const assessments = (data as Assessment[]) ?? [];

    setRows(assessments);

    const { data: allProfiles } = await supabase
      .from("profiles")
      .select("id, email");
    const emailMap: Record<string, string> = {};
    for (const p of allProfiles ?? []) {
      if (p.email) emailMap[p.id] = p.email;
    }
    setEmailsByUser(emailMap);

    // Check if the logged-in user has an assessment
    const hasAssessment = assessments.some(
      assessment => assessment.user_id === id
    );

    setAssessed(hasAssessment);

    setAuthReady(true);
  }

  load();
}, []);

  const isAdmin = isAdminEmail(userEmail);


  const latestPerFacility = useMemo(() => {
    if (!rows) return [];
    // Group by normalized facility name; keep the most recent assessment per facility
    const map = new Map<string, Assessment>();
    for (const r of rows) {
      const key = (r.facility_name ?? "").trim().toLowerCase();
      const existing = map.get(key);
      if (!existing || new Date(r.created_at).getTime() > new Date(existing.created_at).getTime()) {
        map.set(key, r);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.total_score - a.total_score);
  }, [rows]);

  const myAssessments = useMemo(
    () => (rows ?? []).filter((r) => r.user_id === userId),
    [rows, userId],
  );
  const mine = myAssessments[0];

  const avg = latestPerFacility.length
    ? Math.round(latestPerFacility.reduce((s, r) => s + r.total_score, 0) / latestPerFacility.length)
    : 0;

  const componentAvgs = useMemo(() => {
    if (!latestPerFacility.length) return [];
    return COMPONENTS.map((c) => {
      const avgScore =
        latestPerFacility.reduce((s, r) => s + (Number(r[c.column]) || 0), 0) /
        latestPerFacility.length;
      const pct = Math.round((avgScore / c.max) * 100);
      return { name: c.title, score: pct, fullMark: 100 };
    });
  }, [latestPerFacility]);

  const myRadar = useMemo(() => {
    if (!mine) return [];
    return COMPONENTS.map((c) => ({
      name: c.title.split(" ").slice(0, 2).join(" "),
      score: Math.round(((Number(mine[c.column]) || 0) / c.max) * 100),
      fullMark: 100,
    }));
  }, [mine]);

  // County-wide radar (average across all facilities), used as the admin's
  // summary view when they don't have a personal facility assessment.
  const countyRadar = useMemo(() => {
    if (!latestPerFacility.length) return [];
    return COMPONENTS.map((c) => {
      const avgScore =
        latestPerFacility.reduce((s, r) => s + (Number(r[c.column]) || 0), 0) /
        latestPerFacility.length;
      return {
        name: c.title.split(" ").slice(0, 2).join(" "),
        score: Math.round((avgScore / c.max) * 100),
        fullMark: 100,
      };
    });
  }, [latestPerFacility]);

  // Unified summary record shown in the top "facility/county" card.
  // - Regular user: their own latest assessment.
  // - Admin: their own assessment if they happen to have one, otherwise a
  //   synthetic county-wide summary so the card (and its stats) still render.
  const summary = mine ?? (isAdmin && latestPerFacility.length
    ? {
        facility_name: "County-wide average",
        sub_county: null,
        total_score: avg,
        risk_level:
          avg >= 80 ? "Low" : avg >= 60 ? "Moderate" : avg >= 40 ? "High" : "Critical",
        created_at: latestPerFacility[0]?.created_at ?? new Date().toISOString(),
      }
    : null);

  const summaryRadar = mine ? myRadar : countyRadar;
  const isCountySummary = !mine && isAdmin;

  // Single source of truth for "what percentage does each component show".
  // This is the SAME logic that used to be duplicated inline in the summary
  // progress-bar loop below. Previously the "Component performance" bar chart
  // further down always rendered `componentAvgs` (the all-facility average),
  // even for a regular user viewing their OWN scores in the summary card above
  // — causing the two charts to disagree. Now both read from this one array.
  const componentPerformanceData = useMemo(() => {
    return COMPONENTS.map((c, i) => {
      const pct = mine
        ? Math.round(((Number(mine[c.column]) || 0) / c.max) * 100)
        : (componentAvgs[i]?.score ?? 0);
      const raw = mine ? Number(mine[c.column]) || 0 : null;
      return { name: c.title, score: pct, raw, max: c.max, fullMark: 100 };
    });
  }, [mine, componentAvgs]);

  if (!authReady || rows === null) {
    return (
      <main className="flex min-h-screen items-center justify-center p-8">
        <p className="text-muted-foreground">Loading dashboard…</p>
      </main>
    );
  }
  if (!mine && !isAdmin) {
  return (
    <section className="mt-6 flex justify-center">
      <Card className="max-w-md w-full p-6 text-center shadow-lg border">
        <h2 className="text-xl font-semibold mb-2">
          No Assessment Found
        </h2>

        <p className="text-muted-foreground mb-6">
          You haven't completed any assessments yet. Start your first
          assessment to view your results and track your progress.
        </p>

        <Link to="/survey">
          <Button className="w-full">
            Start Assessment
          </Button>
        </Link>
      </Card>
    </section>
  );
}

  if (selectedFacility && isAdmin) {
    const key = (selectedFacility.facility_name ?? "").trim().toLowerCase();
    return (
      <FacilityDetail
        facility={selectedFacility}
        allAssessmentsForFacility={(rows ?? []).filter(
          (r) => (r.facility_name ?? "").trim().toLowerCase() === key,
        )}
        emailsByUser={emailsByUser}
        onBack={closeFacility}
      />
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 print:max-w-none print:px-6 print:py-4">
      <header className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
  <div>
    <h1 className="text-2xl font-bold">
      {isAdmin
        ? "Data Commissioner — County Compliance Dashboard"
        : profile?.facility_name ?? "Facility"}
    </h1>

    <p className="mt-1 text-sm text-muted-foreground">
      {isAdmin
        ? `Live aggregation across ${latestPerFacility.length} facility node${
            latestPerFacility.length === 1 ? "" : "s"
          }.`
        : "Data Protection Officer (DPO) view — your latest Data Protection Act compliance assessment."}
    </p>
  </div>

  <Button
    onClick={() => window.print()}
    variant="outline"
    className="w-full max-w-[250px] print:hidden"
  >
    Download PDF
  </Button>
</header>

{isAdmin ? (
  <section className="grid gap-4 sm:grid-cols-3">
    <KPI
      icon={Building2}
      label="Facilities assessed"
      value={latestPerFacility?.length ?? 0}
    />

    <KPI
      icon={TrendingUp}
      label="Average compliance"
      value={`${avg}%`}
    />

    <KPI
      icon={Activity}
      label={isCountySummary ? "County average score" : "My latest score"}
      value={summary ? `${summary.total_score}%` : "—"}
      sub={summary ? `${summary.risk_level} risk` : undefined}
    />
  </section>
) : (
  <section className="flex justify-center sm:justify-start">
    <div className="w-full max-w-sm">
      <KPI
        icon={Activity}
        label="My Latest Score"
        value={summary ? `${summary.total_score}%` : "—"}
        sub={summary ? `${summary.risk_level} risk` : undefined}
      />
    </div>
  </section>
)}

      {summary && (
        <Card className="mt-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{summary.facility_name}</h2>
              <p className="text-sm text-muted-foreground">
                {isCountySummary
                  ? `Average across ${latestPerFacility.length} facility node${latestPerFacility.length === 1 ? "" : "s"}`
                  : <>{summary.sub_county ?? "Unspecified sub-county"} · submitted{" "}
                      {new Date(summary.created_at).toLocaleDateString()}</>}
              </p>
            </div>
            <RiskBadge level={summary.risk_level} score={summary.total_score} />
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={summaryRadar}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <Radar
                    name={isCountySummary ? "County average" : "Your facility"}
                    dataKey="score"
                    stroke="var(--color-primary)"
                    fill="var(--color-primary)"
                    fillOpacity={0.4}
                  />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2">
              {componentPerformanceData.map((c) => (
                <div key={c.name}>
                  <div className="flex justify-between text-xs">
                    <span>{c.name}</span>
                    <span className="text-muted-foreground">
                      {c.raw !== null ? `${c.raw}/${c.max} (${c.score}%)` : `${c.score}%`}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded bg-muted">
                    <div
                      className="h-full rounded"
                      style={{
                        width: `${c.score}%`,
                        background: c.score >= 80 ? "var(--success)" : c.score >= 60 ? "var(--warning)" : c.score >= 40 ? "var(--danger)" : "var(--critical)",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}

      <section className="mt-6">
        <Card className="p-6">
          <h3 className="mb-4 font-semibold">
            {isCountySummary ? "Component performance (county average)" : "Component performance"}
          </h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={componentPerformanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={70} />
                <YAxis domain={[0, 100]} />
                <Tooltip formatter={(v) => `${v}%`} />
                <Bar dataKey="score" fill="var(--color-primary)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </section>

      {isAdmin && (
        <Card className="mt-6 p-6">
          <h3 className="mb-4 font-semibold">All facilities</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2">Facility</th>
                  <th>Score</th>
                  <th>Risk</th>
                  <th>Weakest area</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {[...latestPerFacility].sort((a, b) => b.total_score - a.total_score).map((r) => {
                  const weakest = COMPONENTS
                    .map((c) => ({ name: c.title, pct: (Number(r[c.column]) || 0) / c.max }))
                    .sort((a, b) => a.pct - b.pct)[0];
                  return (
                    <tr
                      key={r.id}
                      className="cursor-pointer border-b border-border transition-colors hover:bg-muted/50"
                      onClick={() => openFacility(r)}
                    >
                      <td className="py-2 font-medium text-primary underline-offset-2 hover:underline">
                        {r.facility_name}
                      </td>
                      <td>{r.total_score}%</td>
                      <td><RiskPill level={r.risk_level} /></td>
                      <td className="text-muted-foreground">{weakest?.name}</td>
                      <td className="text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </main>
  );
}

function FacilityDetail({
  facility,
  allAssessmentsForFacility,
  emailsByUser,
  onBack,
}: {
  facility: Assessment;
  allAssessmentsForFacility: Assessment[];
  emailsByUser: Record<string, string>;
  onBack: () => void;
}) {
  const radar = COMPONENTS.map((c) => ({
    name: c.title.split(" ").slice(0, 2).join(" "),
    score: Math.round(((Number(facility[c.column]) || 0) / c.max) * 100),
    fullMark: 100,
  }));

  const barData = COMPONENTS.map((c) => {
    const raw = Number(facility[c.column]) || 0;
    return { name: c.title, score: Math.round((raw / c.max) * 100), raw, max: c.max };
  });

  const historyData = [...allAssessmentsForFacility]
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .map((r) => ({ date: new Date(r.created_at).toLocaleDateString(), score: r.total_score }));

  const weakest = [...barData].sort((a, b) => a.score - b.score).slice(0, 3);
  const strongest = [...barData].sort((a, b) => b.score - a.score).slice(0, 3);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <button
        onClick={onBack}
        className="mb-6 flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to dashboard
      </button>

      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{facility.facility_name}</h1>
          <p className="text-sm text-muted-foreground">
            {facility.sub_county ?? "Unspecified sub-county"} · Last assessed{" "}
            {new Date(facility.created_at).toLocaleDateString()}
          </p>
        </div>
        <RiskBadge level={facility.risk_level} score={facility.total_score} />
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <KPI icon={Activity} label="Overall score" value={`${facility.total_score}%`} sub={`${facility.risk_level} risk`} />
        <KPI icon={TrendingUp} label="Assessments submitted" value={allAssessmentsForFacility.length} />
        <KPI icon={AlertTriangle} label="Weakest component" value={weakest[0]?.name ?? "—"} sub={`${weakest[0]?.score}%`} />
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h3 className="mb-4 font-semibold">Component radar</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radar}>
                <PolarGrid />
                <PolarAngleAxis dataKey="name" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Radar name="Score" dataKey="score" stroke="var(--color-primary)" fill="var(--color-primary)" fillOpacity={0.4} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="mb-4 font-semibold">Component scores</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" domain={[0, 100]} />
                <YAxis dataKey="name" type="category" width={130} tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v) => `${v}%`} />
                <Bar dataKey="score">
                  {barData.map((d, i) => (
                    <Cell key={i} fill={d.score >= 80 ? "oklch(0.65 0.16 155)" : d.score >= 60 ? "oklch(0.78 0.15 85)" : d.score >= 40 ? "oklch(0.68 0.18 45)" : "oklch(0.58 0.22 27)"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="mt-6 p-6">
        <h3 className="mb-4 font-semibold">Detailed component breakdown</h3>
        <div className="space-y-3">
          {COMPONENTS.map((c) => {
            const raw = Number(facility[c.column]) || 0;
            const pct = Math.round((raw / c.max) * 100);
            return (
              <div key={c.key}>
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{c.title}</span>
                  <span className="text-muted-foreground">{raw} / {c.max} &nbsp;·&nbsp; {pct}%</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      background: pct >= 80 ? "var(--success)" : pct >= 60 ? "var(--warning)" : pct >= 40 ? "var(--danger)" : "var(--critical)",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h3 className="mb-3 font-semibold text-green-700 dark:text-green-400">Top performing areas</h3>
          <ul className="space-y-2">
            {strongest.map((s) => (
              <li key={s.name} className="flex items-center justify-between text-sm">
                <span>{s.name}</span>
                <span className="font-semibold text-green-600">{s.score}%</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-6">
          <h3 className="mb-3 font-semibold text-destructive">Areas needing improvement</h3>
          <ul className="space-y-2">
            {weakest.map((w) => (
              <li key={w.name} className="flex items-center justify-between text-sm">
                <span>{w.name}</span>
                <span className="font-semibold text-destructive">{w.score}%</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {historyData.length > 1 && (
        <Card className="mt-6 p-6">
          <h3 className="mb-4 font-semibold">Score history</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={historyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="score" fill="var(--color-primary)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      <Card className="mt-6 p-6">
        <h3 className="mb-4 font-semibold">Assessment history</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="py-2">Date</th>
                <th>Contact email</th>
                <th>Score</th>
                <th>Risk level</th>
              </tr>
            </thead>
            <tbody>
              {[...allAssessmentsForFacility]
                .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                .map((r) => (
                  <tr key={r.id} className="border-b border-border">
                    <td className="py-2">{new Date(r.created_at).toLocaleDateString()}</td>
                    <td className="text-muted-foreground">{emailsByUser[r.user_id] ?? "—"}</td>
                    <td>{r.total_score}%</td>
                    <td><RiskPill level={r.risk_level} /></td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>
    </main>
  );
}

function KPI({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: React.ElementType;
  label: string;
  value: React.ReactNode;
  sub?: string;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Icon className="h-5 w-5 text-muted-foreground" />
          <div>
            <div className="text-sm font-medium">{label}</div>
            {sub && (
              <div className="text-xs text-muted-foreground">
                {sub}
              </div>
            )}
          </div>
        </div>

        <div className="text-2xl font-bold">{value}</div>
      </div>
    </Card>
  );
}

function RiskBadge({ level, score }: { level: string; score: number }) {
  return (
    <div className="rounded-lg border border-border bg-card px-4 py-2 text-right">
      <div className="text-3xl font-bold" style={{ color: RISK_COLORS[level] }}>{score}%</div>
      <div className="text-xs uppercase tracking-wider" style={{ color: RISK_COLORS[level] }}>{level} Risk</div>
    </div>
  );
}

function RiskPill({ level }: { level: string }) {
  return (
    <span className="rounded-full px-2 py-0.5 text-xs font-medium text-white" style={{ background: RISK_COLORS[level] }}>
      {level}
    </span>
  );
}
