"use client";

import * as React from "react";
import { Tabs as Primitive } from "radix-ui";
import { cn } from "../../lib/utils";

export const Tabs = Primitive.Root;

export function TabsList({ className, ...props }: React.ComponentProps<typeof Primitive.List>) {
  return <Primitive.List data-slot="tabs-list" className={cn("ui-tabs", className)} {...props} />;
}

export function TabsTrigger({ className, ...props }: React.ComponentProps<typeof Primitive.Trigger>) {
  return <Primitive.Trigger data-slot="tabs-trigger" className={cn("ui-tab", className)} {...props} />;
}

export const TabsContent = Primitive.Content;
