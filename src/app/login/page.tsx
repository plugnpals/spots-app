"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true },
    });
    setLoading(false);
    if (error) {
      setError("Kunne ikke sende kode. Prøv igen om lidt.");
      return;
    }
    setStep("code");
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.verifyOtp({
      email,
      token: code,
      type: "email",
    });
    setLoading(false);
    if (error) {
      setError("Forkert eller udløbet kode. Prøv igen.");
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-6">
      <div>
        <h1 className="text-2xl font-semibold">S.P.O.T.S.</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Secret Placement of Top Spots. Log ind med din email — vi bruger den
          kun til login, aldrig til andet, og ingen andre brugere kan se den.
        </p>
      </div>

      {step === "email" && (
        <form onSubmit={sendCode} className="flex flex-col gap-3">
          <input
            type="email"
            required
            placeholder="din@email.dk"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-neutral-300 px-4 py-2 outline-none focus:border-neutral-900"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-neutral-900 px-4 py-2 text-white disabled:opacity-50"
          >
            {loading ? "Sender kode…" : "Send login-kode"}
          </button>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </form>
      )}

      {step === "code" && (
        <form onSubmit={verifyCode} className="flex flex-col gap-3">
          <p className="text-sm text-neutral-600">
            Vi har sendt en 6-cifret kode til <strong>{email}</strong>.
          </p>
          <input
            type="text"
            inputMode="numeric"
            required
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="rounded-lg border border-neutral-300 px-4 py-2 tracking-widest outline-none focus:border-neutral-900"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-neutral-900 px-4 py-2 text-white disabled:opacity-50"
          >
            {loading ? "Bekræfter…" : "Log ind"}
          </button>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="button"
            onClick={() => setStep("email")}
            className="text-sm text-neutral-500 underline"
          >
            Brug en anden email
          </button>
        </form>
      )}
    </main>
  );
}
