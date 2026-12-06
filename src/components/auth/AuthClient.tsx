"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Sprout,
  User,
} from "lucide-react";
import {
  DHAKA_DELIVERY_AREAS,
  isValidBDPhone,
  normalizeBDPhone,
} from "@/lib/constants";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export function AuthClient({
  nextPath,
  initialError,
  isSupabaseConfigured,
}: {
  nextPath?: string;
  initialError?: string;
  isSupabaseConfigured: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [deliveryArea, setDeliveryArea] = useState<string>(
    DHAKA_DELIVERY_AREAS[0]
  );

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    initialError === "supabase_not_configured"
      ? "Supabase credentials are not configured yet in .env.local."
      : null
  );
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!isSupabaseConfigured) {
      setErrorMessage(
        "Supabase is not configured. Copy .env.example to .env.local and add your Supabase URL and Anon Key."
      );
      return;
    }

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setErrorMessage("Unable to initialize Supabase client.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          setErrorMessage(error.message);
          return;
        }

        const userId = data.user?.id;
        let target = nextPath || "/account";

        if (!nextPath && userId) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", userId)
            .maybeSingle();

          if (profile?.role === "admin") {
            target = "/admin";
          } else {
            target = "/";
          }
        }

        router.push(target);
        router.refresh();
      } else {
        const cleanPhone = normalizeBDPhone(phone);
        if (fullName.trim().length < 2) {
          setErrorMessage("Please enter your full name.");
          return;
        }
        if (cleanPhone && !isValidBDPhone(cleanPhone)) {
          setErrorMessage(
            "Please enter a valid 11-digit BD mobile number (e.g. 01712345678)."
          );
          return;
        }
        if (password.length < 6) {
          setErrorMessage("Password must be at least 6 characters.");
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              phone: cleanPhone || null,
              delivery_area: deliveryArea,
            },
          },
        });

        if (error) {
          setErrorMessage(error.message);
          return;
        }

        if (data.session) {
          router.push(nextPath || "/");
          router.refresh();
        } else {
          setSuccessMessage(
            "Account created! Please check your email inbox to confirm your address before signing in."
          );
          setMode("login");
        }
      }
    } catch {
      setErrorMessage("Unexpected error during authentication.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-10">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-[#16A34A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Shotej Vegetable Store
        </Link>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#16A34A] text-white shadow-sm">
              <Sprout className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                Shotej (সতেজ) Account
              </h1>
              <p className="text-xs text-slate-500">
                Save your Dhaka address &amp; view past COD orders
              </p>
            </div>
          </div>

          {/* Mode Toggle Tabs */}
          <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMessage(null);
              }}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                mode === "login"
                  ? "bg-white text-[#15803D] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setErrorMessage(null);
              }}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                mode === "signup"
                  ? "bg-white text-[#15803D] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Create Account
            </button>
          </div>

          {errorMessage && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-[#DCFCE7] px-3.5 py-2.5 text-xs font-semibold text-[#15803D]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "signup" && (
              <>
                <div>
                  <label
                    htmlFor="fullName"
                    className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700"
                  >
                    <User className="h-3.5 w-3.5 text-[#16A34A]" />
                    Full Name
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Tariqul Islam"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm text-slate-900 focus:border-[#16A34A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="signupPhone"
                      className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#16A34A]" />
                      BD Phone
                    </label>
                    <input
                      id="signupPhone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm text-slate-900 focus:border-[#16A34A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="signupArea"
                      className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700"
                    >
                      <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
                      Dhaka Area
                    </label>
                    <select
                      id="signupArea"
                      value={deliveryArea}
                      onChange={(e) => setDeliveryArea(e.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 text-sm text-slate-900 focus:border-[#16A34A] focus:bg-white focus:outline-none"
                    >
                      {DHAKA_DELIVERY_AREAS.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="email"
                className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <Mail className="h-3.5 w-3.5 text-[#16A34A]" />
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm text-slate-900 focus:border-[#16A34A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700"
              >
                <Lock className="h-3.5 w-3.5 text-[#16A34A]" />
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm text-slate-900 focus:border-[#16A34A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 h-11 w-full rounded-xl bg-[#16A34A] text-sm font-bold text-white shadow-sm transition hover:bg-[#15803D] disabled:opacity-60"
            >
              {loading
                ? "Please wait..."
                : mode === "login"
                ? "Sign In"
                : "Create Shotej Account"}
            </button>
          </form>

          <p className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
            Want to order quickly without signing up?{" "}
            <Link
              href="/checkout"
              className="font-bold text-[#16A34A] hover:underline"
            >
              Use Guest COD Checkout
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
