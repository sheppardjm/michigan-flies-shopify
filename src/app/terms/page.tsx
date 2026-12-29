import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms",
  description: "Orders, processing time, shipping, refunds, and what to know before you rely on the fishing information at Michigan Flies.",
};

export default function TermsPage() {
  return (
    <article className="prose prose-neutral mx-auto w-full max-w-3xl px-4 py-8 dark:prose-invert sm:py-12">
      <div className="page-head not-prose mb-10 space-y-3">
        <h1 className="display display-page">Terms</h1>
        <p className="lead text-muted-foreground">
          The terms for using this site and buying flies from Michigan Flies. In effect from December 29, 2026.
        </p>
      </div>

      <h2>Reserving a fly</h2>
      <p>
        Checkout is not open yet. Reserving a fly sends us an email. It costs nothing, and neither of us is bound by it. Prices shown now are
        provisional. We will confirm the price with you before you pay anything.
      </p>

      <h2 id="shipping">Processing and shipping</h2>
      <p>
        We tie flies as orders come in. Allow 1 to 2 business days for processing before your order ships. The carrier&apos;s delivery time is on
        top of that.
      </p>
      <p>
        If we can&apos;t ship in that time, we will email you with a new date. You can agree to wait, or cancel for a full refund.
      </p>
      <p>Shipping charges and any sales tax will be shown at checkout before you pay.</p>

      <h2 id="refunds">Cancellations and refunds</h2>
      <ul>
        <li>
          You can cancel for a full refund until your flies are tied. We tie to order, so once they are tied the order can&apos;t be canceled. That can
          be the same day you order, so email us right away.
        </li>
        <li>If we miss our shipping date, you can still cancel for a full refund, even if your flies are tied.</li>
        <li>
          If your order arrives damaged, or is not what you ordered, email us at{" "}
          <a href="mailto:orders@michiganflies.com">orders@michiganflies.com</a> within 30 days of delivery. We will replace it or refund it, whichever you
          prefer.
        </li>
        <li>We do not take returns for any other reason.</li>
      </ul>

      <h2>The flies</h2>
      <p>
        Flies are tied by hand from materials that vary, so yours may differ a little from the photograph. Pictures marked &ldquo;reference
        photo&rdquo; show the pattern tied by someone else, and not the fly you will receive. We do not promise that a fly will catch fish.
      </p>
      <p>Hooks are sharp. Wear eye protection when you cast, and keep flies away from small children and pets.</p>

      <h2>Fishing information</h2>
      <p>
        Hatch dates, fish runs, river conditions and fly suggestions are estimates.{" "}
        <Link href="/about-the-data">About the data</Link> says where they come from.
      </p>
      <p>
        The seasons and gear rules here come from the 2026 Michigan Fishing Regulations and other sources named on the page. They can change, and we can
        make mistakes. The official rules are the ones that count, and you are responsible for following them and for having a license. The current guide
        is on the <a href="https://www.michigan.gov/dnr/managing-resources/laws/regulations/fishing">DNR&apos;s website</a>.
      </p>
      <p>
        A river, lake, planting site or path on this site is not permission to cross private land. Maps here are not for navigation.
      </p>
      <p>
        Rivers are dangerous. Water levels below dams can rise without warning. Check the conditions yourself, and decide for yourself whether it is safe
        to wade or float.
      </p>

      <h2>Words and pictures</h2>
      <p>
        Our own writing and photographs belong to Michigan Flies. Ask before you reuse them. Photographs by other people belong to them, and are used
        under the license or permission shown with each one. If you think something here is yours and is used wrongly, email us and we will fix it.
      </p>

      <h2>Limits on our responsibility</h2>
      <p>
        The site and its information are offered as they are, without a guarantee that they are complete, correct or always available. As far as the law
        allows, we are not responsible for losses that come from relying on them, including fines, injuries and damaged gear, and our responsibility for
        an order is limited to what you paid for it. Nothing here takes away rights that the law does not let you give up.
      </p>

      <h2>The law that applies</h2>
      <p>These terms are governed by the laws of the State of Michigan.</p>

      <h2>Changes</h2>
      <p>
        If these terms change, we will post the new ones here and change the date at the top. The terms posted when you order are the ones that apply to
        that order. See also our <Link href="/privacy">privacy policy</Link>.
      </p>
    </article>
  );
}
