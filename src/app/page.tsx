import type { Metadata } from "next";
import Home from "@/components/pages/Home";
import Footer from "@/components/Footer";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Page() {
  return (
    <>
      <Home />
      <Footer />
    </>
  );
}
