import PlateLoader from "@/components/ui/PlateLoader";

/**
 * Route-transition loader — in-flow (keeps the page height, so the
 * footer never jumps up while loading) with the simple logo loader.
 * No fixed overlay washing over the navbar/screen.
 */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="flex min-h-[75vh] items-center justify-center">
      <PlateLoader />
    </div>
  );
}
