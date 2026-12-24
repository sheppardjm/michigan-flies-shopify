"use client";

import { useState } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { SearchSelect } from "@/components/ui/search-select";
import { formatUsd } from "@/lib/pricing";

/**
 * Pre-launch stand-in for the add-to-cart control: lets the shopper pick the
 * size and color they would order and hands off to email until Shopify is live.
 * Swapped for <AddToCartButton> automatically once a product exists.
 */
export function PreorderPanel({ fly, price }: { fly: { id: string; name: string; hookSizes: number[]; colors: string[] }; price: number }) {
  const [size, setSize] = useState(fly.hookSizes[0] ? `#${fly.hookSizes[0]}` : "");
  const [color, setColor] = useState(fly.colors[0] ?? "Standard");
  const [qty, setQty] = useState("6");
  const subject = encodeURIComponent(`Pre-order: ${fly.name}`);
  const body = encodeURIComponent(`I'd like to pre-order the ${fly.name}.\n\nSize: ${size}\nColor: ${color}\nQuantity: ${qty}\n\nhttps://michiganflies.com/shop/${fly.id}`);

  return (
    <div className="space-y-3 rounded-lg border border-border p-4">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="size">Size</Label>
          <SearchSelect id="size" value={size} onValueChange={setSize} placeholder="Size" searchLabel="Type a size" options={fly.hookSizes.map((s) => ({ value: `#${s}`, label: `#${s}` }))} />
        </div>
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="color">Color</Label>
          <SearchSelect id="color" value={color} onValueChange={setColor} placeholder="Color" searchLabel="Type a color" options={(fly.colors.length ? fly.colors : ["Standard"]).map((c) => ({ value: c, label: c }))} />
        </div>
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="qty">Quantity</Label>
          <SearchSelect id="qty" value={qty} onValueChange={setQty} placeholder="Quantity" searchLabel="Type a number" options={["3", "6", "12", "24"].map((q) => ({ value: q, label: q }))} />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {qty} × {formatUsd(price)} = <span className="font-mono text-foreground">{formatUsd(Number(qty) * price)}</span>
        </p>
        <Button asChild>
          <a href={`mailto:orders@michiganflies.com?subject=${subject}&body=${body}`}>
            <Bell data-icon="inline-start" />
            Reserve this fly
          </a>
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Sends us an email with your selection. No payment until checkout opens.</p>
    </div>
  );
}
