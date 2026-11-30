import { Shell, Button } from "./site";
export default function NotFound() {
  return (
    <Shell>
      <section className="section page-intro">
        <span className="eyebrow">404 · PAGE NOT FOUND</span>
        <h1>
          A different path
          <br />
          starts here.
        </h1>
        <p>
          This page isn’t available. Explore our programs or contact NeuroTech
          for guidance.
        </p>
        <Button href="/programs">Explore Programs</Button>
      </section>
    </Shell>
  );
}
