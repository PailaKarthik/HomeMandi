import OfferCard from "@/components/cards/OfferCard";
import Reveal from "@/components/ui/Reveal";
import { fetchCoupons } from "@/lib/server/catalog";
import { IconCheck } from "@/components/ui/icons";
import BackButton from "@/components/ui/BackButton";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Offers — Home Mandi",
  description: "Live Home Mandi coupon codes — copy a code and apply it at checkout.",
};

const RULES = [
  {
    title: "One coupon per order",
    text: "Use only one coupon code on an order. The discount is worked out on your bill at checkout.",
  },
  {
    title: "Limits apply",
    text: "Percent coupons have a maximum discount. Flat coupons need a minimum order value.",
  },
  {
    title: "Thali deposit is extra",
    text: "The steel thali deposit is fully refundable. It is not part of the discount.",
  },
];

export default async function OffersPage() {
  const OFFERS = await fetchCoupons();
  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <div className="mx-auto max-w-6xl">
        {/* header: title left, live count right on laptop */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BackButton fallback="/" />
            <h1 className="text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
              Offers
            </h1>
          </div>
          {OFFERS.length > 0 && (
            <span className="rounded-full border border-accent/30 bg-accent/10 px-3.5 py-1.5 text-xs font-extrabold text-accent">
              {OFFERS.length} live offer{OFFERS.length === 1 ? "" : "s"}
            </span>
          )}
        </div>

        {OFFERS.length === 0 ? (
          <p className="mx-auto mt-14 max-w-md rounded-[20px] border border-dashed border-ink/20 bg-card p-8 text-center text-sm font-semibold text-soft">
            No offers right now. Please check back later, or browse the food menu.
          </p>
        ) : (
          <>
            {/* mobile / tablet: compact 2-column grid */}
            <div className="mt-6 grid grid-cols-2 items-stretch gap-3 sm:mt-8 sm:gap-4 lg:hidden">
              {OFFERS.map((offer, i) => (
                <Reveal key={offer.code} delay={i * 0.07} className="h-full">
                  <OfferCard offer={offer} compact />
                </Reveal>
              ))}
            </div>

            {/* laptop: neat 3-column grid of full cards */}
            <div className="mt-8 hidden gap-5 lg:grid lg:grid-cols-3 xl:grid-cols-4">
              {OFFERS.map((offer, i) => (
                <Reveal key={offer.code} delay={(i % 3) * 0.06} className="h-full">
                  <OfferCard offer={offer} />
                </Reveal>
              ))}
            </div>
          </>
        )}

        {/* how offers work: 3 tidy cards in a row on laptop */}
        <Reveal className="mt-8 sm:mt-10">
          <div className="rounded-[20px] border border-ink/10 bg-card p-6 sm:p-7">
            <h2 className="text-lg font-extrabold tracking-tight">How offers work</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-3 sm:gap-6">
              {RULES.map((rule) => (
                <div key={rule.title} className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent/15 text-accent">
                    <IconCheck width={14} height={14} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold tracking-tight">{rule.title}</h3>
                    <p className="pretty mt-1 text-[13px] leading-relaxed text-soft">{rule.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
