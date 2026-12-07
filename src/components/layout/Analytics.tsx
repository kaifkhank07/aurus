"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

/**
 * Google tags carried over from the previous auruslife.com website
 * (old file: app/Views/frontend/include/head.php).
 * Same IDs, so Analytics, Tag Manager and Search Console keep working.
 */
const GTM_IDS = ["GTM-TCJLZDS9", "GTM-5R3WJCZ", "GTM-KL2TB5SL"];
const GA_ID = "G-0TBVJ1P5H7";

const enabled = process.env.NODE_ENV === "production";

export default function Analytics() {
  const pathname = usePathname();

  // The old site only tracked the public website, not the admin panel.
  if (!enabled || pathname?.startsWith("/admin")) return null;

  return (
    <>
      {GTM_IDS.map((id) => (
        <Script key={id} id={`gtm-${id}`} strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${id}');`}
        </Script>
      ))}

      <Script
        id="ga4-src"
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_ID}');`}
      </Script>

      {GTM_IDS.map((id) => (
        <noscript key={id}>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${id}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
      ))}
    </>
  );
}
