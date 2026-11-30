"use client";

import { useEffect, useRef } from "react";
import { Compass, ClipboardCheck, BookOpen, Code2, Layers, BadgeCheck } from "lucide-react";

const stageIcons = [Compass, ClipboardCheck, BookOpen, Code2, Layers, BadgeCheck];

const steps = [
  ["Awareness", "Discover your direction", "Explore the programme and choose your starting point."],
  ["Registration", "Plan your learning", "Confirm the course, schedule and fees."],
  ["Training", "Build a strong foundation", "Learn core concepts through live lessons and demonstrations."],
  ["Practice", "Put knowledge to work", "Practise with guided exercises."],
  ["Project", "Connect the pieces", "Apply your skills to a guided project."],
  ["Evaluation", "Reflect and present", "Review your progress and present your work."],
];

export default function LearningTimeline() {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const root = list.current;
    if (!root) return;
    const rows = Array.from(root.querySelectorAll<HTMLElement>(".learning-stage"));
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.remove("stage-pending");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .2 });
    const update = () => {
      frame = 0;
      const still = preference.matches || document.documentElement.dataset.motion === "paused";
      const bounds = root.getBoundingClientRect();
      const position = window.innerHeight * .65;
      const progress = Math.max(0, Math.min(1, (position - bounds.top) / bounds.height));
      root.style.setProperty("--journey-progress", still ? "1" : String(progress));
      rows.forEach(row => {
        row.classList.toggle("stage-reached", still || row.getBoundingClientRect().top + 48 < position);
        if (still) row.classList.remove("stage-pending");
      });
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    rows.forEach(row => {
      if (!preference.matches && document.documentElement.dataset.motion !== "paused" && row.getBoundingClientRect().top > window.innerHeight) row.classList.add("stage-pending");
      observer.observe(row);
    });
    const settings = new MutationObserver(schedule);
    settings.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    preference.addEventListener("change", schedule);
    update();
    return () => {
      observer.disconnect(); settings.disconnect(); cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule);
      preference.removeEventListener("change", schedule);
      rows.forEach(row => row.classList.remove("stage-pending"));
    };
  }, []);
  return <ol ref={list} className="learning-scroll-timeline" aria-label="Six-step learning journey">
    {steps.map(([title, , description], index) => { const Icon = stageIcons[index]; return <li key={title} id={`learning-stage-${index + 1}`} className="learning-stage">
      <span className="stage-marker" aria-hidden="true"><i /></span>
      <article className="stage-card">
        <div className="stage-meta"><Icon size={23} strokeWidth={1.5} aria-hidden="true" /><span>{String(index + 1).padStart(2, "0")}</span></div>
        <h2>{title}</h2><p>{description}</p>
      </article>
    </li>; })}
  </ol>;
}
