'use client'

import { Button } from '@/components/ui/button'
import { Send } from 'lucide-react'
import { motion } from 'framer-motion'

export default function Demo() {
  const messages = [
    { lang: 'French', text: 'Bonjour! Comment allez-vous?', type: 'incoming' },
    { lang: 'English', text: 'Hello! How are you?', type: 'translated' },
    { lang: 'English', text: "I'm doing great, thanks for asking!", type: 'outgoing' },
    { lang: 'French', text: 'Je vais très bien, merci de demander!', type: 'translated' },
  ]

  return (
<section id="demo" className="px-4 sm:px-6 lg:px-8 py-20 bg-secondary/30">
    <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{ duration: 2, }}
            >
                <h2 className="text-4xl sm:text-5xl font-bold text-foreground mb-4 text-balance">
                    Translation in action
                </h2>
                <p className="text-lg text-muted-foreground mb-8 text-pretty">
                    Watch how Linguify instantly translates your conversations while preserving context and meaning. No more language barriers.
                </p>
                <Button variant={'default'} size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground">
                    <a href="#features">See all features</a>
                </Button>
            </motion.div>

            <motion.div
                initial={{ opacity: 0, x: 100 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 1.5 }}
            >
                <div className="bg-card rounded-2xl border border-border p-6 shadow-2xl">
                    <div className="space-y-4 max-h-96 overflow-y-auto mb-4">
                        {messages.map((msg, index) => (
                            <div
                                key={index}
                                className={`flex ${msg.type === 'outgoing' ? 'justify-end' : 'justify-start'}`}
                                >
                                <div
                                    className={`max-w-xs px-4 py-3 rounded-lg ${
                                    msg.type === 'outgoing'
                                        ? 'bg-primary text-primary-foreground rounded-br-none'
                                        : msg.type === 'translated'
                                        ? 'bg-muted text-muted-foreground rounded-bl-none border border-primary/20'
                                        : 'bg-secondary text-foreground rounded-bl-none'
                                    }`}
                                >
                                    <div className="text-xs opacity-75 mb-1">{msg.lang}</div>
                                    <p className="text-sm">{msg.text}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="flex gap-2">
                        <input
                            type="text"
                            placeholder="Type a message..."
                            className="flex-1 rounded-lg bg-secondary border border-border px-4 py-2 text-sm placeholder-muted-foreground focus:outline-none focus:border-primary transition-colors"
                        />
                        <Button size="icon" className="bg-primary hover:bg-primary/90 text-primary-foreground">
                        <Send className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
            </motion.div>
        </div>
    </div>
</section>
  )
}
