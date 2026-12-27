import { Outfit, Fraunces } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/providers/CartProvider";
import { AuthProvider } from "@/providers/AuthProvider";
import SmoothScroll from "@/providers/SmoothScroll";
import Preloader from "@/components/layout/Preloader";
import Navbar from "@/components/layout/Navbar";
import TopOfferStrip from "@/components/layout/TopOfferStrip";
import Footer from "@/components/layout/Footer";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import { fetchCoupons } from "@/lib/server/catalog";

/** Outfit — the single default voice of the whole site. */
const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

/** Fraunces italic — used sparingly, only for royal accent words. */
const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["italic", "normal"],
  weight: ["400", "500", "600"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata = {
  title: "Home Mandi — Royal Mandi, Smart Return",
  description:
    "Slow-cooked royal mandi, saffron-layered rice and a steel-thali return system — real accounts, menus and orders from live local kitchens.",
};

/** Runs before first paint: restores the saved theme (default: dark). */
const themeScript = `(function(){try{var t=localStorage.getItem('hm-theme');document.documentElement.classList.toggle('dark', t!=='light');}catch(e){}})();`;

export default async function RootLayout({ children }) {
  const offers = await fetchCoupons().catch(() => []);
  const hasStrip = offers.length > 0;
  return (
    <html lang="en" className={`dark ${outfit.variable} ${fraunces.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <AuthProvider>
          <CartProvider>
            <SmoothScroll>
              <Preloader />
              <TopOfferStrip offers={offers} />
              <Navbar stripOffset={hasStrip} />
              <main className={hasStrip ? "pt-12 sm:pt-[52px]" : undefined}>{children}</main>
              {/* clearance so the fixed mobile dock never covers page endings */}
              <div aria-hidden className="h-24 md:hidden" />
              <Footer />
            </SmoothScroll>
            {/* outside SmoothScroll so page/ScrollTrigger animations can never move it */}
            <MobileBottomNav />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
