import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Building2, CircleAlert, Info, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ModeToggle } from "@/components/mode-toggle";
import { LoginShowcase } from "@/components/auth/LoginShowcase";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { loginSchema } from "@/validators/auth.schema";
import type { LoginFormValues } from "@/validators/auth.schema";
import { useLogin } from "@/hooks/useAuthMutations";
import { useAuth } from "@/context/AuthContext";
import { getHomePath } from "@/types/auth.types";
import { FullPageLoader } from "@/components/common/FullPageLoader";

// The login page has two halves:
// - left (large screens only): an animated tour of the main features,
// - right: the sign in form.
export function LoginPage() {
  const { user, isLoading } = useAuth();
  const login = useLogin();

  // react-hook-form keeps the form values and zod checks them.
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  // This runs only when the values are valid.
  function onSubmit(values: LoginFormValues) {
    login.mutate(values);
  }

  if (isLoading) {
    return <FullPageLoader />;
  }

  // If the user is already logged in, do not show the login page again.
  if (user) {
    return <Navigate to={getHomePath(user.role)} replace />;
  }

  const emailError = form.formState.errors.email;
  const passwordError = form.formState.errors.password;

  return (
    <div className="flex min-h-svh bg-background">
      {/* ------------------------------------------------------------ */}
      {/* Left: the animated product tour (hidden on small screens)     */}
      {/* ------------------------------------------------------------ */}
      <div className="hidden p-3 lg:flex lg:w-[54%] xl:w-[56%]">
        <div className="flex-1">
          <LoginShowcase />
        </div>
      </div>

      {/* ------------------------------------------------------------ */}
      {/* Right: the form                                               */}
      {/* ------------------------------------------------------------ */}
      <main className="flex flex-1 flex-col px-6 py-5 sm:px-10">
        <header className="flex items-center justify-between">
          {/* On a small screen the tour is hidden, so the brand moves
              up here instead. */}
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Building2 className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight">
              Alpha Evolution
            </span>
          </div>

          <div className="ml-auto">
            <ModeToggle />
          </div>
        </header>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-95">
            <FadeUp delay={0}>
              <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em]">
                Welcome back
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Sign in to your workspace with the email and password your
                administrator gave you.
              </p>
            </FadeUp>

            <form
              onSubmit={form.handleSubmit(onSubmit)}
              noValidate
              className="mt-8 flex flex-col gap-5"
            >
              <FadeUp delay={0.08} className="flex flex-col gap-2">
                <Label htmlFor="email">Email address</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    placeholder="you@company.com"
                    aria-invalid={emailError ? true : undefined}
                    aria-describedby={emailError ? "email-error" : undefined}
                    className="h-11 rounded-lg bg-card pl-10"
                    {...form.register("email")}
                  />
                </div>
                {emailError ? (
                  <FieldError id="email-error" message={emailError.message} />
                ) : null}
              </FadeUp>

              <FadeUp delay={0.14} className="flex flex-col gap-2">
                <Label htmlFor="password">Password</Label>
                <PasswordInput
                  id="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  aria-invalid={passwordError ? true : undefined}
                  aria-describedby={passwordError ? "password-error" : undefined}
                  className="h-11 rounded-lg bg-card"
                  {...form.register("password")}
                />
                {passwordError ? (
                  <FieldError id="password-error" message={passwordError.message} />
                ) : null}
              </FadeUp>

              <FadeUp delay={0.2}>
                <Button
                  type="submit"
                  disabled={login.isPending}
                  className="group mt-1 h-11 w-full rounded-lg text-[0.9rem] shadow-md shadow-primary/20"
                >
                  {login.isPending ? (
                    <>
                      <Loader2 className="animate-spin" />
                      Signing in…
                    </>
                  ) : (
                    <>
                      Sign in
                      <ArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" />
                    </>
                  )}
                </Button>
              </FadeUp>
            </form>

            <FadeUp delay={0.28}>
              <div className="mt-8 flex gap-3 rounded-xl border border-dashed p-4">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  <span className="font-medium text-foreground">New here?</span>{" "}
                  Accounts are created by your organization. Ask your
                  administrator for your login details.
                </p>
              </div>
            </FadeUp>
          </div>
        </div>
      </main>
    </div>
  );
}

// Fades its content in while moving it up a little. The form parts use
// slightly bigger delays one after another, so they arrive in order.
function FadeUp(props: { delay: number; className?: string; children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: props.delay, ease: "easeOut" }}
      className={props.className}
    >
      {props.children}
    </motion.div>
  );
}

// The red line under a field when its value is not valid.
function FieldError(props: { id: string; message?: string }) {
  return (
    <p
      id={props.id}
      className="flex items-center gap-1.5 text-xs font-medium text-destructive duration-200 animate-in fade-in-0 slide-in-from-top-1"
    >
      <CircleAlert className="h-3.5 w-3.5 shrink-0" />
      {props.message}
    </p>
  );
}
