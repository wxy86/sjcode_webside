"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { ArrowRight } from "lucide-react"
import { motion } from "framer-motion"

interface ServiceCardProps {
  title: string
  description: string
  icon?: React.ReactNode
  className?: string
  iconClassName?: string
}

const ServiceCard = React.forwardRef<HTMLDivElement, ServiceCardProps>(
  ({ title, description, icon, className, iconClassName, ...props }, ref) => {
    return (
      <motion.div
        ref={ref}
        className={cn(
          "group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/10",
          className
        )}
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4 }}
        {...props}
      >
        {/* 悬停时右上角柔光 */}
        <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-primary/10 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100" />

        {icon && (
          <div className={cn(
            "relative mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary/[0.15] to-sky-500/10 text-primary ring-1 ring-inset ring-primary/10 transition-transform duration-300 group-hover:scale-105",
            iconClassName
          )}>
            {icon}
          </div>
        )}

        <h3 className="relative mb-2 text-lg font-semibold text-foreground">{title}</h3>
        <p className="relative mb-5 flex-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
        
        <div className="relative flex items-center text-sm font-medium text-primary">
          <span className="mr-2">了解更多</span>
          <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
        </div>
      </motion.div>
    )
  }
)
ServiceCard.displayName = "ServiceCard"

interface ServicesGridProps {
  title?: string
  subtitle?: string
  description?: string
  children: React.ReactNode
  className?: string
}

const ServicesGrid = React.forwardRef<HTMLDivElement, ServicesGridProps>(
  ({ title, subtitle, description, children, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn("w-full py-12", className)}
        {...props}
      >
        {(title || description) && (
          <motion.div 
            className="mb-10 text-center"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
          >
            {subtitle && (
              <p className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium tracking-wide text-primary">
                {subtitle}
              </p>
            )}
            {title && <h2 className="title-rule mb-3 text-3xl font-bold tracking-tight text-foreground">{title}</h2>}
            {description && <p className="mx-auto mt-5 max-w-2xl text-muted-foreground">{description}</p>}
          </motion.div>
        )}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {children}
        </div>
      </div>
    )
  }
)
ServicesGrid.displayName = "ServicesGrid"

export { ServiceCard, ServicesGrid } 