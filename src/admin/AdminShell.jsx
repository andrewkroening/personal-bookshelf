"use client";

import Layout from "./components/Layout.jsx";
import "./admin.css";

export default function AdminShell({ children }) {
  return <Layout>{children}</Layout>;
}
