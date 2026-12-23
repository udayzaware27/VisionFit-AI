"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  Camera,
  ChartNoAxesColumnIncreasing,
  Database,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  TrendingUp,
  X,
} from "lucide-react";
import { useVisionFitStore } from "@/lib/visionfit-store";

type LoginModal = null | "consent" | "forgot" | "terms" | "cookies";

const DEMO_CREDENTIALS = {
  email: "demo@visionfit.ai",
  password: "123456",
};

export default function LoginPage() {
  const router = useRouter();
  const { updateProfile, updateSettings } = useVisionFitStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [message, setMessage] = useState("");
  const [pendingDemoLogin, setPendingDemoLogin] = useState(false);

  const [activeModal, setActiveModal] = useState<LoginModal>(null);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [allowVideoProcessing, setAllowVideoProcessing] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetMessage, setResetMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (
      email.trim().toLowerCase() !== DEMO_CREDENTIALS.email ||
      password !== DEMO_CREDENTIALS.password
    ) {
      setMessage("Use the demo credentials shown below to sign in.");
      return;
    }
    setPendingDemoLogin(true);
    setAcceptedPrivacy(false);
    setActiveModal("consent");
  }

  function handleAcceptConsent() {
    if (!acceptedPrivacy) {
      return;
    }
    updateSettings((prev) => ({
      ...prev,
      videoProcessingConsent: allowVideoProcessing,
    }));
    setActiveModal(null);
    if (pendingDemoLogin) {
      updateProfile((prev) => ({
        ...prev,
        id: "visionfit-demo-user",
        fullName: "Demo Athlete",
        email: DEMO_CREDENTIALS.email,
      }));
      router.push("/dashboard");
      return;
    }
    setMessage("Privacy preferences were saved.");
  }

  function handleDeclineConsent() {
    setActiveModal(null);
    setPendingDemoLogin(false);
    setMessage(
      "Privacy consent is required to continue into your VisionFit-AI dashboard."
    );
  }

  function handleResetSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResetMessage(
      "Password reset is not connected yet. No reset email was sent."
    );
  }

  return (
    <main className="login-page">
      <div className="background-overlay" aria-hidden="true" />

      {/* Logo - centered at the top of the entire page */}
      <div className="brand-logo-container">
        <Image
          src="/assets/visionfit-logo.png"
          alt="VisionFit-AI"
          width={420}
          height={260}
          priority
          className="brand-logo"
        />
      </div>

      {/* Left visual section */}
      <section className="brand-section">
        <div className="athlete-art">
          <Image
            src="/assets/athlete.png"
            alt="Athlete performing a push-up with AI pose tracking"
            width={1000}
            height={900}
            priority
            className="athlete-image"
          />
        </div>

        <div className="feature-list">
          <div className="feature-item">
            <Camera />
            <span>
              Track
              <br />
              Movement
            </span>
          </div>

          <div className="feature-item">
            <ChartNoAxesColumnIncreasing />
            <span>
              Analyze
              <br />
              Form
            </span>
          </div>

          <div className="feature-item">
            <TrendingUp />
            <span>
              Improve
              <br />
              Progress
            </span>
          </div>
        </div>
      </section>

      {/* Right login section */}
      <section className="login-section">
        <div className="quote-block">
          <p>
            Consistency beats perfection 💪
            <br />
            <span>Keep showing up...</span>
          </p>
        </div>

        <div className="login-card">
          <header className="login-header">
            <h1>Welcome Back</h1>
            <div className="heading-accent" />
            <p>Sign in to continue your fitness journey.</p>
          </header>

          <form className="login-form" onSubmit={handleSubmit}>
            <label className="input-field">
              <Mail aria-hidden="true" />
              <input
                type="email"
                name="email"
                placeholder="Email address"
                autoComplete="email"
                aria-label="Email address"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>

            <label className="input-field">
              <LockKeyhole aria-hidden="true" />
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Password"
                autoComplete="current-password"
                aria-label="Password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />

              <button
                type="button"
                className="password-toggle"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((previous) => !previous)}
              >
                {showPassword ? <Eye /> : <EyeOff />}
              </button>
            </label>

            <div className="form-options">
              <label className="remember-option">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                className="accent-link vf-inline-link-btn"
                onClick={() => {
                  setResetEmail(email);
                  setResetMessage("");
                  setActiveModal("forgot");
                }}
              >
                Forgot password?
              </button>
            </div>

            <button type="submit" className="sign-in-button">
              Sign In
            </button>

            {message && (
              <p className="form-message" role="status">
                {message}
              </p>
            )}
          </form>

          <p className="create-account">
            Don’t have an account? <Link href="/signup">Create Account</Link>
          </p>

          <div className="vf-demo-credentials" aria-label="Demo login credentials">
            <strong>Team demo login</strong>
            <span>Email: {DEMO_CREDENTIALS.email}</span>
            <span>Password: {DEMO_CREDENTIALS.password}</span>
            <button
              type="button"
              className="accent-link vf-inline-link-btn"
              onClick={() => {
                setEmail(DEMO_CREDENTIALS.email);
                setPassword(DEMO_CREDENTIALS.password);
                setMessage("");
              }}
            >
              Fill demo credentials
            </button>
          </div>

          <div className="agreement-divider">
            <span />
            <p>By continuing, you agree to our</p>
            <span />
          </div>

          <footer className="legal-links">
            <button
              type="button"
              className="vf-inline-link-btn"
              onClick={() => setActiveModal("consent")}
            >
              Privacy Policy
            </button>
            <span>|</span>
            <button
              type="button"
              className="vf-inline-link-btn"
              onClick={() => setActiveModal("terms")}
            >
              Terms of Service
            </button>
            <span>|</span>
            <button
              type="button"
              className="vf-inline-link-btn"
              onClick={() => setActiveModal("cookies")}
            >
              Cookie Settings
            </button>
          </footer>
        </div>
      </section>

      {activeModal === "consent" && (
        <div
          className="vf-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacy-consent-title"
        >
          <div className="vf-modal vf-consent-modal">
            <div className="vf-modal-header">
              <div className="vf-consent-title-row">
                <ShieldCheck className="vf-lime-text" />
                <h3 id="privacy-consent-title">Privacy &amp; Consent</h3>
              </div>
              <button
                type="button"
                aria-label="Close privacy consent popup"
                onClick={handleDeclineConsent}
              >
                <X />
              </button>
            </div>

            <p className="vf-consent-intro">
              Before entering VisionFit-AI, please review how we handle your
              camera feed and workout data:
            </p>

            <ul className="vf-consent-points">
              <li>
                <Camera />
                <span>
                  <strong>Camera Usage:</strong> Used only during live workouts
                  for AI pose tracking. Raw video is not permanently stored.
                </span>
              </li>
              <li>
                <Database />
                <span>
                  <strong>Data Storage:</strong> Only pose metrics, rep counts,
                  form scores, and preferences are saved to track progress.
                </span>
              </li>
              <li>
                <ShieldCheck />
                <span>
                  <strong>Full Control:</strong> Manage permissions, export your
                  data, or delete your history anytime in Settings.
                </span>
              </li>
            </ul>

            <label className="vf-consent-check">
              <input
                type="checkbox"
                checked={acceptedPrivacy}
                onChange={(event) => setAcceptedPrivacy(event.target.checked)}
              />
              <span>
                I understand and agree to the <strong>Privacy Policy</strong>{" "}
                and <strong>Terms of Service</strong>.{" "}
                <em className="vf-required">(Required)</em>
              </span>
            </label>

            <label className="vf-consent-check">
              <input
                type="checkbox"
                checked={allowVideoProcessing}
                onChange={(event) =>
                  setAllowVideoProcessing(event.target.checked)
                }
              />
              <span>
                Allow real-time camera/video processing for AI form analysis.{" "}
                <em className="vf-optional">(Optional)</em>
              </span>
            </label>

            <div className="vf-modal-actions">
              <button
                type="button"
                className="vf-action-secondary"
                onClick={handleDeclineConsent}
              >
                Decline
              </button>
              <button
                type="button"
                className="vf-action-primary"
                disabled={!acceptedPrivacy}
                onClick={handleAcceptConsent}
              >
                Accept &amp; Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {activeModal === "forgot" && (
        <div
          className="vf-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveModal(null)}
        >
          <div className="vf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vf-modal-header">
              <h3>Reset Password</h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setActiveModal(null)}
              >
                <X />
              </button>
            </div>
            <form className="vf-modal-form" onSubmit={handleResetSubmit}>
              <label>
                Account Email
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                />
              </label>
              {resetMessage && (
                <p className="vf-contact-success" role="status">
                  {resetMessage}
                </p>
              )}
              <div className="vf-modal-actions">
                <button
                  type="button"
                  className="vf-action-secondary"
                  onClick={() => setActiveModal(null)}
                >
                  Close
                </button>
                <button type="submit" className="vf-action-primary">
                  Send Reset Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {(activeModal === "terms" || activeModal === "cookies") && (
        <div
          className="vf-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveModal(null)}
        >
          <div className="vf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vf-modal-header">
              <h3>
                {activeModal === "terms"
                  ? "Terms of Service"
                  : "Cookie Settings"}
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setActiveModal(null)}
              >
                <X />
              </button>
            </div>
            <div className="vf-modal-copy">
              <p>
                {activeModal === "terms"
                  ? "VisionFit-AI provides AI-assisted workout feedback for informational fitness tracking only. Always exercise safely and consult a qualified professional before starting intense routines."
                  : "VisionFit-AI uses essential local browser storage to preserve your consent, profile preferences, and workout history. You can update analytics and personalization preferences anytime in Settings."}
              </p>
              <div className="vf-modal-actions">
                <button
                  type="button"
                  className="vf-action-primary"
                  onClick={() => setActiveModal(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
