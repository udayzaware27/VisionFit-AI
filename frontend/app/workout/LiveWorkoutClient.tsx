"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  Award,
  Camera,
  CameraOff,
  Clock3,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Square,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ExerciseGlyph, ExercisePosePreview } from "@/components/PoseVisuals";
import { EXERCISES } from "@/lib/mock-data";
import {
  formatDurationLong,
  useVisionFitStore,
} from "@/lib/visionfit-store";
import type { WorkoutSessionRecord } from "@/types/visionfit";

export function LiveWorkoutClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { state, addWorkoutRecord } = useVisionFitStore();

  const requestedSlug = searchParams.get("exercise") ?? "push-up";
  const exercise = EXERCISES.find((item) => item.slug === requestedSlug);
  const selectedExercise = exercise ?? EXERCISES[0];

  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [cameraStatusMessage, setCameraStatusMessage] = useState(
    "Camera preview is not connected to AI analysis"
  );
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [isTracking, setIsTracking] = useState(true);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [reps, setReps] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const workoutSavedRef = useRef(false);

  useEffect(() => {
    if (!exercise) {
      router.replace("/exercise-selection");
    }
  }, [exercise, router]);

  // Manage live elapsed timer and simulated rep cadence while tracking.
  useEffect(() => {
    if (!isTracking) {
      return;
    }

    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [isTracking]);

  // Attempt webcam connection when cameraEnabled is true; fall back gracefully.
  useEffect(() => {
    let cancelled = false;

    if (!exercise || !cameraEnabled || !state.settings.videoProcessingConsent) {
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
        streamRef.current = null;
      }
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      return;
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "user" }, audio: false })
      .then((stream) => {
        if (cancelled) {
          for (const track of stream.getTracks()) {
            track.stop();
          }
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraStream(stream);
        setCameraStatusMessage("Webcam feed connected");
      })
      .catch(() => {
        if (!cancelled) {
          setCameraStream(null);
          setCameraStatusMessage(
            "Camera unavailable or blocked — running AI pose preview"
          );
        }
      });

    return () => {
      cancelled = true;
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
        streamRef.current = null;
      }
    };
  }, [cameraEnabled, exercise, state.settings.videoProcessingConsent]);

  const targetTotal = selectedExercise.isDurationBased
    ? selectedExercise.defaultTargetSeconds ?? 60
    : selectedExercise.defaultTargetReps;
  const currentProgressValue = selectedExercise.isDurationBased
    ? Math.min(elapsedSeconds, targetTotal)
    : Math.min(reps, targetTotal);
  const progressPercentage = Math.round(
    (currentProgressValue / Math.max(1, targetTotal)) * 100
  );
  const cameraConsentGranted = state.settings.videoProcessingConsent;
  const showLiveFeed =
    cameraEnabled &&
    cameraConsentGranted &&
    cameraStream?.active === true;
  const displayedCameraMessage =
    cameraEnabled && !cameraConsentGranted
      ? "Enable video processing consent in Settings to use the camera"
      : cameraStatusMessage;

  function handleToggleCamera() {
    if (cameraEnabled) {
      setCameraStream(null);
      setCameraStatusMessage("Camera turned off");
    } else if (!state.settings.videoProcessingConsent) {
      setCameraStatusMessage(
        "Enable video processing consent in Settings to use the camera"
      );
      return;
    }
    setCameraEnabled((prev) => !prev);
  }

  function handleSimulateRep() {
    if (!isTracking) {
      return;
    }
    setReps((prev) => prev + 1);
    setSessionMessage(null);
  }

  function handleStopWorkout() {
    if (!exercise || workoutSavedRef.current) {
      return;
    }
    if (exercise.isDurationBased ? elapsedSeconds === 0 : reps === 0) {
      setSessionMessage(
        exercise.isDurationBased
          ? "Hold for at least one second before saving this session."
          : "Log at least one rep before saving this session."
      );
      return;
    }
    workoutSavedRef.current = true;
    setIsTracking(false);
    const performedAt = new Date();
    const recordId = `wk_live_${Date.now()}`;
    const newRecord: WorkoutSessionRecord = {
      id: recordId,
      exerciseSlug: exercise.slug,
      exerciseName: exercise.name,
      category: exercise.category,
      performedAt: performedAt.toISOString(),
      displayDate: performedAt.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      }),
      displayTime: performedAt.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      totalReps: exercise.isDurationBased ? 0 : reps,
      durationSeconds: elapsedSeconds,
      isDurationBased: exercise.isDurationBased,
      avgFormScore: null,
      estCalories: null,
      goodReps: null,
      needsImprovementReps: null,
      repScores: [],
      formBreakdown: null,
      insights: [],
    };

    addWorkoutRecord(newRecord);
    router.push(
      `/workout/results?id=${encodeURIComponent(recordId)}&exercise=${encodeURIComponent(exercise.slug)}`
    );
  }

  return (
    <AppShell
      activeNav="workout"
      pageClassName="vf-route-live"
      title={`Live Workout – ${selectedExercise.name}`}
      subtitle="Camera preview and manual rep logging; AI analysis is not connected yet."
      backHref="/exercise-selection"
      backLabel="Back to Choose a Workout"
      underlineTitle
    >
      <div className="vf-live-grid">
        <div className="vf-camera-stage">
          <div className="vf-camera-top-bar">
            <button
              type="button"
              className={`vf-cam-pill ${cameraEnabled ? "on" : "off"}`}
              onClick={handleToggleCamera}
            >
              {cameraEnabled && cameraConsentGranted ? (
                <Camera />
              ) : (
                <CameraOff />
              )}
              <span>
                Camera:{" "}
                {cameraEnabled && cameraConsentGranted
                  ? "ON"
                  : "OFF"}
              </span>
            </button>

            <span
              className={`vf-tracking-pill ${isTracking ? "active" : "paused"}`}
            >
              <span className="vf-tracking-dot" />
              {isTracking ? "Session Active" : "Paused"}
            </span>
          </div>

          <span className="vf-bracket tl" aria-hidden="true" />
          <span className="vf-bracket tr" aria-hidden="true" />
          <span className="vf-bracket bl" aria-hidden="true" />
          <span className="vf-bracket br" aria-hidden="true" />

          {showLiveFeed ? (
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="vf-camera-video"
            />
          ) : (
            <div className="vf-camera-sim-wrap">
              <ExercisePosePreview slug={selectedExercise.slug} />
            </div>
          )}

          <div className="vf-camera-bottom-bar">
            <span className="vf-camera-hint">{displayedCameraMessage}</span>
            {!selectedExercise.isDurationBased && (
              <button
                type="button"
                className="vf-sim-rep-btn"
                onClick={handleSimulateRep}
                disabled={!isTracking}
              >
                <Plus />
                <span>Log Rep Manually</span>
              </button>
            )}
          </div>
        </div>

        <aside className="vf-live-sidebar">
          <div className="vf-live-header-card">
            <div className="vf-live-ex-info">
              <span className="vf-live-ex-icon">
                <ExerciseGlyph slug={selectedExercise.slug} />
              </span>
              <div>
                <strong>{selectedExercise.name}</strong>
                <span>{selectedExercise.category}</span>
              </div>
            </div>

            <div className="vf-live-timer">
              <Clock3 />
              <span>{formatDurationLong(elapsedSeconds)}</span>
            </div>
          </div>

          <div className="vf-live-kpi-row">
            <div className="vf-live-kpi-card">
              <RefreshCw className="vf-kpi-lime-icon" />
              <span className="vf-kpi-label">
                {selectedExercise.isDurationBased ? "Hold Time" : "Repetitions"}
              </span>
              <strong className="vf-kpi-big-num">
                {selectedExercise.isDurationBased ? `${elapsedSeconds}s` : reps}
              </strong>
            </div>

            <div className="vf-live-kpi-card">
              <Award className="vf-kpi-lime-icon" />
              <span className="vf-kpi-label">Form Score</span>
              <div className="vf-kpi-ring-row">
                <strong className="vf-kpi-score-num">—</strong>
              </div>
            </div>
          </div>

          <div className="vf-feedback-card">
            <div className="vf-feedback-heading">
              <Activity />
              <h3>Live Form Feedback</h3>
            </div>

            <ul className="vf-feedback-list">
              <li className="vf-feedback-item">
                <AlertCircle />
                <span>
                  AI form analysis is not connected yet. This camera is a
                  preview; log repetitions manually for now.
                </span>
              </li>
            </ul>
          </div>

          <div className="vf-live-controls">
            <button
              type="button"
              className="vf-pause-btn"
              onClick={() => setIsTracking((prev) => !prev)}
            >
              {isTracking ? <Pause /> : <Play />}
              <span>{isTracking ? "Pause" : "Resume"}</span>
            </button>

            <button
              type="button"
              className="vf-stop-btn"
              onClick={handleStopWorkout}
            >
              <Square />
              <span>Stop Workout</span>
            </button>
          </div>
          {sessionMessage && (
            <p className="vf-empty-state" role="alert">
              {sessionMessage}
            </p>
          )}
        </aside>
      </div>

      <section className="vf-workout-progress-wrap" aria-label="Workout progress">
        <div className="vf-progress-track">
          <div
            className="vf-progress-fill"
            style={{ width: `${Math.min(100, progressPercentage)}%` }}
          />
        </div>
        <div className="vf-progress-labels">
          <span>Workout Progress</span>
          <strong>
            {currentProgressValue} / {targetTotal}{" "}
            {selectedExercise.isDurationBased ? "sec" : "reps"}
          </strong>
        </div>
      </section>
    </AppShell>
  );
}
