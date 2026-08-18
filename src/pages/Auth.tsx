import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { HOSPITALS, isAdminEmail } from "@/lib/admin";

export default function Auth() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [facilityName, setFacilityName] = useState("");
  const [subCounty, setSubCounty] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        const adminUser = isAdminEmail(data.session.user.email);
        navigate(adminUser ? "/dashboard" : "/survey", { replace: true });
      }
    });
  }, [navigate]);

  const availableFacilities = HOSPITALS;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();

      if (mode === "signup") {
        if (isAdminEmail(normalizedEmail)) {
          toast.error("This email is reserved for the administrator. Please sign in instead.");
          return;
        }




        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { emailRedirectTo: `${window.location.origin}/survey` },
        });
        if (error) throw error;

        const userId = data.user?.id;
        if (!userId || !data.session) {
          throw new Error("Your account was created but could not be signed in. Please use the sign-in form.");
        }

        const { error: profileError } = await supabase.from("profiles").insert({
          id: userId,
          facility_name: facilityName,
          sub_county: subCounty.trim() || null,
          role: "facility",
          email: normalizedEmail,
        });

        if (profileError) {
          await supabase.auth.signOut();
          throw new Error("Your account was created, but the facility profile could not be saved. Please sign in and try again.");
        }

        toast.success(`Welcome, ${facilityName}. Starting your assessment…`);
        navigate("/survey", { replace: true });
      } else {
        const { data: signInData, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) {
          if (error.message.toLowerCase().includes("invalid login credentials")) {
            throw new Error("The email or password is incorrect. Please check both and try again.");
          }
          throw error;
        }
        toast.success("Welcome back");

        if (isAdminEmail(signInData.user?.email)) {
          navigate("/dashboard", { replace: true });
          return;
        }
        const { data: existing } = await supabase.from("assessments").select("id").limit(1);
        navigate(existing && existing.length > 0 ? "/dashboard" : "/survey", { replace: true });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-gradient-to-b from-accent/40 to-background px-4 py-10">
      <Card className="w-full max-w-md p-6">
        <div className="mb-6 flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-primary" />
          <h1 className="text-xl font-semibold">{mode === "signup" ? "Register your facility" : "Sign in"}</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <>
              <div>
                <Label htmlFor="facility">Facility Name</Label>
                <select
                  id="facility"
                  required
                  value={facilityName}
                  onChange={(e) => setFacilityName(e.target.value)}
                  className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Select a facility</option>
                  {availableFacilities.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
                {availableFacilities.length === 0 && (
                  <p className="mt-1 text-xs text-destructive">
                    All facilities are registered. Please sign in instead.
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="sub">Sub-County</Label>
                <Input id="sub" value={subCounty} onChange={(e) => setSubCounty(e.target.value)} placeholder="e.g. Westlands" />
              </div>
            </>
          )}
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <Button type="submit" className="w-full" disabled={loading || (mode === "signup" && availableFacilities.length === 0)}>
            {loading ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          {mode === "signup" ? "Already have an account?" : "New facility?"}{" "}
          <button className="font-medium text-primary hover:underline" onClick={() => setMode(mode === "signup" ? "signin" : "signup")}>
            {mode === "signup" ? "Sign in" : "Create one"}
          </button>
        </p>
      </Card>
    </main>
  );
}
