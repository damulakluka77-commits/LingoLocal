'use client'

import { Zap, GlobeX, MessageSquare, Cpu } from 'lucide-react'

export default function Features() {
  const features = [
    {
      icon: Zap,
      title: 'Lightning Fast',
      description: 'Get translations in milliseconds. No waiting, no delays. Real-time communication at light speed.',
    },
    {
      icon: MessageSquare,
      title: 'Natural Conversations',
      description: 'Context-aware translations that maintain tone and meaning. Sounds natural, not robotic.',
    },
    {
      icon: GlobeX,
      title: 'Offline Mode',
      description: 'Revisit previous translations at your convinience.',
    },
    {
      icon: Cpu,
      title: 'AI-Powered',
      description: 'Latest neural machine translation models. Continuously improving with every conversation.',
    },
  ]

  return (
    <section id="features" className="px-4 sm:px-6 lg:px-8 py-20">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl sm:text-5xl font-bold text-foreground mb-4 text-balance">
            Everything you need to communicate globally
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto text-pretty">
            Powerful features designed to remove language barriers from your conversations.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
          {features.map((feature, index) => (
            <div
              key={index}
              className="group p-8 rounded-xl shadow-md bg-card hover:shadow-lg transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-lg bg-linear-to-br from-primary/20 to-accent/20 flex items-center justify-center mb-4 group-hover:from-primary/30 group-hover:to-accent/30 transition-all">
                <feature.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">{feature.title}</h3>
              <p className="text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
