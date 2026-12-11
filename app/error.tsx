"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="mx-auto max-w-3xl px-5 pb-24 pt-40 text-center">
      <p className="eyebrow !text-solar">Something went wrong</p>
      <h1 className="mt-4 font-display text-5xl font-semibold">A node failed to load.</h1>
      <p className="mt-4 text-star/75">Please try again. If it keeps happening, tell us in the official WhatsApp community.</p>
      <button onClick={reset} className="btn btn-primary mt-8">Try again</button>
    </section>
  );
}
