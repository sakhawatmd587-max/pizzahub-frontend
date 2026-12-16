"use client";
import { AdminUsersTable } from "@/components/admin-users-table";
export default function AllCustomersPage() {
  return <AdminUsersTable endpoint="/api/admin/customers" />;
}
