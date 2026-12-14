import { Metadata } from "next";
import ThankYouContent from "@/components/thank-you/ThankYouContent";

export const metadata: Metadata = {
  title: "Thank You | AURUS Luxury Managed Residences",
  description:
    "Thank you for contacting Aurus. Our team has received your request and will get in touch shortly.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ThankYouPage() {
  return (
    <main>
      <ThankYouContent />
    </main>
  );
}
