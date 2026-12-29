import { Outfit } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/providers/CartProvider";
import { AuthProvider } from "@/providers/AuthProvider";
import Navbar from "@/components/layout/Navbar";
import NavProgress from "@/components/layout/NavProgress";
import TopOfferStrip from "@/components/layout/TopOfferStrip";
import Footer from "@/components/layout/Footer";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import { fetchCoupons } from "@/lib/server/catalog";
import { cookies } from "next/headers";

// One font for the whole site (self-hosted by Next.js, swap display).
const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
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
  // Staff (admin/restaurant/delivery) get the pure dashboard shell —
  // no offers strip, footer or other storefront chrome.
  const rawRole = ((await cookies()).get("hm-user-role")?.value || "").trim().toLowerCase();
  const isAdmin = rawRole === "admin";
  const isStaff = isAdmin || rawRole === "restaurant" || rawRole === "delivery";
  return (
    <html lang="en" className={`dark ${outfit.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <AuthProvider>
          <CartProvider>
            <NavProgress />
            {!isStaff && <TopOfferStrip offers={offers} />}
            <Navbar stripOffset={hasStrip && !isStaff} />
            <main>{children}</main>
            {/* clearance so the fixed mobile dock never covers page endings */}
            <div aria-hidden className="h-24 md:hidden" />
            {!isStaff && <Footer />}
            <MobileBottomNav />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
