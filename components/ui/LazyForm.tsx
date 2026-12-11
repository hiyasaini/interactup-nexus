"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

/**
 * Forms pull in React Hook Form + Zod (~200 KB). They live far down their pages, so they
 * are downloaded only when the visitor scrolls near them — keeping first paint fast.
 */
const loaders = {
  proposal: dynamic(() => import("@/features/immersion/ProposalForm").then((m) => m.ProposalForm), { ssr: false, loading: () => <Skeleton /> }),
  startup: dynamic(() => import("@/features/build-lab/StartupForm").then((m) => m.StartupForm), { ssr: false, loading: () => <Skeleton /> }),
  partner: dynamic(() => import("@/features/partners/PartnerForm").then((m) => m.PartnerForm), { ssr: false, loading: () => <Skeleton /> }),
};

function Skeleton() {
  return <div className="card h-[560px] animate-pulse" role="status" aria-label="Loading form" />;
}

export function LazyForm({ form }: { form: keyof typeof loaders }) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Open directly if the page was opened at the form's anchor
    if (window.location.hash && el.closest(window.location.hash)) { setShow(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShow(true); io.disconnect(); } }, { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const Form = loaders[form];
  return <div ref={ref} className="min-h-[560px]">{show ? <Form /> : <Skeleton />}</div>;
}
