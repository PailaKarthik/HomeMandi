"use client";

import { useParams } from "next/navigation";
import AdminRestaurantDetail from "@/components/admin/AdminRestaurantDetail";

export default function AdminRestaurantDetailPage() {
  const params = useParams();
  return <AdminRestaurantDetail id={params.id} />;
}
