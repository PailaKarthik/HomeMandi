import { Outfit, Fraunces } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/providers/CartProvider";
import { AuthProvider } from "@/providers/AuthProvider";
import SmoothScroll from "@/providers/SmoothScroll";
import Navbar from "@/components/layout/Navbar";
import NavProgress from "@/components/layout/NavProgress";
import TopOfferStrip from "@/components/layout/TopOfferStrip";
import Footer from "@/components/layout/Footer";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import { fetchCoupons } from "@/lib/server/catalog";
import { cookies } from "next/headers";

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
  title: "Home Mandi — Order Food Online",
  description:
    "Order mandi, biryani and more from local restaurants near you.",
};

/** Runs before first paint: restores the saved theme (default: dark). */
const themeScript = `(function(){try{var t=localStorage.getItem('hm-theme');document.documentElement.classList.toggle('dark', t!=='light');}catch(e){}})();`;

export default async function RootLayout({ children }) {
  const offers = await fetchCoupons().catch(() => []);
  const hasStrip = offers.length > 0;
  // Admins get the pure dashboard shell — no storefront footer/product chrome.
  const isAdmin = (await cookies()).get("hm-user-role")?.value === "admin";
  return (
    <html lang="en" className={`dark ${outfit.variable} ${fraunces.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <AuthProvider>
          <CartProvider>
            <SmoothScroll>
              <NavProgress />
              {!isAdmin && <TopOfferStrip offers={offers} />}
              <Navbar stripOffset={hasStrip && !isAdmin} />
              <main>{children}</main>
              {/* clearance so the fixed mobile dock never covers page endings */}
              <div aria-hidden className="h-24 md:hidden" />
              {!isAdmin && <Footer />}
            </SmoothScroll>
            {/* outside the scroll container so nothing can ever move it */}
            <MobileBottomNav />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
