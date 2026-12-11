import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/PageIntro";
import { ProfileForge } from "@/features/profile-forge/ProfileForge";

export const metadata: Metadata = {
  title: "Profile Forge — turn real wins into a LinkedIn post",
  description: "Pick an InteractUp accomplishment, describe it in a sentence and get an editable LinkedIn post and graphic.",
};

export default function ProfileForgePage() {
  return (
    <>
      <PageIntro
        accent="cyan"
        eyebrow="GROW · Profile Forge"
        title={<>Real wins, <span className="text-cyan">told well.</span></>}
        lede="The LinkedIn Portfolio Builder, rebuilt. Your post is built only from what you write — no invented numbers, titles or achievements — and you can edit every word."
      />
      <section className="shell"><ProfileForge /></section>
    </>
  );
}
