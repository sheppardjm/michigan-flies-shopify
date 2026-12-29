import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EvidenceBadge } from "@/components/evidence-badge";
import { FlyReferenceThumb } from "@/components/fly-reference-photo";
import { FlyPlaceholder } from "@/components/fly-placeholder";
import { getFlyReferenceHero } from "@/lib/fly-photos";
import { formatUsd, priceFor } from "@/lib/pricing";

import { CATEGORY_LABELS, TECHNIQUE_LABELS, type Fly } from "@/data";
import type { Product } from "@/lib/shopify/types";
import { formatMoney } from "@/lib/shopify/types";

export function hookSizeLabel(sizes: number[]): string {
  if (!sizes.length) return "";
  const sorted = [...sizes].sort((a, b) => a - b);
  return sorted.length === 1 ? `#${sorted[0]}` : `#${sorted[0]}–${sorted[sorted.length - 1]}`;
}

/** A fly's sizes: by weight for a jig, by hook for everything else. */
export function flySizeLabel(fly: { hookSizes: number[]; weights: string[] }): string {
  return fly.weights.length ? fly.weights.join(", ") : hookSizeLabel(fly.hookSizes);
}

export function FlyCard({
  fly,
  reasons = [],
  score,
  rank,
  product,
  tags,
  primary = "pattern",
}: {
  fly: Fly;
  reasons?: string[];
  score?: number;
  /** Place in a ranked answer: numbered on the photograph as on a field guide plate, with its reasons on leader lines. */
  rank?: number;
  product?: Product | null;
  /** Extra labels, e.g. which of several target species this fly serves. */
  tags?: string[];
  /** Where the whole card goes: the pattern page (default) or the store page, for shop and box listings. */
  primary?: "pattern" | "shop";
}) {
  const shopHref = product ? `/shop/${product.handle}` : `/shop/${fly.id}`;
  const primaryHref = primary === "shop" ? shopHref : `/flies/${fly.id}`;
  const referencePhoto = product?.featuredImage ? null : getFlyReferenceHero(fly.id);
  return (
    <Card className="card-link relative flex h-full flex-col overflow-hidden" style={rank ? ({ "--rank": rank - 1 } as React.CSSProperties) : undefined}>
      <div className="relative">
        {product?.featuredImage ? (
          <Link href={`/shop/${product.handle}`} className="relative z-10 block aspect-[4/3] bg-muted">
            <Image src={product.featuredImage.url} alt={product.featuredImage.altText ?? product.title} fill sizes="(min-width: 1280px) 420px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
          </Link>
        ) : referencePhoto ? (
          <div className="block">
            <FlyReferenceThumb photo={referencePhoto} alt={fly.name} />
          </div>
        ) : (
          <div className="relative aspect-[4/3]">
            <FlyPlaceholder category={fly.category} name={fly.name} />
          </div>
        )}
        {rank ? (
          <span className="plate-key">
            <span className="sr-only">Number </span>
            {rank}
          </span>
        ) : null}
      </div>
      <CardHeader className="grid-cols-[minmax(0,1fr)] gap-1">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="product-name text-[0.9375rem] leading-tight">
            <Link href={primaryHref} className="card-link-stretch group-hover/card:underline">
              {fly.name}
            </Link>
          </CardTitle>
          <div className="flex shrink-0 items-center gap-1">
            {score !== undefined ? (
              <span className="font-mono text-xs text-muted-foreground" title="Match score">
                {score}
              </span>
            ) : null}
            <EvidenceBadge evidence={fly.evidence} />
          </div>
        </div>
        <CardDescription className="flex flex-wrap gap-1.5">
          {tags?.map((t) => (
            <Badge key={t}>{t}</Badge>
          ))}
          <Badge variant="secondary">{CATEGORY_LABELS[fly.category]}</Badge>
          <Badge variant="outline" className="font-mono">
            {flySizeLabel(fly)}
          </Badge>
          {fly.colors.slice(0, 3).map((c) => (
            <Badge key={c} variant="outline" className="max-w-full" title={c}>
              <span className="truncate">{c}</span>
            </Badge>
          ))}
          {fly.colors.length > 3 ? <Badge variant="outline">+{fly.colors.length - 3}</Badge> : null}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3 text-sm">
        {reasons.length ? (
          <ul className="leaders text-foreground" aria-label="Why it ranks here">
            {reasons.slice(0, 3).map((r, j) => (
              <li key={r} style={{ "--j": j } as React.CSSProperties}>
                <span className="leader" aria-hidden="true" />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="line-clamp-3 text-muted-foreground">{fly.description}</p>
        )}
        <p className="text-xs text-muted-foreground">
          {fly.techniques.map((t) => TECHNIQUE_LABELS[t]).join(" · ")}
        </p>
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-rule pt-3">
          <div className="grid gap-0.5">
            <p className="tabular-nums">
              {product ? <span className="mr-1 text-muted-foreground">from</span> : null}
              <span className="text-base font-bold text-ink">{product ? formatMoney(product.priceRange.minVariantPrice) : formatUsd(priceFor(fly))}</span>
              {product ? null : <span className="ml-1 text-xs text-muted-foreground">each</span>}
            </p>
            {primary === "shop" ? (
              <Link href={`/flies/${fly.id}`} className="relative z-10 text-xs text-muted-foreground underline-offset-4 hover:underline">
                Pattern details
              </Link>
            ) : null}
          </div>
          <Link href={shopHref} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "product-action relative z-10")}>
            {product ? "Buy" : "Reserve"}
            <span className="sr-only"> {fly.name}</span>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
