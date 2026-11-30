"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export function FlowTrails() {
  const trails = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inViewport = false;
    const update = () => setPlaying(inViewport && !document.hidden && !preference.matches);
    const observer = new IntersectionObserver(([entry]) => {
      inViewport = entry.isIntersecting;
      update();
    });
    if (trails.current) observer.observe(trails.current);
    document.addEventListener("visibilitychange", update);
    preference.addEventListener("change", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      preference.removeEventListener("change", update);
    };
  }, []);
  return <div ref={trails} className="flow-trails" data-playing={playing} aria-hidden="true"><svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" fill="none">
    <g className="flow-lines">
      <path d="M-120 490C180 490 235 110 490 290S835 570 1320 80" />
      <path d="M-120 545C220 370 280 190 535 320S940 540 1320 150" />
      <path d="M-120 400C245 640 390 155 665 265S970 470 1320 330" />
    </g>
    <g className="flow-pulses">
      <path pathLength="100" d="M-120 490C180 490 235 110 490 290S835 570 1320 80" />
      <path pathLength="100" d="M-120 400C245 640 390 155 665 265S970 470 1320 330" />
    </g>
  </svg></div>;
}

/** Enhance visible content only after hydration; every section works without JS. */
export function PageMotion() {
  const pathname = usePathname();
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let observer: IntersectionObserver | undefined;
    const elements = Array.from(document.querySelectorAll<HTMLElement>(
      ".home-pathways>a, .program-card, .method-grid article, .pathway-steps>div, .section-heading, .program-directory>a, .course-topics li, .course-layout aside"
    ));
    const reset = () => elements.forEach((element) => element.classList.remove("reveal-pending"));
    const setup = () => {
      observer?.disconnect();
      reset();
      if (preference.matches || document.documentElement.dataset.motion === "paused") return;
      observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove("reveal-pending");
            observer?.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08 });
      elements.forEach((element, index) => {
        element.style.setProperty("--reveal-delay", `${(index % 3) * 65}ms`);
        if (element.getBoundingClientRect().top >= window.innerHeight) {
          element.classList.add("reveal-pending");
          observer?.observe(element);
        }
      });
    };
    setup();
    preference.addEventListener("change", setup);
    return () => { observer?.disconnect(); preference.removeEventListener("change", setup); reset(); };
  }, [pathname]);
  return null;
}

function Beam({ name }: { name: string }) {
  return <div className={`n-beam ${name}`}>
    {["front", "back", "left", "right", "top", "bottom"].map((face) => <i key={face} className={`beam-${face}`} />)}
  </div>;
}

/** Original CSS 3D geometry: no downloaded model or external rendering runtime. */
export default function BrandSculpture() {
  const scene = useRef<HTMLDivElement>(null);
  const [reduced, setReduced] = useState(false);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(preference.matches);
    update();
    preference.addEventListener("change", update);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (scene.current) observer.observe(scene.current);
    const onVisibility = () => { if (document.hidden) setVisible(false); else if (scene.current) setVisible(scene.current.getBoundingClientRect().bottom > 0); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => { preference.removeEventListener("change", update); observer.disconnect(); document.removeEventListener("visibilitychange", onVisibility); };
  }, []);
  const stop = reduced || !visible;
  return <figure className="brand-art" aria-label="Interactive three-dimensional NeuroTech N sculpture">
    <div className="art-index"><span>NEUROTECH / A NEW PERSPECTIVE</span><span>01 — ∞</span></div>
    <div ref={scene} className="sculpture-scene" data-paused={stop}
      onPointerMove={(event) => {
        if (stop || document.documentElement.dataset.motion === "paused" || event.pointerType === "touch") return;
        const rect = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty("--pointer-x", `${((event.clientX - rect.left) / rect.width - .5) * 24}deg`);
        event.currentTarget.style.setProperty("--pointer-y", `${((event.clientY - rect.top) / rect.height - .5) * -16}deg`);
      }}
      onPointerLeave={(event) => { event.currentTarget.style.setProperty("--pointer-x", "0deg"); event.currentTarget.style.setProperty("--pointer-y", "0deg"); }}>
      <div className="art-grid" aria-hidden="true" />
      <div className="sculpture-shadow" aria-hidden="true" />
      <div className="sculpture-angle" aria-hidden="true"><div className="sculpture-float"><div className="n-sculpture">
        <Beam name="beam-a" /><Beam name="beam-b" /><Beam name="beam-c" />
      </div></div></div>
    </div>
  </figure>;
}


