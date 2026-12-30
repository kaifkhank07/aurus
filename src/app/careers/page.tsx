import type { Metadata } from "next";
import CareersHero from "@/components/careers/CareersHero";
import OpenRoles from "@/components/careers/OpenRoles";
import CareersTeams from "@/components/careers/CareersTeams";
import CareersCta from "@/components/careers/CareersCta";
import ApplyForm from "@/components/careers/ApplyForm";

export const metadata: Metadata = {
  title: "Careers at Aurus | Open Roles in Mumbai",
  description:
    "Work with Aurus, luxury student residences across India. See open roles in operations, HR, finance and projects, and apply online.",
  alternates: {
    canonical: "/careers",
  },
  openGraph: {
    title: "Careers at Aurus | Open Roles in Mumbai",
    description:
      "Work with Aurus, luxury student residences across India. See open roles in operations, HR, finance and projects, and apply online.",
    url: "/careers",
    siteName: "AURUS",
    type: "website",
  },
};

export default function CareersPage() {
  return (
    <main>
      <CareersHero />
      <OpenRoles />
      <CareersTeams />
      <CareersCta />
      <ApplyForm />
    </main>
  );
}
