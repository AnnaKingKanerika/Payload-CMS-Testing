import React from 'react'

import type { GuidelinesTableSection } from '@/payload-types'

import { spacingStyle } from '../ui'
import './guidelines-table.css'

/** Centred heading and intro, then a two-column table (cards on phones); see config.ts. */
export function GuidelinesTable({ block }: { block: GuidelinesTableSection }) {
  const rows = (block.rows ?? []).filter((r) => r.label)
  return (
    <section className="ks-gtable ks-space" style={spacingStyle(block.spacing, [80, 48, 40, 40])}>
      <div className="ks-wrap">
        {block.heading || block.intro ? (
          <div className="ks-gtable__head">
            {block.heading ? <h3 className="ks-gtable__heading">{block.heading}</h3> : null}
            {block.intro ? <p className="ks-gtable__intro">{block.intro}</p> : null}
          </div>
        ) : null}
        <table className="ks-gtable__table">
          <thead>
            <tr>
              <th scope="col">{block.itemLabel || 'Item'}</th>
              <th scope="col">{block.textLabel || 'Guideline'}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id ?? i}>
                <td>{r.label}</td>
                <td>{r.text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
