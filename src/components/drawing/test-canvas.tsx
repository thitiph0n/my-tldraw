'use client'

import { Tldraw } from 'tldraw'
import 'tldraw/tldraw.css'

export function TestCanvas() {
  return (
    <div style={{ height: '100vh', width: '100vw' }}>
      <Tldraw />
    </div>
  )
}