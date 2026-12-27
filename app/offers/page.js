import OfferCard from "@/components/cards/OfferCard";
import Reveal from "@/components/ui/Reveal";
import { fetchCoupons } from "@/lib/server/catalog";
import { IconCheck } from "@/components/ui/icons";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Offers — Home Mandi",
  description: "Demo offers from the Home Mandi kitchens — copy a code and imagine the savings.",
};

const RULES = [
  "Restaurant offers always beat platform coupons when both could apply — the better deal for you wins automatically.",
  "Steel thali deposits are refundable money, never part of the discount math.",
  "In this demo, codes are for exploring the design — nothing is redeemed or sent anywhere.",
];

export default async function OffersPage() {
  const OFFERS = await fetchCoupons();
  return (
    <section className="shell pb-20 pt-24 sm:pt-32">
      <div className="mx-auto max-w-3xl text-center">
        <p className="eyebrow justify-center">
          <span aria-hidden className="h-px w-8 bg-accent" /> Demo offers
          <span aria-hidden className="h-px w-8 bg-accent" />
        </p>
        <h1 className="balance mt-4 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
          Offers worth a{" "}
          <em className="font-display font-medium italic text-accent">second helping</em>
        </h1>
        <p className="pretty mx-auto mt-5 max-w-xl text-lg leading-relaxed text-soft">
          Four little treats from the demo kitchens. Copy a code, feel the savings —
          this is a front-end demo, so no real redemption happens.
        </p>
      </div>

      <div className="mt-14 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {OFFERS.map((offer, i) => (
          <Reveal key={offer.code} delay={i * 0.07} className="h-full">
            <OfferCard offer={offer} />
          </Reveal>
        ))}
      </div>

      <Reveal className="mx-auto mt-14 max-w-3xl">
        <div className="rounded-[20px] border border-ink/10 bg-card p-7 sm:p-8">
          <h2 className="text-lg font-extrabold tracking-tight">How offers worked in the original</h2>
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
