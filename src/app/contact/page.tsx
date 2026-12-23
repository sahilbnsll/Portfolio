import JsonLd from "@/components/JsonLd";
import ContactSection from "@/components/contact/ContactSection";
import { metadataFor, pageSchemaFor } from "@/lib/seo-pages";
import { breadcrumbSchema } from "@/lib/seo";

export const metadata = metadataFor("contact");

export default function ContactPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([["Contact", "/contact"]])} />
      <JsonLd data={pageSchemaFor("contact", "ContactPage")} />
      <ContactSection page />
    </>
  );
}
