"use client";
import { useState, useEffect } from "react";
export default function ProgramVisual({ slug }: { slug: string }) {
  const [active, setActive] = useState(0),
    [run, setRun] = useState(0),
    [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setPlaying(false), 1250);
    return () => clearTimeout(timer);
  }, [playing, run]);
  const items =
    slug === "python"
      ? [
          ["Concept", "Understand a programming concept."],
          ["Practice", "Apply it in a focused exercise."],
          ["Project", "Combine ideas in a small project."],
          ["Presentation", "Explain how your solution works."],
        ]
      : slug === "ai-ml"
        ? [
            ["Input data", "Prepare data and consider its features."],
            ["Model", "Learn patterns using a basic algorithm."],
            ["Output", "Evaluate the results and their limitations."],
          ]
        : [
            [
              "Quantitative aptitude",
              "Practice numerical questions and interpretation.",
            ],
            [
              "Logical reasoning",
              "Explore patterns and logical relationships.",
            ],
            ["Problem-solving", "Choose and explain a solution strategy."],
            [
              "Interview preparation",
              "Practice explaining your approach clearly.",
            ],
          ];
  return (
    <section
      className="mini-learning"
      aria-label="Explore the learning process"
    >
      <h3>
        {slug === "data-analytics"
          ? "From data to insight"
          : "Explore the learning process"}
      </h3>
      {slug === "data-analytics" ? (
        <>
          <p>
            A symbolic illustration of organizing data into a chart—not real
            training results.
          </p>
          <div
            key={run}
            className={"demo-bars " + (playing ? "playing" : "")}
            aria-hidden="true"
            onAnimationEnd={() => setPlaying(false)}
          >
            {[35, 65, 48, 85].map((h, i) => (
              <span
                key={i}
                style={
                  { height: h + "%", "--bar": h + "%" } as React.CSSProperties
                }
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setRun(run + 1);
              setPlaying(true);
            }}
          >
            {run ? "Replay illustration" : "Play illustration"}
          </button>
        </>
      ) : (
        <>
          <div className="mini-options">
            {items.map(([title], i) => (
              <button
                key={title}
                type="button"
                aria-pressed={i === active}
                onClick={() => setActive(i)}
              >
                {title}
              </button>
            ))}
          </div>
          <p role="status">{items[active][1]}</p>
        </>
      )}
    </section>
  );
}
