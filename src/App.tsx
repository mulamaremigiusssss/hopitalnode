import { Routes, Route, Link, useNavigate, useLocation, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Toaster } from "@/components/ui/sonner";
import { ShieldCheck, LogOut } from "lucide-react";

import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import Survey from "./pages/Survey";
import Dashboard from "./pages/Dashboard";
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./components/ProtectedRoute";
import { isAdminEmail } from "@/lib/admin";


function SurveyRoute({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [assessed, setAssessed] = useState(false);

  useEffect(() => {
    async function check() {
      const { data: u } = await supabase.auth.getUser();

      if (!u.user) {
        setLoading(false);
        return;
      }

      const { data } = await supabase
        .from("assessments")
        .select("id")
        .eq("user_id", u.user.id)
        .limit(1);

      setAssessed((data?.length ?? 0) > 0);
      setLoading(false);
    }

    check();
  }, []);

  if (loading) return null;

  if (assessed) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}


function Nav() {
  const [email, setEmail] = useState<string | null>(null);
  const [facility, setFacility] = useState<string | null>(null);
  const [assessed, setAssessed] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  async function loadProfile(userId: string | undefined) {
    if (!userId) {
      setFacility(null);
      setAssessed(false);
      return;
    }

    const { data } = await supabase
      .from("profiles")
      .select("facility_name")
      .eq("id", userId)
      .maybeSingle();

    setFacility(data?.facility_name ?? null);

    const { data: assessment } = await supabase
      .from("assessments")
      .select("id")
      .eq("user_id", userId)
      .limit(1);

    setAssessed((assessment?.length ?? 0) > 0);
  }

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;

      setEmail(data.session?.user.email ?? null);
      loadProfile(data.session?.user.id);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(
      (_, session) => {
        setEmail(session?.user.email ?? null);
        loadProfile(session?.user.id);
      }
    );

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function signOut() {
    await supabase.auth.signOut();
    navigate("/auth", { replace: true });
  }

  const linkCls = (path: string) =>
    `rounded px-3 py-1.5 hover:bg-accent ${
      location.pathname === path ? "bg-accent" : ""
    }`;

  const admin = isAdminEmail(email);
  const displayName = admin
    ? "Data Commissioner"
    : facility
      ? `DPO · ${facility}`
      : "";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur print:hidden">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">

        <Link to="/" className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="h-5 w-5 text-primary" />
          <span>DPRMFHF</span>
        </Link>

        <nav className="flex items-center gap-1 text-sm space-x-2">

          {email ? (
            <>
              {displayName && (
                <span className="hidden sm:inline rounded-md bg-accent/60 px-3 py-1.5 text-xs font-medium text-foreground/80">
                  {displayName}
                </span>
              )}
{admin && !assessed && (
              <Link
                to="/dashboard"
                className={linkCls("/dashboard")}
              >
                Dashboard
              </Link>
)}
              {!admin && !assessed && (
                <Link
                  to="/survey"
                  className={linkCls("/survey")}
                >
                  Assessment
                </Link>
              )}
              {!admin && assessed && (
                <button
                  disabled
                  className="rounded px-3 py-1.5 text-xs font-medium text-muted-foreground bg-muted cursor-not-allowed"
                  title="You have already submitted your assessment"
                >
                  Assessment completed ✓
                </button>
              )}

              <button
                onClick={signOut}
                className="ml-2 inline-flex items-center gap-1 rounded px-3 py-1.5 text-muted-foreground hover:bg-accent"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              className="rounded-md bg-primary px-3 py-1.5 font-medium text-primary-foreground"
            >
              Get Started
            </Link>
          )}

        </nav>
      </div>
    </header>
  );
}


export default function App() {
  return (
    <>
      <Nav />

      <Routes>
        <Route path="/" element={<Landing />} />

        <Route path="/auth" element={<Auth />} />

        <Route
          path="/survey"
          element={
            <ProtectedRoute>
              <SurveyRoute>
                <Survey />
              </SurveyRoute>
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFound />} />

      </Routes>

      <Toaster />
    </>
  );
}
