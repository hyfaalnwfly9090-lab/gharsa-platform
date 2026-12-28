'use client'

import * as React from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

function Dialog({
  open,
  onOpenChange,
  ...props
}: React.ComponentProps<'div'> & { open: boolean; onOpenChange: (open: boolean) => void }) {
  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onOpenChange(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onOpenChange])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-foreground/50 backdrop-blur-sm" onClick={() => onOpenChange(false)} aria-hidden="true" />
      <div {...props} />
    </div>
  )
}

function DialogContent({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'relative z-10 max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl border bg-card p-6 shadow-xl',
        className,
      )}
      {...props}
    >
      <button
        type="button"
        onClick={() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))}
        className="absolute end-4 top-4 flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary"
        aria-label="إغلاق"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
      {children}
    </div>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('mb-4 flex flex-col gap-1.5', className)} {...props} />
}

function DialogTitle({ className, ...props }: React.ComponentProps<'h2'>) {
  return <h2 className={cn('font-heading text-lg font-bold', className)} {...props} />
}

function DialogDescription({ className, ...props }: React.ComponentProps<'p'>) {
  return <p className={cn('text-sm leading-relaxed text-muted-foreground', className)} {...props} />
}

function DialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('mt-4 flex justify-end gap-2', className)} {...props} />
}

export { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle }
