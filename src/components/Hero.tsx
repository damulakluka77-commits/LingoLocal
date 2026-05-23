'use client'

import { Button } from '@/components/ui/button'
import { ArrowRight } from 'lucide-react'
import { motion } from 'framer-motion'

export default function Hero() {
  return (
    <section id='hero' className="relative pt-20 pb-32 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto text-center">
        <div className="inline-block mb-6 px-4 py-2 rounded-full bg-secondary/50 border border-primary/20">
          <span className="text-sm font-medium text-primary">🎉 Join humanitarian users in breaking language barriers</span>
        </div>
        
        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-foreground mb-6 leading-tight text-balance">
          Connect across languages in{' '}
          <span className="bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">
            real-time
          </span>
        </h1>
        
        <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 text-pretty">
          Translate from one language to another instantly with AI-powered accuracy. Chat with anyone, anywhere, in any language—seamlessly and get to the heart of the other person.
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <Button size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 group">
            Start translating now
            <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
          </Button>
          <Button size="lg" variant="outline" className="px-8">
            Watch demo
          </Button>
        </div>
        
        <div className="relative">
          <div className="absolute inset-0 rounded-2xl bg-linear-to-r from-primary/20 to-accent/20 blur-3xl opacity-50"></div>
          <div className="relative bg-card rounded-2xl p-8 border border-border shadow-xl">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <motion.div 
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{ duration: 1 }}
                className={`
                    bg-secondary/50 dark:bg-secondary/90 
                    rounded-xl p-4 space-y-3
                `}
            >
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-primary"></div>
                  <span className="text-sm font-medium text-foreground">English</span>
                </div>
                <p className="text-foreground">{"Let's meet for coffee tomorrow at 3 PM"}</p>
              </motion.div>
              
              <motion.div 
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{ duration: 5 }}
                className={`
                    bg-secondary/50 dark:bg-secondary/90 
                    rounded-xl p-4 space-y-3
                `}
            >
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-accent-foreground"></div>
                  <span className="text-sm font-medium text-foreground">Hausa</span>
                </div>
                <p className="text-foreground">{'Mu hadu mu sha kofi gobe da karfe 3 na yamma'}</p>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
