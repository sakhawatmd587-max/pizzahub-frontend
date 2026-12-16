"use client";
import { AdminUsersTable } from "@/components/admin-users-table";
export default function AllVendorsPage() {
  return <AdminUsersTable endpoint="/api/admin/vendors" showProductCount />;
}
