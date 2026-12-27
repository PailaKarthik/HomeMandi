import OfferCard from "@/components/cards/OfferCard";
import Reveal from "@/components/ui/Reveal";
import { fetchCoupons } from "@/lib/server/catalog";
import { IconCheck } from "@/components/ui/icons";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Offers — Home Mandi",
  description: "Live Home Mandi coupon codes — copy a code and apply it at checkout.",
};

const RULES = [
  "You can use only one coupon code per order. The discount is applied to your bill at checkout.",
  "Percent coupons have a maximum discount limit. Flat coupons need a minimum order value.",
  "The steel thali deposit is extra and fully refundable — it is not part of the discount.",
];

export default async function OffersPage() {
  const OFFERS = await fetchCoupons();
  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <div className="mx-auto max-w-3xl text-center">
        <p className="eyebrow justify-center">
          <span aria-hidden className="h-px w-8 bg-accent" /> Live offers
          <span aria-hidden className="h-px w-8 bg-accent" />
        </p>
        <h1 className="balance mt-2 text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">
          Offers
        </h1>
        <p className="pretty mx-auto mt-5 max-w-xl text-lg leading-relaxed text-soft">
          {OFFERS.length > 0
            ? `${OFFERS.length} active coupon${OFFERS.length === 1 ? "" : "s"} right now. Copy a code and apply it at checkout.`
            : "New coupons land here as soon as they're live."}
        </p>
      </div>

      {OFFERS.length === 0 ? (
        <p className="mx-auto mt-14 max-w-md rounded-[20px] border border-dashed border-ink/20 bg-card p-8 text-center text-sm font-semibold text-soft">
          No offers right now. Please check back later, or browse the food menu.
        </p>
      ) : (
      <div className="mt-8 grid grid-cols-2 items-stretch gap-3 sm:gap-6 xl:grid-cols-4">
        {OFFERS.map((offer, i) => (
          <Reveal key={offer.code} delay={i * 0.07} className="h-full">
            <OfferCard offer={offer} compact />
          </Reveal>
        ))}
      </div>
      )}

      <Reveal className="mx-auto mt-8 max-w-3xl">
        <div className="rounded-[20px] border border-ink/10 bg-card p-7 sm:p-8">
          <h2 className="text-lg font-extrabold tracking-tight">How offers work</h2>
          <ul className="mt-4 space-y-3">
            {RULES.map((rule) => (
              <li key={rule} className="flex items-start gap-3 text-[15px] font-semibold leading-relaxed text-soft">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent/15 text-accent">
                  <IconCheck width={13} height={13} />
                </span>
                <span className="pretty">{rule}</span>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}
