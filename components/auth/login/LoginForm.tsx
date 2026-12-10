"use client";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import {
  RiEyeLine as Eye,
  RiEyeOffLine as EyeClosed,
  RiLockLine as Lock,
  RiMailLine as Mail,
  RiShieldKeyholeLine as Shield,
} from "react-icons/ri";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { useSignIn } from "@clerk/nextjs";
import {
  isClerkAPIResponseError,
  type ClerkAPIResponseError,
} from "@clerk/nextjs/errors";
import { toast } from "sonner";
import { ClipLoader } from "react-spinners";

// Clerk error codes that mean "wrong email or password": kept generic so the form doesn't reveal which emails exist.
const INVALID_CREDENTIAL_CODES = new Set([
  "form_identifier_not_found",
  "form_password_incorrect",
]);

// The signal API returns a ClerkError; API failures carry the specific per-field codes in `errors`.
function describeClerkError(error: Error): { code?: string; message: string } {
  const detail = isClerkAPIResponseError(error)
    ? (error as ClerkAPIResponseError).errors[0]
    : undefined;
  const code = detail?.code ?? ("code" in error ? String(error.code) : undefined);
  return { code, message: detail?.longMessage ?? detail?.message ?? error.message };
}

const registerSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export default function LoginForm() {
  const [isLoading, setIsLoading] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  // "verify": Clerk accepted the password but wants an emailed code (new-device trust or email 2FA).
  const [step, setStep] = useState<"credentials" | "verify">("credentials");
  const [code, setCode] = useState("");

  const { signIn } = useSignIn();

  const router = useRouter();

  const form = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  function showClerkError(error: Error) {
    console.error("Login error:", error);
    const { code, message } = describeClerkError(error);
    toast.error(
      code && INVALID_CREDENTIAL_CODES.has(code)
        ? "Kombinasi Email dan Password Salah!"
        : message,
    );
  }

  // Wraps each Clerk call: shows a loading state and catches what the signal API still throws (e.g. network failures).
  async function run(action: () => Promise<void>) {
    setIsLoading(true);
    try {
      await action();
    } catch (error) {
      console.error("Login error:", error);
      toast.error("Terjadi kesalahan saat login. Coba lagi.");
    } finally {
      setIsLoading(false);
    }
  }

  async function finishSignIn() {
    const { error } = await signIn.finalize({
      navigate: ({ session, decorateUrl }) => {
        // A pending session task (e.g. a forced password reset) must be completed before navigating.
        if (session?.currentTask) {
          console.warn("Session has a pending task:", session.currentTask);
          return;
        }
        // decorateUrl may return an absolute URL (Safari cookie refresh) that needs a full page load.
        const url = decorateUrl("/");
        if (url.startsWith("http")) window.location.href = url;
        else router.push(url);
      },
    });
    if (error) return showClerkError(error);
    toast.success("Berhasil Masuk!");
  }

  async function sendEmailCode() {
    const { error } = await signIn.mfa.sendEmailCode();
    if (error) return showClerkError(error);
    toast.success("Kode verifikasi dikirim ke email Anda.");
  }

  async function advance() {
    if (signIn.status === "complete") return finishSignIn();

    // Both statuses are answered with a second factor; this app only signs in by email, so that's the channel we use.
    if (
      signIn.status === "needs_client_trust" ||
      signIn.status === "needs_second_factor"
    ) {
      const hasEmailCode = signIn.supportedSecondFactors.some(
        (factor) => factor.strategy === "email_code",
      );
      if (hasEmailCode) {
        setCode("");
        setStep("verify");
        return sendEmailCode();
      }
    }

    console.warn("Unsupported sign-in step:", signIn.status, signIn.supportedSecondFactors);
    toast.error(`Login belum selesai: Clerk meminta langkah tambahan (${signIn.status}).`);
  }

  function onSubmit({ email, password }: z.infer<typeof registerSchema>) {
    return run(async () => {
      // Core 3 signal API: failures come back as `{ error }` instead of being thrown.
      const { error } = await signIn.password({ identifier: email, password });
      if (error) return showClerkError(error);
      await advance();
    });
  }

  function onVerify(event: React.FormEvent) {
    event.preventDefault();
    return run(async () => {
      const { error } = await signIn.mfa.verifyEmailCode({ code: code.trim() });
      if (error) return showClerkError(error);
      await advance();
    });
  }

  function startOver() {
    return run(async () => {
      await signIn.reset();
      setStep("credentials");
    });
  }

  if (step === "verify") {
    return (
      <form onSubmit={onVerify} className="mt-4 w-full lg:mt-6">
        <p className="text-start text-sm text-slate-600">
          Kami mengirim kode verifikasi ke email Anda untuk memastikan ini
          memang Anda yang masuk dari perangkat ini.
        </p>
        <div className="relative mt-4">
          <Shield
            size={24}
            className="text-primary absolute top-1/2 left-3 -translate-y-1/2"
          />
          <Input
            className="border-primary h-10 w-full border-2 ps-12 tracking-widest lg:h-12"
            placeholder="Kode verifikasi"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </div>

        <Button
          disabled={isLoading || code.trim().length === 0}
          className="mt-6 flex h-10 w-full items-center gap-3 text-lg lg:mt-10 lg:h-12"
        >
          {isLoading ? (
            <>
              Verifying
              <ClipLoader size={32} color="#fff" />
            </>
          ) : (
            "Verifikasi"
          )}
        </Button>

        <div className="mt-4 flex justify-between text-sm">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => run(sendEmailCode)}
            className="text-primary hover:underline disabled:opacity-50"
          >
            Kirim ulang kode
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={startOver}
            className="text-slate-600 hover:underline disabled:opacity-50"
          >
            Kembali
          </button>
        </div>
      </form>
    );
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="mt-4 w-full lg:mt-6"
      >
        <div className="space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem className="relative">
                <Mail
                  size={24}
                  className="text-primary absolute top-1/2 left-3 -translate-y-1/2"
                />
                <FormControl>
                  <Input
                    className="border-primary h-10 w-full border-2 ps-12 lg:h-12"
                    type="email"
                    autoComplete="email"
                    placeholder="Email"
                    {...field}
                  />
                </FormControl>
                <FormMessage className="text-start" />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem className="relative">
                <Lock
                  size={24}
                  className="text-primary absolute top-1/2 left-3 -translate-y-1/2"
                />
                <div
                  onClick={() => setIsVisible(!isVisible)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-800"
                >
                  {isVisible ? <Eye size={24} /> : <EyeClosed size={24} />}
                </div>
                <FormControl>
                  <Input
                    className="border-primary h-10 w-full border-2 ps-12 lg:h-12"
                    placeholder="Password"
                    type={isVisible ? "text" : "password"}
                    {...field}
                  />
                </FormControl>
                <FormMessage className="text-start" />
              </FormItem>
            )}
          />
        </div>

        <Button
          disabled={isLoading}
          className="mt-6 flex h-10 w-full items-center gap-3 text-lg lg:mt-10 lg:h-12"
        >
          {isLoading ? (
            <>
              Submitting
              <ClipLoader size={32} color="#fff" />
            </>
          ) : (
            "Login"
          )}
        </Button>
      </form>
    </Form>
  );
}
