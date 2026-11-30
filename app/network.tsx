"use client";
import { useEffect, useRef, useState } from "react";
import { Code2, BarChart3, BrainCircuit, Shapes } from "lucide-react";
import { programs } from "./content";
import type { NetworkController } from "./network-renderer";
const icons = [Code2, BarChart3, BrainCircuit, Shapes];
type DeviceNavigator = Navigator & {
  deviceMemory?: number;
  connection?: EventTarget & { saveData?: boolean };
};
export default function LearningNetwork() {
  const root = useRef<HTMLElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    controller = useRef<NetworkController | null>(null);
  const [selected, setSelected] = useState<number | null>(null),
    [second, setSecond] = useState(false),
    [staticChoice, setStaticChoice] = useState(false),
    [level, setLevel] = useState(0),
    [ready, setReady] = useState(false),
    [blocked, setBlocked] = useState(false),
    [small, setSmall] = useState(false);
  const gesture = useRef({ x: 0, y: 0, moved: false });
  useEffect(() => {
    try {
      setStaticChoice(
        localStorage.getItem("neurotech-static") === "yes" ||
          localStorage.getItem("neurotech-motion") === "off",
      );
    } catch {}
    setReady(true);
    const media = matchMedia("(max-width:389px)");
    const resize = () => setSmall(media.matches);
    resize();
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, []);
  useEffect(() => {
    if (!ready) return;
    let cleanup: (() => void) | undefined,
      cancelled = false;
    const motion = matchMedia("(prefers-reduced-motion: reduce)"),
      nav = navigator as DeviceNavigator;
    let timer: ReturnType<typeof setTimeout>;
    let generation = 0;
    const setup = () => {
      const current = ++generation;
      cleanup?.();
      controller.current = null;
      setLevel(0);
      clearTimeout(timer);
      const limited = motion.matches || !!nav.connection?.saveData;
      setBlocked(limited);
      if (staticChoice || limited) return;
      timer = setTimeout(async () => {
        try {
          const { renderNetwork } = await import("./network-renderer");
          if (cancelled || current !== generation || !canvas.current) return;
          const constrained =
            (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) ||
            nav.hardwareConcurrency <= 2;
          const phone = matchMedia(
            "(max-width:767px), (pointer:coarse)",
          ).matches;
          const c = renderNetwork(canvas.current, {
            level: constrained ? 1 : 2,
            canPromote: !phone && !constrained,
            onLevel: setLevel,
          });
          if (!c) {
            setLevel(0);
            return;
          }
          controller.current = c;
          cleanup = () => c.dispose();
        } catch {
          setLevel(0);
        }
      }, 180);
    };
    setup();
    motion.addEventListener("change", setup);
    nav.connection?.addEventListener("change", setup);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      cleanup?.();
      motion.removeEventListener("change", setup);
      nav.connection?.removeEventListener("change", setup);
    };
  }, [ready, staticChoice]);
  useEffect(() => {
    controller.current?.select(selected !== null);
  }, [selected, level]);
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setSelected(null);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  function toggle() {
    setStaticChoice((v) => {
      try {
        localStorage.setItem("neurotech-static", v ? "no" : "yes");
        localStorage.removeItem("neurotech-motion");
      } catch {}
      return !v;
    });
  }
  const chosen = selected === null ? null : programs[selected];
  return (
    <section
      ref={root}
      className="learning-explorer"
      aria-label="Explore our learning areas"
      data-quality={level}
      onKeyDown={(e) => {
        if (e.key === "Escape") setSelected(null);
      }}
    >
      <p className="sr-only" id="network-description">
        Python, Data Analytics, AI and Machine Learning, and Aptitude are
        connected by practical learning. Select a node to learn more, or use the
        program links below.
      </p>
      <div className="network-toolbar">
        <span>
          {level === 3
            ? "Enhanced view"
            : level === 2
              ? "Comfort view"
              : level === 1
                ? "Minimal view"
                : "Static view"}
        </span>
        <button
          type="button"
          onClick={toggle}
          aria-pressed={staticChoice}
          aria-controls="learning-scene"
        >
          {staticChoice ? "Use automatic view" : "Use static view"}
        </button>
      </div>
      {blocked && (
        <p className="scene-preference">
          Static view follows your motion or data-saving preference.
        </p>
      )}
      <div
        className="network"
        id="learning-scene"
        aria-describedby="network-description"
        onPointerDown={(e) => {
          gesture.current = { x: e.clientX, y: e.clientY, moved: false };
        }}
        onPointerMove={(e) => {
          if (
            Math.hypot(
              e.clientX - gesture.current.x,
              e.clientY - gesture.current.y,
            ) > 10
          )
            gesture.current.moved = true;
        }}
      >
        <svg
          className="network-grid"
          viewBox="0 0 500 400"
          fill="none"
          aria-hidden="true"
        >
          <ellipse
            cx="250"
            cy="200"
            rx="203"
            ry="91"
            transform="rotate(-30 250 200)"
            stroke="#3989b2"
          />
          <ellipse
            cx="250"
            cy="200"
            rx="191"
            ry="103"
            transform="rotate(28 250 200)"
            stroke="#2875b1"
          />
          {level === 0 && (
            <>
              <circle
                cx="250"
                cy="200"
                r="87"
                fill="#e6f6ff"
                stroke="#16d7e6"
              />
              <ellipse cx="250" cy="200" rx="87" ry="29" stroke="#208fb8" />
              <ellipse cx="250" cy="200" rx="30" ry="87" stroke="#208fb8" />
            </>
          )}
        </svg>
        <canvas
          ref={canvas}
          aria-hidden="true"
          style={{ visibility: level ? "visible" : "hidden" }}
        />
        <div className="core-label">
          <strong>LEARNING</strong>
          <span>THROUGH PRACTICE</span>
        </div>
        {programs.map((p, i) => {
          const Icon = icons[i];
          const hidden = small && (second ? i < 2 : i >= 2);
          return (
            <button
              type="button"
              hidden={hidden}
              key={p.slug}
              className={
                "network-node node-" + i + (selected === i ? " selected" : "")
              }
              aria-pressed={selected === i}
              aria-controls="network-selection"
              onClick={(e) => {
                if (e.detail === 0 || !gesture.current.moved) setSelected(i);
              }}
            >
              <Icon size={23} />
              <span>{p.short}</span>
            </button>
          );
        })}
      </div>
      {small && (
        <button
          className="more-areas"
          type="button"
          onClick={() => {
            setSecond(!second);
            setSelected(null);
          }}
        >
          {second ? "Python & Analytics" : "More learning areas"}{" "}
          <span aria-hidden="true">↔</span>
        </button>
      )}
      <div className="network-selection" id="network-selection">
        <p role="status" aria-live="polite">
          {chosen
            ? chosen.description
            : "Select a learning area to explore your next step."}
        </p>
        {chosen && (
          <a href={"/programs/" + chosen.slug}>View {chosen.short} Program ↗</a>
        )}
      </div>
      <nav className="network-links" aria-label="All learning areas">
        {programs.map((p) => (
          <a href={"/programs/" + p.slug} key={p.slug}>
            {p.short} ↗
          </a>
        ))}
      </nav>
    </section>
  );
}
