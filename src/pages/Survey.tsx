import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { COMPONENTS, riskLevel } from "@/lib/assessment";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { CheckCircle2 } from "lucide-react";
import { isAdminEmail } from "@/lib/admin";

export default function Survey() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [profile, setProfile] = useState<{ facility_name: string; sub_county: string | null } | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;

      if (isAdminEmail(data.user.email)) {
        toast.info("The Data Commissioner views the dashboard only.");
        navigate("/dashboard", { replace: true });
        return;
      }

      const { data: p, error } = await supabase
        .from("profiles")
        .select("facility_name, sub_county")
        .eq("id", data.user.id)
        .maybeSingle();

      

      if (error || !p) {
        toast.error("We couldn't find your facility profile. Please register again.");
        navigate("/auth", { replace: true });
        return;
      }
      setProfile(p);
    });
  }, [navigate]);


  const component = COMPONENTS[step];
  const totalSteps = COMPONENTS.length;

  const componentComplete = useMemo(
    () => component.questions.every((q) => answers[q.id] !== undefined),
    [component, answers],
  );

  const runningTotal = useMemo(
    () =>
      COMPONENTS.reduce(
        (sum, c) => sum + c.questions.reduce((s, q) => s + (answers[q.id] ?? 0), 0),
        0,
      ),
    [answers],
  );

  function setAnswer(qid: string, val: number) {
    setAnswers((a) => ({ ...a, [qid]: val }));
  }

  async function submit() {
    if (!profile) return;
    setSubmitting(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Not signed in");

      const scores: Record<string, number> = {};
      for (const c of COMPONENTS) {
        scores[c.column] = c.questions.reduce((s, q) => s + (answers[q.id] ?? 0), 0);
      }
      const total = Object.values(scores).reduce((a, b) => a + b, 0);
      const level = riskLevel(total);

      const { error } = await supabase.from("assessments").insert({
        user_id: u.user.id,
        facility_name: profile.facility_name,
        sub_county: profile.sub_county,
        ...scores,
        total_score: total,
        risk_level: level,
        answers,
      });
      if (error) throw error;
      toast.success(`Assessment submitted — ${total}% (${level} Risk)`);
      setTimeout(() => {
  window.location.reload();
}, 100);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  const progressPct = (step / totalSteps) * 100;

  if (!profile) {
    return (
      <main className="flex min-h-screen items-center justify-center p-8">
        <p className="text-muted-foreground">Loading…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <p className="text-sm text-muted-foreground">
          {profile.facility_name} · Component {step + 1} of {totalSteps}
        </p>
        <h1 className="mt-1 text-2xl font-bold">Data Privacy Compliance Assessment</h1>
        <Progress value={progressPct} className="mt-3" />
      </div>

      <Card className="p-6">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">
            {step + 1}. {component.title}
          </h2>
        </div>

        <div className="mt-6 space-y-6">
          {component.questions.map((q, i) => (
            <div key={q.id}>
              <p className="mb-2 text-sm font-medium">
                Q{i + 1}. {q.text}
              </p>
              <div className="flex flex-wrap gap-2">
                {q.options.map((opt) => {
                  const selected = answers[q.id] === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setAnswer(q.id, opt.value)}
                      className={
                        "rounded-md border px-4 py-2 text-sm transition " +
                        (selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card hover:bg-accent")
                      }
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex items-center justify-between border-t border-border pt-4">
          <Button variant="outline" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
            Back
          </Button>
          <p className="text-xs text-muted-foreground">Running total: {runningTotal}/100</p>
          {step < totalSteps - 1 ? (
            <Button disabled={!componentComplete} onClick={() => setStep((s) => s + 1)}>
              Next
            </Button>
          ) : (
            <Button disabled={!componentComplete || submitting} onClick={submit}>
              <CheckCircle2 className="mr-2 h-4 w-4" />
              {submitting ? "Submitting…" : "Submit assessment"}
            </Button>
          )}
        </div>
      </Card>
    </main>
  );
}
