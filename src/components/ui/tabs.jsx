"use client"

import * as React from "react"
import * as TabsPrimitive from "@radix-ui/react-tabs"

import { cn } from "@/lib/utils"

const Tabs = TabsPrimitive.Root

const TabsList = React.forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      "inline-flex flex-wrap sm:flex-nowrap h-auto min-h-10 items-center justify-start gap-1.5 rounded-xl bg-slate-100/80 dark:bg-[#121520] p-1.5 text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-slate-800",
      className
    )}
    {...props}
  />
))
TabsList.displayName = TabsPrimitive.List.displayName

const TabsTrigger = React.forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "inline-flex items-center justify-center whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-all outline-none",
      // Active state: solid theme color, clear distinct visual contrast with stylish dark mode glow
      "data-[state=active]:bg-blue-600 data-[state=active]:text-white shadow-xs dark:data-[state=active]:shadow-[0_0_15px_rgba(37,99,235,0.4)]",
      // Inactive state: clean neutral outline/border
      "data-[state=inactive]:border data-[state=inactive]:border-slate-200/70 dark:data-[state=inactive]:border-slate-800 data-[state=inactive]:bg-white dark:data-[state=inactive]:bg-[#0c0e15] data-[state=inactive]:text-slate-700 dark:data-[state=inactive]:text-slate-300 hover:data-[state=inactive]:bg-slate-50 dark:hover:data-[state=inactive]:bg-slate-800/60",
      className
    )}
    {...props}
  />
))
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName

const TabsContent = React.forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      className
    )}
    {...props}
  />
))
TabsContent.displayName = TabsPrimitive.Content.displayName

export { Tabs, TabsList, TabsTrigger, TabsContent }
