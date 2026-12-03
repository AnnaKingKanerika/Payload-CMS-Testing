'use client'

import React from 'react'

import { Carousel, type PerView } from '../Carousel'

/**
 * The shared Carousel (../Carousel.tsx) with a "3 / 11" counter instead of dots, as Elementor's
 * "fraction" pagination: 3 / 2 / 1 cards per view unless set, 24px gaps, always looping.
 */
export function FractionCarousel({
  children,
  label,
  perView,
  gap = [24, 24, 24],
  autoplay = 0,
  className,
}: {
  children: React.ReactNode
  label: string
  perView?: PerView
  gap?: [number, number, number]
  autoplay?: number | null
  className?: string
}) {
  return (
    <Carousel
      arrowSize={25}
      autoplay={autoplay}
      className={className}
      fraction
      gap={gap}
      label={label}
      perView={{ desktop: perView?.desktop || 3, tablet: perView?.tablet || perView?.desktop || 2, mobile: perView?.mobile || 1 }}
    >
      {children}
    </Carousel>
  )
}
