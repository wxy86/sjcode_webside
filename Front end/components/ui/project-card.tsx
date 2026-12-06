"use client"

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface ProjectCardProps {
  title: string;
  description: string;
  image?: string;
  tags: string[];
  demoUrl?: string;
  className?: string;
}

export function ProjectCard({
  title,
  description,
  image,
  tags,
  demoUrl,
  className,
}: ProjectCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4 }}
    >
      <Card className={cn("group/card w-full overflow-hidden rounded-2xl border-border/70 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/10", className)}>
        <Link href={demoUrl || "/products"} className="group block">
          <CardHeader className="p-0">
            {image && (
              <div className="relative h-48 w-full overflow-hidden">
                <img
                  src={image}
                  alt={title}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/[0.45] via-transparent to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-60" />
              </div>
            )}
          </CardHeader>
          <CardContent className="p-6">
            <div className="mb-3 flex flex-wrap gap-2">
              {tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="rounded-full bg-primary/10 px-3 text-xs font-medium text-primary hover:bg-primary/20">
                  {tag}
                </Badge>
              ))}
            </div>
            <h3 className="mb-2 text-xl font-semibold tracking-tight transition-colors group-hover:text-primary">
              {title}
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
          </CardContent>
          <CardFooter className="flex justify-end border-t border-border/60 bg-gradient-to-r from-muted/40 to-transparent px-6 py-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-1.5 text-sm font-medium transition-all group-hover:border-primary/40 group-hover:bg-primary/5 group-hover:text-primary">
              查看详情
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </CardFooter>
        </Link>
      </Card>
    </motion.div>
  );
}
