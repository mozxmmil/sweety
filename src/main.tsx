import "@fontsource-variable/inter";
import "@/styles/globals.css";
import "./sweety.css";
import { lazy, Suspense, useEffect, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import {
  RiMailLine,
  RiLockLine,
  RiUserLine,
  RiArrowRightLine,
} from "@remixicon/react";
import { DirectionProvider } from "@/components/foundations/direction/direction";
import { Input } from "@/components/base/input/input";
import { Button } from "@/components/base/buttons/button";
import { Brand, Landscape } from "./Brand";
import { api, ApiUnavailable, type User } from "./api";
const Dashboard = lazy(() =>
  import("./Dashboard").then((m) => ({ default: m.Dashboard })),
);

function App() {
  const [user, setUser] = useState<User | null>();
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const reset = () => {
      setUser(null);
      setSignup(false);
    };
    window.addEventListener("signed-out", reset);
    api<User>("session")
      .then(setUser)
      .catch((error) => {
        setOffline(
          error instanceof ApiUnavailable || error instanceof TypeError,
        );
        setUser(null);
      });
    return () => window.removeEventListener("signed-out", reset);
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (offline) return;
    setError("");
    setBusy(true);
    try {
      setUser(
        await api<User>(
          signup ? "signup" : "login",
          "POST",
          Object.fromEntries(new FormData(e.currentTarget)),
        ),
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (user === undefined)
    return (
      <div className="grid min-h-dvh place-items-center">
        <Brand />
      </div>
    );
  if (user)
    return (
      <Suspense
        fallback={
          <div className="grid min-h-dvh place-items-center">
            <Brand />
          </div>
        }
      >
        <Dashboard
          user={user}
          logout={() => {
            setUser(null);
            setSignup(false);
          }}
        />
      </Suspense>
    );
  return (
    <main className="auth grid min-h-dvh place-items-center p-4 sm:p-8">
      <div className="panel grid w-full max-w-5xl overflow-hidden md:grid-cols-2">
        <section className="relative isolate hidden overflow-hidden bg-accent-50 md:block">
          <Landscape />
          <div className="relative p-10 text-accent-950 lg:p-12">
            <Brand />
            <h1 className="mt-9 max-w-sm text-display-2-regular">
              Your glucose,
              <br />
              <em>day by day.</em>
            </h1>
            <p className="mt-3 max-w-xs text-headline-regular">
              Track your readings and see how they change over time.
            </p>
          </div>
        </section>
        <section className="flex min-h-[36rem] flex-col justify-center px-6 py-10 sm:px-12 md:min-h-[42rem] lg:px-16">
          <div className="mb-10 md:hidden">
            <Brand />
          </div>
          <h2 className="text-display-4-semibold">
            {signup ? "Create account" : "Welcome back"}
          </h2>
          <p className="mt-2 text-body-regular text-text-secondary">
            {signup
              ? "Start your personal glucose log."
              : "Sign in to your Sweety account."}
          </p>
          {offline && (
            <div
              role="status"
              className="mt-5 rounded-xl bg-accent-50 p-4 text-body-regular text-accent-900"
            >
              The server is offline. Sign-in and registration will be available
              when it reconnects.
              <Button
                className="mt-2 block"
                variant="secondary"
                onClick={() => window.location.reload()}
              >
                Retry connection
              </Button>
            </div>
          )}
          <form
            onSubmit={submit}
            className="mt-8 grid gap-5"
            key={String(signup)}
          >
            {signup && (
              <Input
                label="Name"
                isDisabled={offline}
                fieldClassName="entry"
                name="name"
                leadingIcon={RiUserLine}
                placeholder="Your name"
                maxLength={80}
                autoComplete="name"
                isRequired
              />
            )}
            <Input
              name="email"
              isDisabled={offline}
              fieldClassName="entry"
              type="email"
              label="Email address"
              placeholder="you@example.com"
              leadingIcon={RiMailLine}
              isRequired
              inputDir="ltr"
              autoComplete="email"
            />
            <Input
              name="password"
              isDisabled={offline}
              fieldClassName="entry"
              type="password"
              label="Password"
              placeholder={
                signup ? "At least 8 characters" : "Enter your password"
              }
              leadingIcon={RiLockLine}
              minLength={8}
              isRequired
              autoComplete={signup ? "new-password" : "current-password"}
            />
            {error && (
              <p
                role="alert"
                className="text-text-error-primary text-body-medium"
              >
                {error}
              </p>
            )}
            <Button
              className="cta mt-2"
              type="submit"
              disabled={busy || offline}
              trailingIcon={RiArrowRightLine}
            >
              {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
            </Button>
          </form>
          <div className="mt-6 flex flex-wrap items-center justify-center text-body-regular text-text-secondary">
            {signup ? "Already have an account?" : "New to Sweety?"}
            <Button
              variant="ghost"
              className="subtle text-accent-700"
              disabled={busy || offline}
              onClick={() => {
                setError("");
                setSignup(!signup);
              }}
            >
              {signup ? "Sign in" : "Create account"}
            </Button>
          </div>
        </section>
      </div>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(
  <DirectionProvider locale="en-US">
    <App />
  </DirectionProvider>,
);
