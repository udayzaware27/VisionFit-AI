"use client";

import { useState } from "react";
import {
  Bell,
  Camera,
  ChevronRight,
  Cookie,
  Database,
  Download,
  ExternalLink,
  FileText,
  Info,
  Lock,
  Mail,
  Ruler,
  Settings as SettingsIcon,
  ShieldCheck,
  Trash2,
  UserX,
  Video,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  triggerJsonDownload,
  useVisionFitStore,
} from "@/lib/visionfit-store";

type ActiveModal =
  | null
  | "password"
  | "privacy"
  | "cookies"
  | "delete-data"
  | "delete-account";

export default function SettingsPage() {
  const { state, updateSettings, clearWorkoutData, resetAllData } =
    useVisionFitStore();
  const { settings } = state;

  const [cameraState, setCameraState] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  const [passwordForm, setPasswordForm] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [passwordFeedback, setPasswordFeedback] = useState<string | null>(null);

  async function handleCheckCameraPermission() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices) {
      setCameraState("Camera API unavailable in this browser context.");
      return;
    }

    try {
      if (navigator.permissions && navigator.permissions.query) {
        const perm = await navigator.permissions.query({
          name: "camera" as PermissionName,
        });
        setCameraState(`Browser camera permission: ${perm.state.toUpperCase()}`);
        if (perm.state !== "prompt") {
          return;
        }
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      for (const track of stream.getTracks()) {
        track.stop();
      }
      setCameraState("Browser camera permission: GRANTED");
    } catch {
      setCameraState(
        "Camera permission blocked or no camera detected. Enable it in site settings."
      );
    }
  }

  async function handleToggleBrowserNotifications() {
    const nextValue = !settings.browserNotifications;
    if (!nextValue) {
      updateSettings((prev) => ({
        ...prev,
        browserNotifications: false,
      }));
      return;
    }

    if (typeof window === "undefined" || !("Notification" in window)) {
      setStatusBanner("Browser notifications are not supported in this browser.");
      return;
    }

    try {
      const permission =
        Notification.permission === "default"
          ? await Notification.requestPermission()
          : Notification.permission;
      if (permission !== "granted") {
        setStatusBanner(
          "Browser notification permission was not granted; the setting remains off."
        );
        return;
      }
    } catch (error) {
      console.error("Unable to request browser notification permission.", error);
      setStatusBanner("Could not request browser notification permission.");
      return;
    }

    updateSettings((prev) => ({
      ...prev,
      browserNotifications: true,
    }));
  }

  function handleDownloadMyData() {
    triggerJsonDownload("visionfit-user-data-export.json", {
      exportedAt: new Date().toISOString(),
      ...state,
    });
    setStatusBanner("Your VisionFit-AI data export has been downloaded.");
  }

  function handlePasswordSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passwordForm.next.length < 8) {
      setPasswordFeedback("New password must be at least 8 characters.");
      return;
    }
    if (passwordForm.next !== passwordForm.confirm) {
      setPasswordFeedback("New passwords do not match.");
      return;
    }
    setPasswordFeedback(null);
    setPasswordForm({ current: "", next: "", confirm: "" });
    setActiveModal(null);
    setStatusBanner(
      "Password requirements passed locally, but no password was changed because authentication is not connected."
    );
  }

  return (
    <AppShell
      activeNav="settings"
      title="Settings"
      subtitle="Manage your account, privacy, permissions and website preferences."
      titleIcon={<SettingsIcon />}
    >
      {statusBanner && (
        <div className="vf-status-toast" role="status">
          <span>{statusBanner}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setStatusBanner(null)}
          >
            <X />
          </button>
        </div>
      )}

      <section className="vf-settings-grid">
        <div className="vf-settings-col">
          <article className="vf-panel-card">
            <div className="vf-panel-heading">
              <ShieldCheck />
              <div>
                <h3>Account &amp; Security</h3>
                <p className="vf-panel-sub">
                  Manage your login and keep your account secure.
                </p>
              </div>
            </div>

            <div className="vf-settings-rows">
              <button
                type="button"
                className="vf-settings-row-btn"
                onClick={() => {
                  setPasswordFeedback(null);
                  setActiveModal("password");
                }}
              >
                <span className="vf-settings-row-label">
                  <Lock /> Change Password
                </span>
                <ChevronRight />
              </button>

              <div className="vf-settings-row-toggle">
                <span className="vf-settings-row-label">
                  <ShieldCheck /> Two-Factor Authentication (2FA)
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.twoFactorEnabled}
                  aria-label="Toggle Two-Factor Authentication"
                  className={`vf-switch ${
                    settings.twoFactorEnabled ? "on" : ""
                  }`}
                  onClick={() =>
                    updateSettings((prev) => ({
                      ...prev,
                      twoFactorEnabled: !prev.twoFactorEnabled,
                    }))
                  }
                >
                  <span />
                </button>
              </div>
            </div>
          </article>

          <article className="vf-panel-card">
            <div className="vf-panel-heading">
              <Database />
              <div>
                <h3>Privacy &amp; Data</h3>
                <p className="vf-panel-sub">
                  Control your data and privacy on VisionFit-AI.
                </p>
              </div>
            </div>

            <div className="vf-settings-rows">
              <button
                type="button"
                className="vf-settings-row-btn"
                onClick={() => setActiveModal("privacy")}
              >
                <span className="vf-settings-row-label">
                  <FileText /> Privacy Policy
                </span>
                <ExternalLink />
              </button>

              <button
                type="button"
                className="vf-settings-row-btn"
                onClick={handleDownloadMyData}
              >
                <span className="vf-settings-row-label">
                  <Download /> Download My Data
                </span>
                <ChevronRight />
              </button>

              <button
                type="button"
                className="vf-settings-row-btn"
                onClick={() => setActiveModal("delete-data")}
              >
                <span className="vf-settings-row-label">
                  <Trash2 /> Delete My Data
                </span>
                <ChevronRight />
              </button>

              <button
                type="button"
                className="vf-settings-row-btn danger"
                onClick={() => setActiveModal("delete-account")}
              >
                <span className="vf-settings-row-label">
                  <UserX /> Delete Account
                </span>
                <ChevronRight />
              </button>
            </div>
          </article>
        </div>

        <div className="vf-settings-col">
          <article className="vf-panel-card">
            <div className="vf-card-top-row">
              <div className="vf-panel-heading">
                <Camera />
                <div>
                  <h3>Camera Access (Web)</h3>
                  <p className="vf-panel-sub">
                    Allow this website to use your camera for real-time workout
                    tracking.
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="vf-lime-pill-btn"
                onClick={handleCheckCameraPermission}
              >
                <span>Check Permission</span>
                <ExternalLink />
              </button>
            </div>

            <div className="vf-info-callout">
              <Info />
              <span>
                {cameraState ??
                  "Camera access is managed by your browser. If blocked, allow it from your browser settings (e.g., site settings → Camera → Allow)."}
              </span>
            </div>
          </article>

          <article className="vf-panel-card">
            <div className="vf-card-top-row">
              <div className="vf-panel-heading">
                <Video />
                <div>
                  <h3>Video Processing Consent</h3>
                  <p className="vf-panel-sub">
                    Allow VisionFit-AI to process your workout videos for
                    exercise recognition, form analysis and performance
                    tracking.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={settings.videoProcessingConsent}
                aria-label="Toggle Video Processing Consent"
                className={`vf-switch ${
                  settings.videoProcessingConsent ? "on" : ""
                }`}
                onClick={() =>
                  updateSettings((prev) => ({
                    ...prev,
                    videoProcessingConsent: !prev.videoProcessingConsent,
                  }))
                }
              >
                <span />
              </button>
            </div>
          </article>

          <article className="vf-panel-card">
            <div className="vf-panel-heading">
              <Bell />
              <div>
                <h3>Notifications (Web)</h3>
                <p className="vf-panel-sub">
                  Choose how you want to receive updates from VisionFit-AI.
                </p>
              </div>
            </div>

            <div className="vf-settings-rows">
              <div className="vf-settings-row-toggle multi">
                <div className="vf-settings-row-label-col">
                  <Mail />
                  <div>
                    <strong>Email Notifications</strong>
                    <span>
                      Workout reminders, progress updates and important alerts.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.emailNotifications}
                  aria-label="Toggle Email Notifications"
                  className={`vf-switch ${
                    settings.emailNotifications ? "on" : ""
                  }`}
                  onClick={() =>
                    updateSettings((prev) => ({
                      ...prev,
                      emailNotifications: !prev.emailNotifications,
                    }))
                  }
                >
                  <span />
                </button>
              </div>

              <div className="vf-settings-row-toggle multi">
                <div className="vf-settings-row-label-col">
                  <Bell />
                  <div>
                    <strong>Browser Notifications</strong>
                    <span>
                      Receive workout reminders and key updates on this device.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.browserNotifications}
                  aria-label="Toggle Browser Notifications"
                  className={`vf-switch ${
                    settings.browserNotifications ? "on" : ""
                  }`}
                  onClick={handleToggleBrowserNotifications}
                >
                  <span />
                </button>
              </div>
            </div>
          </article>

          <article className="vf-panel-card">
            <div className="vf-card-top-row">
              <div className="vf-panel-heading">
                <Ruler />
                <div>
                  <h3>Measurement Units</h3>
                  <p className="vf-panel-sub">
                    Set your preferred units for height, weight and distance.
                  </p>
                </div>
              </div>

              <div className="vf-unit-switch" role="group" aria-label="Units">
                <button
                  type="button"
                  className={
                    settings.measurementUnit === "metric" ? "active" : ""
                  }
                  onClick={() =>
                    updateSettings((prev) => ({
                      ...prev,
                      measurementUnit: "metric",
                    }))
                  }
                >
                  Metric (cm, kg)
                </button>
                <button
                  type="button"
                  className={
                    settings.measurementUnit === "imperial" ? "active" : ""
                  }
                  onClick={() =>
                    updateSettings((prev) => ({
                      ...prev,
                      measurementUnit: "imperial",
                    }))
                  }
                >
                  Imperial (ft, lb)
                </button>
              </div>
            </div>
          </article>

          <button
            type="button"
            className="vf-panel-card vf-cookie-card"
            onClick={() => setActiveModal("cookies")}
          >
            <div className="vf-panel-heading">
              <Cookie />
              <div>
                <h3>Cookie Preferences</h3>
                <p className="vf-panel-sub">
                  Manage cookies used on VisionFit-AI.
                </p>
              </div>
            </div>
            <ChevronRight />
          </button>
        </div>
      </section>

      {activeModal && (
        <div
          className="vf-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveModal(null)}
        >
          <div className="vf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vf-modal-header">
              <h3>
                {activeModal === "password" && "Change Password"}
                {activeModal === "privacy" && "Privacy Policy"}
                {activeModal === "cookies" && "Cookie Preferences"}
                {activeModal === "delete-data" && "Delete Workout Data"}
                {activeModal === "delete-account" && "Delete Account"}
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setActiveModal(null)}
              >
                <X />
              </button>
            </div>

            {activeModal === "password" && (
              <form className="vf-modal-form" onSubmit={handlePasswordSubmit}>
                <label>
                  Current Password
                  <input
                    type="password"
                    required
                    value={passwordForm.current}
                    onChange={(e) =>
                      setPasswordForm((p) => ({ ...p, current: e.target.value }))
                    }
                  />
                </label>
                <label>
                  New Password
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={passwordForm.next}
                    onChange={(e) =>
                      setPasswordForm((p) => ({ ...p, next: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Confirm New Password
                  <input
                    type="password"
                    required
                    value={passwordForm.confirm}
                    onChange={(e) =>
                      setPasswordForm((p) => ({ ...p, confirm: e.target.value }))
                    }
                  />
                </label>
                {passwordFeedback && (
                  <p className="vf-modal-error">{passwordFeedback}</p>
                )}
                <div className="vf-modal-actions">
                  <button
                    type="button"
                    className="vf-action-secondary"
                    onClick={() => setActiveModal(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="vf-action-primary">
                    Update Password
                  </button>
                </div>
              </form>
            )}

            {activeModal === "privacy" && (
              <div className="vf-modal-copy">
                <p>
                  VisionFit-AI processes pose landmarks and joint-angle metrics
                  to evaluate exercise form and repetition counts. Raw camera
                  streams are never uploaded unless explicitly enabled by you.
                </p>
                <p>
                  You can export or delete your stored workout metrics at any
                  time from Privacy &amp; Data.
                </p>
                <div className="vf-modal-actions">
                  <button
                    type="button"
                    className="vf-action-primary"
                    onClick={() => setActiveModal(null)}
                  >
                    Got It
                  </button>
                </div>
              </div>
            )}

            {activeModal === "cookies" && (
              <div className="vf-modal-copy">
                <div className="vf-settings-row-toggle">
                  <span>Essential Session Storage</span>
                  <strong>Always On</strong>
                </div>
                <div className="vf-settings-row-toggle">
                  <span>Workout Analytics</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.cookiePreferences.analytics}
                    className={`vf-switch ${
                      settings.cookiePreferences.analytics ? "on" : ""
                    }`}
                    onClick={() =>
                      updateSettings((prev) => ({
                        ...prev,
                        cookiePreferences: {
                          ...prev.cookiePreferences,
                          analytics: !prev.cookiePreferences.analytics,
                        },
                      }))
                    }
                  >
                    <span />
                  </button>
                </div>
                <div className="vf-settings-row-toggle">
                  <span>Personalized Recommendations</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.cookiePreferences.personalization}
                    className={`vf-switch ${
                      settings.cookiePreferences.personalization ? "on" : ""
                    }`}
                    onClick={() =>
                      updateSettings((prev) => ({
                        ...prev,
                        cookiePreferences: {
                          ...prev.cookiePreferences,
                          personalization:
                            !prev.cookiePreferences.personalization,
                        },
                      }))
                    }
                  >
                    <span />
                  </button>
                </div>
                <div className="vf-modal-actions">
                  <button
                    type="button"
                    className="vf-action-primary"
                    onClick={() => setActiveModal(null)}
                  >
                    Save Preferences
                  </button>
                </div>
              </div>
            )}

            {activeModal === "delete-data" && (
              <div className="vf-modal-copy">
                <p>
                  This will clear your saved workout history from this browser.
                  Your profile and settings will remain intact.
                </p>
                <div className="vf-modal-actions">
                  <button
                    type="button"
                    className="vf-action-secondary"
                    onClick={() => setActiveModal(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="vf-stop-btn"
                    onClick={() => {
                      clearWorkoutData();
                      setActiveModal(null);
                      setStatusBanner("Your workout history data was deleted.");
                    }}
                  >
                    Delete My Data
                  </button>
                </div>
              </div>
            )}

            {activeModal === "delete-account" && (
              <div className="vf-modal-copy">
                <p>
                  This will reset your local VisionFit-AI profile, preferences,
                  and workout history back to defaults.
                </p>
                <div className="vf-modal-actions">
                  <button
                    type="button"
                    className="vf-action-secondary"
                    onClick={() => setActiveModal(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="vf-stop-btn"
                    onClick={() => {
                      resetAllData();
                      setActiveModal(null);
                      setStatusBanner(
                        "Local account data has been reset to defaults."
                      );
                    }}
                  >
                    Confirm Reset
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
