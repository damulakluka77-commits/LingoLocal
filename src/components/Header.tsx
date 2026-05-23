'use client'

import { Button } from '@/components/ui/button'
import { useNavigate } from 'react-router-dom'
import { SegmentedThemeSwitch } from './SegmentedThemeSwitch'

export default function Header() {
    const navigate = useNavigate()

  return (
    <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={'/lingo.png'} alt="lingo-ing" className={`w-24 h-12`} />
            <button className="text-xl font-bold text-foreground"><a href="#hero">LingoLocal</a></button>
          </div>
          
          <nav className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              Features
            </a>
            <a href="#demo" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              Demo
            </a>
          </nav>
          
          <div className="flex items-center gap-3">
            {/* <Button variant="outline" size="sm">Log in</Button> */}
            <Button size="lg" className="bg-primary hover:bg-primary/90 cursor-pointer" onClick={() => navigate('/chat')}>Try it now</Button>
            <SegmentedThemeSwitch orientation='horizontal' />
          </div>
        </div>
      </div>
    </header>
  )
}
