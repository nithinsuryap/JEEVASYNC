import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import api from "./api/client";

// Phase 1 check page: proves React -> Spring Boot -> MySQL works end to end.
// This page is replaced by the real landing page in the UI phase.
export default function App() {
  const [state, setState] = useState({ loading: true, data: null, error: null });

  useEffect(() => {
    api
      .get("/health")
      .then((res) => setState({ loading: false, data: res.data, error: null }))
      .catch(() =>
        setState({
          loading: false,
          data: null,
          error: "Cannot reach the backend. Is it running on port 8080?",
        })
      );
  }, []);

  const { loading, data, error } = state;
  const healthy = data?.status === "UP";

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg ring-1 ring-slate-200">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">JEEVASYNC</h1>
        <p className="mt-1 text-sm text-slate-500">Your Life. Perfectly Connected.</p>

        <div className="mt-6 rounded-xl bg-slate-50 p-4">
          <h2 className="text-sm font-semibold text-slate-700">System check</h2>

          {loading && (
            <p className="mt-3 flex items-center gap-2 text-slate-600">
              <Loader2 className="h-5 w-5 animate-spin" /> Contacting backend...
            </p>
          )}

          {error && (
            <p className="mt-3 flex items-center gap-2 text-red-600">
              <XCircle className="h-5 w-5" /> {error}
            </p>
          )}

          {data && (
            <ul className="mt-3 space-y-2 text-sm">
              <li className="flex items-center gap-2">
                {healthy ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-amber-600" />
                )}
                Backend: <strong>{data.status}</strong>
              </li>
              <li className="flex items-center gap-2">
                {data.database === "UP" ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-600" />
                )}
                MySQL database: <strong>{data.database}</strong>
              </li>
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
