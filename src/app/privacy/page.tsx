import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Michigan Flies collects when you visit or order, who else handles it, and how to have it deleted.",
};

export default function PrivacyPage() {
  return (
    <article className="prose prose-neutral mx-auto w-full max-w-3xl px-4 py-8 dark:prose-invert sm:py-12">
      <div className="page-head not-prose mb-10 space-y-3">
        <h1 className="display display-page">Privacy</h1>
        <p className="lead text-muted-foreground">
          What we collect, why, and who else sees it. We do not sell your information, and the site shows no ads. In effect from December 29, 2026.
        </p>
      </div>

      <h2>When you look around</h2>
      <p>
        You don&apos;t need an account. We count visits with Vercel Web Analytics. It records the page, the time, the site that sent you, your
        approximate location (country, state and city), and your type of device, system and browser. It sets no third-party cookies. Vercel says the
        records are not tied to a person or an IP address, and that it does not follow you to other sites.
      </p>
      <p>
        Vercel also hosts the site. Like any web host, its servers receive your IP address in order to send you a page.
      </p>
      <p>
        The river, date, fish and setup you give the fly finder appear in the address of the results page. Our server uses them to pick flies.
        We don&apos;t ask for your location.
      </p>

      <h2>When you open a map</h2>
      <p>
        The interactive river and lake maps load pictures and roads straight from the U.S. Geological Survey, the U.S. Census Bureau, Amazon Web
        Services and OpenFreeMap. Those services receive your IP address and which part of the map you are looking at.
      </p>

      <h2>When you reserve or order a fly</h2>
      <p>
        The Reserve button opens a message in your own email program. If you send it, we get your email address, your name if your email shows it, and
        whatever you write. ImprovMX forwards mail sent to our address on to our mailbox. We use it to answer you and fill your order.
      </p>
      <p>
        When checkout opens, Shopify will run it. Shopify will collect your name, address, email and payment details, and pass us what we need to ship
        your order. We will not see your full card number. A cookie will remember your cart for seven days. Shopify handles your information under{" "}
        <a href="https://www.shopify.com/legal/privacy">its own privacy policy</a>. The carrier will get your name and address.
      </p>

      <h2>Who we share it with</h2>
      <p>
        Only the companies named here, so that they can do the job described, and the authorities if the law requires it. We do not sell your
        information or share it for advertising.
      </p>

      <h2>How long we keep it</h2>
      <p>We keep order records and email for as long as we need them to fill orders, answer questions, and meet tax and record-keeping rules.</p>

      <h2>Seeing it, fixing it, deleting it</h2>
      <p>
        Email <a href="mailto:orders@michiganflies.com">orders@michiganflies.com</a> to ask what we have about you, or to have it corrected or
        deleted. We will do it unless the law requires us to keep the record.
      </p>

      <h2>Do Not Track</h2>
      <p>We do not track you across other sites, so the site does nothing different when your browser sends a Do Not Track signal.</p>

      <h2>Children</h2>
      <p>
        The site is not directed to children under 13, and we do not knowingly collect information from them. If a child has sent us some, email us and
        we will delete it.
      </p>

      <h2>Changes</h2>
      <p>
        If this policy changes, we will post the new one here and change the date at the top. See also our <Link href="/terms">terms</Link>.
      </p>
    </article>
  );
}
