import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-3xl px-5 pb-24 pt-40 text-center">
      <p className="eyebrow">404 · Node not found</p>
      <h1 className="mt-4 font-display text-6xl font-semibold">This connection doesn&apos;t exist.</h1>
      <p className="mt-4 text-star/75">The page may have moved, or the link is incomplete.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/" className="btn btn-primary">Back to the network</Link>
        <Link href="/explore" className="btn btn-ghost">NEXUS Explorer</Link>
      </div>
    </section>
  );
}
