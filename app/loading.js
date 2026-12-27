import PlateLoader from "@/components/ui/PlateLoader";

/** Route-transition loader — blurred backdrop, just the orbiting icons. */
export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="fixed inset-0 z-[90] grid place-items-center bg-canvas/40 backdrop-blur-md"
    >
      <PlateLoader className="h-32 w-32" />
    </div>
  );
}
