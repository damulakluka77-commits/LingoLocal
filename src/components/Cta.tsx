'use client'

import { Button } from '@/components/ui/button'
import { ArrowRight, CheckCircle2 } from 'lucide-react'

export default function CTA() {
  return (
    <section className="px-4 sm:px-6 lg:px-8 py-20 bg-linear-to-r from-primary/10 to-accent/10">
      <div className="max-w-4xl mx-auto text-center">
        <h2 className="text-4xl sm:text-5xl font-bold text-foreground mb-6 text-balance">
          Ready to break language barriers?
        </h2>
        <p className="text-lg text-muted-foreground mb-10 max-w-2xl mx-auto text-pretty">
          Join thousands of users who are already communicating globally with confidence.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10 max-w-2xl mx-auto">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div className="text-left">
              <div className="font-semibold text-foreground">No credit card required</div>
              <p className="text-sm text-muted-foreground">Start translating instantly</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div className="text-left">
              <div className="font-semibold text-foreground">Free for all</div>
              <p className="text-sm text-muted-foreground">Full access to all features</p>
            </div>
          </div>
        </div>

        <Button size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 group mb-4">
          Get started for free
          <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
        </Button>
        <p className="text-sm text-muted-foreground">No spam, no subscription</p>
      </div>
    </section>
  )
}
