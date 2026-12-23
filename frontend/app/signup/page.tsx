
"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  CalendarDays,
  Ruler,
  Weight,
  Target,
  Activity,
  Dumbbell,
  ArrowLeft,
  UserPlus,
} from "lucide-react";
import {
  calculateAgeFromDob,
  getLocalDateInputValue,
} from "@/lib/visionfit-store";
import { useAnalyticsNow } from "@/lib/use-analytics-now";

export default function SignupPage() {
  const now = useAnalyticsNow();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    dateOfBirth: "",
    gender: "",
    height: "",
    weight: "",
    fitnessGoal: "",
    activityLevel: "",
    experience: "",
    acceptedTerms: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function updateField(
    field: keyof typeof form,
    value: string | boolean
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
    setError("");
    setMessage("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match. Please check again.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    const age = calculateAgeFromDob(form.dateOfBirth, now);
    const height = Number(form.height);
    const weight = Number(form.weight);

    if (age === null || age < 13 || age > 100) {
      setError("Please enter a date of birth for someone aged 13 to 100.");
      return;
    }

    if (!Number.isFinite(height) || height < 50 || height > 250) {
      setError("Please enter a valid height in centimetres.");
      return;
    }

    if (!Number.isFinite(weight) || weight < 20 || weight > 350) {
      setError("Please enter a valid weight in kilograms.");
      return;
    }

    if (!form.acceptedTerms) {
      setError("Please accept the Terms of Service and Privacy Policy.");
      return;
    }

    setMessage(
      "Your registration form is valid. Account creation will be enabled when the backend is connected."
    );
  }

  return (
    <main className="signup-page">
      <div className="signup-background-overlay" aria-hidden="true" />

      <Link href="/login" className="signup-back-link">
        <ArrowLeft size={17} />
        Back to Login
      </Link>

      <div className="signup-brand">
        <Image
          src="/assets/visionfit-logo.png"
          alt="VisionFit-AI"
          width={420}
          height={260}
          priority
          className="signup-logo"
        />
      </div>

      <section className="signup-container">
        <header className="signup-header">
          <span className="signup-eyebrow">
            <UserPlus size={15} />
            START YOUR JOURNEY
          </span>

          <h1>Create Account</h1>
          <p>
            Set up your profile and take the first step towards
            smarter fitness.
          </p>
        </header>

        <form className="signup-form" onSubmit={handleSubmit}>
          <div className="signup-section-heading">
            <span className="signup-section-number">01</span>
            <div>
              <h2>Personal Information</h2>
              <p>Tell us a little about yourself.</p>
            </div>
          </div>

          <div className="signup-field">
            <label htmlFor="fullName">Full Name</label>
            <div className="signup-input-wrap">
              <UserRound />
              <input
                id="fullName"
                type="text"
                placeholder="Enter your full name"
                autoComplete="name"
                required
                value={form.fullName}
                onChange={(e) => updateField("fullName", e.target.value)}
              />
            </div>
          </div>

          <div className="signup-field">
            <label htmlFor="email">Email Address</label>
            <div className="signup-input-wrap">
              <Mail />
              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                required
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
              />
            </div>
          </div>

          <div className="signup-field">
            <label htmlFor="dateOfBirth">Date of Birth</label>
            <div className="signup-input-wrap">
              <CalendarDays />
              <input
                id="dateOfBirth"
                name="dateOfBirth"
                type="date"
                max={getLocalDateInputValue(now)}
                required
                value={form.dateOfBirth}
                onChange={(e) => updateField("dateOfBirth", e.target.value)}
              />
            </div>
          </div>

          <div className="signup-field">
            <label htmlFor="gender">Gender <span>(Optional)</span></label>
            <select
              id="gender"
              value={form.gender}
              onChange={(e) => updateField("gender", e.target.value)}
            >
              <option value="">Prefer not to say</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="signup-section-heading signup-second-heading">
            <span className="signup-section-number">02</span>
            <div>
              <h2>Body Measurements</h2>
              <p>Help us personalize your fitness experience.</p>
            </div>
          </div>

          <div className="signup-two-column">
            <div className="signup-field">
              <label htmlFor="height">Height (cm)</label>
              <div className="signup-input-wrap">
                <Ruler />
                <input
                  id="height"
                  type="number"
                  placeholder="e.g. 175"
                  min="50"
                  max="250"
                  required
                  value={form.height}
                  onChange={(e) => updateField("height", e.target.value)}
                />
              </div>
            </div>

            <div className="signup-field">
              <label htmlFor="weight">Weight (kg)</label>
              <div className="signup-input-wrap">
                <Weight />
                <input
                  id="weight"
                  type="number"
                  placeholder="e.g. 70"
                  min="20"
                  max="350"
                  required
                  value={form.weight}
                  onChange={(e) => updateField("weight", e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="signup-section-heading signup-second-heading">
            <span className="signup-section-number">03</span>
            <div>
              <h2>Fitness Profile</h2>
              <p>Choose what best describes your goals.</p>
            </div>
          </div>

          <div className="signup-field">
            <label htmlFor="fitnessGoal">
              <Target size={15} /> Fitness Goal
            </label>
            <select
              id="fitnessGoal"
              required
              value={form.fitnessGoal}
              onChange={(e) => updateField("fitnessGoal", e.target.value)}
            >
              <option value="">Select your fitness goal</option>
              <option value="lose-weight">Weight Loss</option>
              <option value="build-muscle">Muscle Gain</option>
              <option value="improve-fitness">Improve Endurance</option>
              <option value="maintain-health">General Fitness</option>
            </select>
          </div>

          <div className="signup-field">
            <label htmlFor="activityLevel">
              <Activity size={15} /> Activity Level
            </label>
            <select
              id="activityLevel"
              required
              value={form.activityLevel}
              onChange={(e) => updateField("activityLevel", e.target.value)}
            >
              <option value="">Select your activity level</option>
              <option value="sedentary">Sedentary</option>
              <option value="lightly-active">Lightly Active</option>
              <option value="moderately-active">Moderately Active</option>
              <option value="very-active">Very Active</option>
            </select>
          </div>

          <div className="signup-field">
            <label htmlFor="experience">
              <Dumbbell size={15} /> Fitness Experience
            </label>
            <select
              id="experience"
              required
              value={form.experience}
              onChange={(e) => updateField("experience", e.target.value)}
            >
              <option value="">Select your experience</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          <div className="signup-section-heading signup-second-heading">
            <span className="signup-section-number">04</span>
            <div>
              <h2>Secure Your Account</h2>
              <p>Create a strong password for your account.</p>
            </div>
          </div>

          <div className="signup-field">
            <label htmlFor="password">Password</label>
            <div className="signup-input-wrap">
              <LockKeyhole />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Minimum 8 characters"
                autoComplete="new-password"
                minLength={8}
                required
                value={form.password}
                onChange={(e) => updateField("password", e.target.value)}
              />
              <button
                type="button"
                className="signup-password-toggle"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((previous) => !previous)}
              >
                {showPassword ? <Eye /> : <EyeOff />}
              </button>
            </div>
          </div>

          <div className="signup-field">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <div className="signup-input-wrap">
              <LockKeyhole />
              <input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                required
                value={form.confirmPassword}
                onChange={(e) =>
                  updateField("confirmPassword", e.target.value)
                }
              />
              <button
                type="button"
                className="signup-password-toggle"
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
                }
                onClick={() =>
                  setShowConfirmPassword((previous) => !previous)
                }
              >
                {showConfirmPassword ? <Eye /> : <EyeOff />}
              </button>
            </div>
          </div>

          <label className="signup-terms">
            <input
              type="checkbox"
              checked={form.acceptedTerms}
              onChange={(e) =>
                updateField("acceptedTerms", e.target.checked)
              }
              required
            />
            <span>
              I agree to the <Link href="/terms">Terms of Service</Link>{" "}
              and <Link href="/privacy">Privacy Policy</Link>.
            </span>
          </label>

          {error && (
            <p className="signup-feedback signup-error" role="alert">
              {error}
            </p>
          )}

          {message && (
            <p className="signup-feedback signup-success" role="status">
              {message}
            </p>
          )}

          <button type="submit" className="signup-submit-button">
            Create My Account
            <ArrowLeft className="signup-submit-arrow" />
          </button>
        </form>

        <p className="signup-login-prompt">
          Already have an account? <Link href="/login">Sign In</Link>
        </p>

        <footer className="signup-footer">
          <span>VISIONFIT-AI</span>
          <span>TRAIN SMARTER. MOVE BETTER.</span>
        </footer>
      </section>
    </main>
  );
}
