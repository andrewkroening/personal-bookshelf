"use client";

import { Suspense } from "react";
import AdminHome from "../../src/admin/pages/AdminHome.jsx";

export default function Page() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <AdminHome />
    </Suspense>
  );
}
