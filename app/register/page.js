import { Suspense } from "react";
import AuthForm from "@/components/auth/AuthForm";
import PlateLoader from "@/components/ui/PlateLoader";

export const metadata = { title: "Create account — Home Mandi" };

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center pt-[70px]">
          <PlateLoader className="h-28 w-28" />
        </div>
      }
    >
      <AuthForm mode="register" />
    </Suspense>
  );
}
