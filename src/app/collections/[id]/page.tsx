import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FlyMark } from "@/components/brand/fly-mark";
import { FlyCard } from "@/components/fly-card";
import { MonthGrid } from "@/components/month-grid";
import { CATEGORY_LABELS, FlyCategory, flyById, riverById, speciesById } from "@/data";
import { boxCount, collectionById, collections } from "@/data/collections";
import { fieldPhotosFor } from "@/data/field-photos";
import { FieldBanner } from "@/components/field-print";
import { getProductsByHandles } from "@/lib/shopify/products";
import { toIsoDate, toUtcDay } from "@/lib/season";

export function generateStaticParams() {
  return collections.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: PageProps<"/collections/[id]">): Promise<Metadata> {
  const { id } = await params;
  const c = collectionById.get(id);
  if (!c) return {};
  return { title: c.title, description: c.description };
}

export default async function CollectionPage({ params }: PageProps<"/collections/[id]">) {
  const { id } = await params;
  const collection = collectionById.get(id);
  if (!collection) notFound();
  const river = collection.riverId ? riverById.get(collection.riverId) : undefined;
  const products = await getProductsByHandles(collection.flies.map((f) => flyById.get(f.flyId)?.shopifyHandle ?? f.flyId)).catch(() => new Map());
  const groups = FlyCategory.options
    .map((cat) => ({ cat, items: collection.flies.filter((f) => flyById.get(f.flyId)?.category === cat) }))
    .filter((g) => g.items.length);
  const today = toUtcDay(new Date());

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 px-4 lg:px-8 py-8 sm:py-12">
      <div className="page-head page-head-gold space-y-3">
        <p className="text-sm text-muted-foreground">
          <Link href="/shop" className="hover:underline">
            Shop
          </Link>{" "}
          / Collection
        </p>
        <h1 className="display display-page">{collection.title}</h1>
        <p className="max-w-3xl text-muted-foreground">{collection.description}</p>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{boxCount(collection)}</Badge>
          {collection.status === "coming-soon" ? <Badge>Tying now, in the shop soon</Badge> : null}
          {river ? (
            <Button asChild size="sm" variant="outline">
              <Link href={`/rivers/${river.id}`}>About this river</Link>
            </Button>
          ) : null}
          {river ? (
            <Button asChild size="sm" variant="outline">
              <Link href={`/quiz?river=${river.id}&date=${toIsoDate(today)}`}>Fly finder for this river</Link>
            </Button>
          ) : null}
        </div>
      </div>
      {river ? (() => { const hero = fieldPhotosFor({ riverId: river.id, role: "collection-hero" })[0]; return hero ? <FieldBanner photo={hero} /> : null; })() : null}

      {river ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Why these flies</CardTitle>
            <CardDescription>
              {collection.why}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm sm:grid-cols-2">
            {river.species.filter((s) => collection.flies.some((f) => f.forSpecies.includes(s.speciesId))).map((s) => (
              <div key={s.speciesId} className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2">
                <span className="font-medium">{speciesById.get(s.speciesId)?.name}</span>
                <MonthGrid active={s.months} peak={s.peakMonths} compact className="w-40" />
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {groups.map(({ cat, items }) => (
        <section key={cat} className="space-y-3">
          <h2 className="flex items-center gap-3 text-xl font-semibold tracking-tight">
            <FlyMark category={cat} className="h-10 w-auto shrink-0 text-marine" />
            <span>
              {CATEGORY_LABELS[cat]} <span className="ml-1 text-sm font-normal text-muted-foreground">{items.length}</span>
            </span>
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const fly = flyById.get(item.flyId);
              if (!fly) return null;
              return (
                <div key={fly.id} className="grid grid-rows-[1fr_auto_auto] gap-1.5">
                  <FlyCard fly={fly} product={products.get(fly.shopifyHandle ?? fly.id) ?? null} primary="shop" />
                  <p className="px-1 text-sm">
                    <span className="font-medium">{item.count} in the box</span>
                    {item.caughtHere ? ". Has caught fish here." : null}
                  </p>
                  <div className="flex items-center gap-2 px-1">
                    <MonthGrid active={item.months} compact className="flex-1" />
                    <span className="text-[0.75rem] text-muted-foreground">{item.forSpecies.map((s) => speciesById.get(s)?.name.split(" ")[0] ?? s).join(" · ")}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
