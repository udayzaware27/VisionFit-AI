import Image from "next/image";
import type { ExerciseSlug } from "@/types/visionfit";

const EXERCISE_IMAGE_SRC: Record<ExerciseSlug, string> = {
  "push-up": "/assets/exercises/push-up.jpg",
  squat: "/assets/exercises/squat.jpg",
  plank: "/assets/exercises/plank.jpg",
  lunge: "/assets/exercises/lunge.jpg",
  "jumping-jack": "/assets/exercises/jumping-jack.jpg",
};

const EXERCISE_ALT: Record<ExerciseSlug, string> = {
  "push-up": "Athlete performing a push-up with AI pose tracking",
  squat: "Athlete performing a squat with AI pose tracking",
  plank: "Athlete holding a forearm plank with AI pose tracking",
  lunge: "Athlete performing a forward lunge with AI pose tracking",
  "jumping-jack": "Athlete performing a jumping jack with AI pose tracking",
};

const EXERCISE_NAME: Record<ExerciseSlug, string> = {
  "push-up": "Push-Up",
  squat: "Squat",
  plank: "Plank",
  lunge: "Lunge",
  "jumping-jack": "Jumping Jack",
};

export function ExercisePosePreview({
  slug,
  variant = "good",
}: {
  slug: ExerciseSlug;
  variant?: "good" | "issue";
}) {
  return (
    <div
      className={`vf-exercise-img-wrap ${variant === "issue" ? "issue" : ""}`}
    >
      <Image
        src={EXERCISE_IMAGE_SRC[slug]}
        alt={EXERCISE_ALT[slug]}
        fill
        sizes="(max-width: 900px) 100vw, 480px"
        className="vf-exercise-photo"
      />
      <span className="vf-exercise-image-name">{EXERCISE_NAME[slug]}</span>
      {variant === "issue" && (
        <div className="vf-issue-tint" aria-hidden="true" />
      )}
    </div>
  );
}

export function ExerciseGlyph({ slug }: { slug: ExerciseSlug }) {
  return (
    <svg
      viewBox="0 0 36 36"
      className="vf-exercise-glyph"
      aria-hidden="true"
    >
      {slug === "push-up" || slug === "plank" ? (
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="27" cy="14" r="2.6" fill="currentColor" />
          <polyline points="5,25 16,19 24,17 24,25" />
          <line x1="24" y1="17" x2="29" y2="25" />
        </g>
      ) : slug === "squat" || slug === "lunge" ? (
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="19" cy="8" r="2.6" fill="currentColor" />
          <polyline points="14,28 14,20 22,19 18,12 24,14" />
        </g>
      ) : (
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="18" cy="8" r="2.6" fill="currentColor" />
          <line x1="18" y1="12" x2="18" y2="21" />
          <polyline points="11,14 18,15 25,10" />
          <polyline points="13,29 18,21 23,29" />
        </g>
      )}
    </svg>
  );
}
