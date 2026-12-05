
"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  Camera,
  ChartNoAxesColumnIncreasing,
  TrendingUp,
} from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [message, setMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(
      "Login interface is ready. Authentication will be connected to the backend."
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
        {/* Transparent athlete image */}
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


        {/* Feature indicators */}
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
        {/* Motivational quote */}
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

              <a href="/forgot-password" className="accent-link">
                Forgot password?
              </a>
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
            Don’t have an account?{" "}
            <a href="/signup">Create Account</a>
          </p>

          <div className="agreement-divider">
            <span />
            <p>By continuing, you agree to our</p>
            <span />
          </div>

          <footer className="legal-links">
            <a href="/privacy">Privacy Policy</a>
            <span>|</span>
            <a href="/terms">Terms of Service</a>
            <span>|</span>
            <a href="/cookie-settings">Cookie Settings</a>
          </footer>
        </div>
      </section>
    </main>
  );
}
