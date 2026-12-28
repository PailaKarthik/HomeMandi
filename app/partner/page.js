import Link from "next/link";
import Reveal from "@/components/ui/Reveal";
import { IconArrow } from "@/components/ui/icons";
import BackButton from "@/components/ui/BackButton";
import PartnerApplyForm from "@/components/partner/PartnerApplyForm";
import { fetchRestaurants } from "@/lib/server/catalog";

export const metadata = {
  title: "Partner — Home Mandi",
  description: "Put your kitchen on Home Mandi — a short, clear look at how partnering works.",
};

const STEPS = [
  { n: "01", title: "Apply", desc: "Share your kitchen details in one short form." },
  { n: "02", title: "Review", desc: "Our admin team checks your request." },
  { n: "03", title: "Approved", desc: "Your restaurant goes live and your account gets the restaurant role." },
  { n: "04", title: "Start selling", desc: "Add dishes and manage orders from your restaurant dashboard." },
];

const PERKS = [
  { title: "Online menu", desc: "Your dishes with photos and prices, managed by you." },
  { title: "Orders in one place", desc: "Confirm, prepare and mark orders ready from your dashboard." },
  { title: "Steel thali deposit", desc: "A refundable ₹99 deposit is shown clearly on every order bill." },
  { title: "Platform coupons", desc: "Customers can apply Home Mandi coupon codes on their orders." },
];

export default async function PartnerPage() {
  const kitchenCount = (await fetchRestaurants().catch(() => [])).length;
  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center gap-3">
          <BackButton fallback="/account" />
          <h1 className="text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
            Partner with <em className="font-display font-medium italic text-accent">Home Mandi</em>
          </h1>
        </div>
      </div>

      {/* how it works */}
      <div className="mx-auto mt-12 grid max-w-5xl grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {STEPS.map((step, i) => (
          <Reveal key={step.n} delay={i * 0.06} className="h-full">
            <article className="h-full rounded-[18px] border border-ink/10 bg-card p-4 transition-colors duration-300 hover:border-accent/50 sm:p-5">
              <p className="font-display text-2xl font-semibold italic text-accent">{step.n}</p>
              <h2 className="mt-2 text-base font-extrabold tracking-tight">{step.title}</h2>
              <p className="pretty mt-1.5 text-[13px] leading-relaxed text-soft">{step.desc}</p>
            </article>
          </Reveal>
        ))}
      </div>

      {/* perks */}
      <div className="mx-auto mt-10 grid max-w-5xl grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {PERKS.map((perk, i) => (
          <Reveal key={perk.title} delay={i * 0.06} className="h-full">
            <article className="h-full rounded-[18px] border border-ink/10 bg-card p-4 sm:p-5">
              <h3 className="text-base font-extrabold tracking-tight">{perk.title}</h3>
              <p className="pretty mt-1.5 text-[13px] leading-relaxed text-soft">{perk.desc}</p>
            </article>
          </Reveal>
        ))}
      </div>

      {/* apply form */}
      <div className="mx-auto mt-10 max-w-3xl">
        <PartnerApplyForm />
      </div>

      {/* CTA */}
      <Reveal className="mx-auto mt-10 max-w-5xl">
        <div className="rounded-[24px] bg-gradient-to-r from-accent to-flame p-6 text-center text-onaccent shadow-lift sm:p-8">
          <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">Ready when you are.</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-onaccent/80">
            {kitchenCount > 0
              ? `${kitchenCount} kitchen${kitchenCount === 1 ? "" : "s"} already on board. Yours could be next.`
              : "Be the first kitchen on board."}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <a
              href="#apply"
              className="inline-flex items-center gap-2 rounded-full bg-white/95 px-5 py-3 text-sm font-bold text-flame shadow-lift transition-all hover:bg-white active:scale-95"
            >
              Apply now <IconArrow width={15} height={15} />
            </a>
            <Link
              href="/restaurants"
              className="inline-flex items-center rounded-full border border-white/60 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-white/15"
            >
              See kitchens on Home Mandi
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
