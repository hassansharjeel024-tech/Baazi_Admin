import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, Loader2, ArrowLeft } from "lucide-react";
import {
  useLoginMutation,
  useForgetPasswordMutation,
} from "../services/api/authApi";
import { getErrorMessage } from "../lib/apiHelpers";
import { colors } from "../theme";

const MODE_LOGIN = "login";
const MODE_FORGOT = "forgot";

function LoginScreen() {
  const navigate = useNavigate();
  const [login, { isLoading: isSubmitting }] = useLoginMutation();
  const [forgetPassword, { isLoading: isResetting }] = useForgetPasswordMutation();

  const [mode, setMode] = useState(MODE_LOGIN);
  const [forgotStep, setForgotStep] = useState(1); // 1 = email, 2 = code + new password
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  function openForgot() {
    setMode(MODE_FORGOT);
    setForgotStep(1);
    setError("");
    setInfo("");
    setVerificationCode("");
    setNewPassword("");
  }

  function backToLogin() {
    setMode(MODE_LOGIN);
    setForgotStep(1);
    setError("");
    setInfo("");
    setVerificationCode("");
    setNewPassword("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setInfo("");

    if (mode === MODE_LOGIN) {
      if (!email || !password) {
        setError("Please enter both email and password.");
        return;
      }
      try {
        await login({ email, password }).unwrap();
        navigate("/admin/dashboard");
      } catch (err) {
        setError(getErrorMessage(err, "Login failed. Please check your credentials."));
      }
      return;
    }

    // Forgot password
    if (!email) {
      setError("Please enter your email address.");
      return;
    }

    if (forgotStep === 1) {
      try {
        const res = await forgetPassword({ step: 1, email }).unwrap();
        setInfo(
          res?.message ||
            "If this email is registered, a verification code has been sent."
        );
        setForgotStep(2);
      } catch (err) {
        setError(getErrorMessage(err, "Unable to start password reset."));
      }
      return;
    }

    if (!verificationCode.trim()) {
      setError("Please enter the verification code.");
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setError("Please enter a new password (at least 6 characters).");
      return;
    }

    try {
      const res = await forgetPassword({
        step: 2,
        email,
        verification_code: verificationCode.trim(),
        password: newPassword,
      }).unwrap();
      setInfo(res?.message || "Password reset successful. You can sign in now.");
      setMode(MODE_LOGIN);
      setForgotStep(1);
      setPassword("");
      setVerificationCode("");
      setNewPassword("");
    } catch (err) {
      setError(getErrorMessage(err, "Unable to reset password. Check the code and try again."));
    }
  }

  const busy = isSubmitting || isResetting;

  return (
    <form
      onSubmit={handleSubmit}
      className="min-h-screen flex items-center justify-center px-6 relative overflow-hidden"
      style={{
        backgroundColor: colors.background,
        backgroundImage: `linear-gradient(180deg, ${colors.background} 0%, #23447D 100%)`,
      }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(255,255,255,0.05) 2.75px, transparent 3.25px)",
          backgroundSize: "16px 16px",
          WebkitMaskImage:
            "linear-gradient(to bottom, black 0%, black 10%, transparent 55%)",
          maskImage:
            "linear-gradient(to bottom, black 0%, black 10%, transparent 55%)",
        }}
      />

      <div
        className="w-full flex flex-col gap-8 relative z-10"
        style={{
          maxWidth: "440px",
          borderRadius: "12px",
          border: `1px solid ${colors.skeleton}`,
          backgroundColor: colors.borderLogin,
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          paddingTop: "52px",
          paddingRight: "32px",
          paddingBottom: "32px",
          paddingLeft: "32px",
        }}
      >
        <div>
          {mode === MODE_FORGOT ? (
            <button
              type="button"
              onClick={backToLogin}
              className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-white mb-3"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to sign in
            </button>
          ) : null}
          <h1 className="text-white font-bold text-2xl mb-1">
            {mode === MODE_LOGIN
              ? "Welcome Back"
              : forgotStep === 1
                ? "Forgot Password"
                : "Reset Password"}
          </h1>
          <p className="text-gray-400 text-sm">
            {mode === MODE_LOGIN
              ? "Sign in to manage the gaming ecosystem."
              : forgotStep === 1
                ? "Enter your admin email to receive a verification code."
                : "Enter the code from your email and choose a new password."}
          </p>
        </div>

        <div className="flex flex-col gap-4 -mt-4">
          <div>
            <label className="text-gray-400 text-xs font-semibold uppercase tracking-wide block mb-2">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-500 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                disabled={mode === MODE_FORGOT && forgotStep === 2}
                className="w-full text-white text-sm pl-10 pr-4 py-4 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-bright disabled:opacity-60"
                style={{
                  backgroundColor: colors.surface,
                  border: `1px solid ${colors.borderInput}`,
                  borderRadius: "12px",
                }}
              />
            </div>
          </div>

          {mode === MODE_LOGIN ? (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-gray-400 text-xs font-semibold uppercase tracking-wide">
                  Password
                </label>
                <button
                  type="button"
                  onClick={openForgot}
                  className="text-white text-xs font-medium hover:underline"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-500 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full text-white text-sm pl-10 pr-10 py-4 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-bright"
                  style={{
                    backgroundColor: colors.surface,
                    border: `1px solid ${colors.borderInput}`,
                    borderRadius: "12px",
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          ) : null}

          {mode === MODE_FORGOT && forgotStep === 2 ? (
            <>
              <div>
                <label className="text-gray-400 text-xs font-semibold uppercase tracking-wide block mb-2">
                  Verification Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  placeholder="Enter code"
                  className="w-full text-white text-sm px-4 py-4 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-bright"
                  style={{
                    backgroundColor: colors.surface,
                    border: `1px solid ${colors.borderInput}`,
                    borderRadius: "12px",
                  }}
                />
              </div>
              <div>
                <label className="text-gray-400 text-xs font-semibold uppercase tracking-wide block mb-2">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-500 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full text-white text-sm pl-10 pr-10 py-4 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-bright"
                    style={{
                      backgroundColor: colors.surface,
                      border: `1px solid ${colors.borderInput}`,
                      borderRadius: "12px",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                    aria-label={showNewPassword ? "Hide password" : "Show password"}
                  >
                    {showNewPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </>
          ) : null}

          {mode === MODE_LOGIN ? (
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <span
                onClick={() => setRememberSession(!rememberSession)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setRememberSession(!rememberSession);
                  }
                }}
                role="switch"
                aria-checked={rememberSession}
                tabIndex={0}
                className={`w-9 h-5 rounded-full flex items-center px-0.5 transition-colors ${
                  rememberSession ? "bg-primary-bright justify-end" : "bg-gray-600 justify-start"
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white block" />
              </span>
              <span className="text-gray-300 text-sm">Remember this session</span>
            </label>
          ) : null}

          {info ? <p className="text-emerald-400 text-sm -mt-2">{info}</p> : null}
          {error ? <p className="text-red-400 text-sm -mt-2">{error}</p> : null}

          <button
            type="submit"
            disabled={busy}
            className="w-full text-purple-900 font-bold text-sm rounded-lg hover:brightness-95 transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            style={{
              backgroundColor: colors.primary,
              borderRadius: "12px",
              paddingTop: "16px",
              paddingBottom: "16px",
              boxShadow: `0px 4px 20px 0px ${colors.loginGreenGlow}`,
            }}
          >
            {busy ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {mode === MODE_LOGIN
                  ? "Signing in..."
                  : forgotStep === 1
                    ? "Sending code..."
                    : "Resetting..."}
              </>
            ) : mode === MODE_LOGIN ? (
              "Sign In 🚀"
            ) : forgotStep === 1 ? (
              "Send verification code"
            ) : (
              "Reset password"
            )}
          </button>

          {mode === MODE_LOGIN ? (
            <>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-white/10" />
                <span className="text-gray-500 text-xs uppercase tracking-wide">
                  Or continue with
                </span>
                <div className="flex-1 h-px bg-white/10" />
              </div>

              <button
                type="button"
                onClick={() => {
                  setInfo("");
                  setError(
                    "Google sign-in is not available for admin accounts. Please use email and password."
                  );
                }}
                className="w-full text-white font-medium text-sm flex items-center justify-center gap-2 hover:brightness-110 transition-all"
                style={{
                  backgroundColor: colors.surface,
                  border: `1px solid ${colors.skeleton}`,
                  borderRadius: "12px",
                  backdropFilter: "blur(20px)",
                  WebkitBackdropFilter: "blur(20px)",
                  paddingTop: "20px",
                  paddingBottom: "20px",
                  paddingRight: "17.31px",
                  paddingLeft: "17.3px",
                }}
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill={colors.googleBlue}
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill={colors.googleGreen}
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill={colors.googleYellow}
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill={colors.googleRed}
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Google
              </button>
            </>
          ) : null}
        </div>
      </div>
    </form>
  );
}

export default LoginScreen;
