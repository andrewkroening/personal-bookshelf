"use client";

import { Suspense } from "react";
import Library from "../../../src/admin/pages/Library.jsx";

export default function Page() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <Library />
    </Suspense>
  );
}
