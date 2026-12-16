"use client";
import { AdminUsersTable } from "@/components/admin-users-table";
export default function AllUsersPage() {
  return <AdminUsersTable endpoint="/api/admin/users" showRoleFilter />;
}
