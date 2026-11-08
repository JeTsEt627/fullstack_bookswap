import type { ReactNode } from 'react'

function EmptyState({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return (
    <div className="empty-state panel fade-in">
      <h2>{title}</h2>
      <p className="muted">{description}</p>
      {children}
    </div>
  )
}

export default EmptyState
