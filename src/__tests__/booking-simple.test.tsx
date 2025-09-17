import React from 'react'
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import BookingModal from '@/components/booking/BookingModal'

const mockServices = [
  {
    id: '1',
    name: 'Hair Cut',
    price: 50,
    duration: 60,
    description: 'Professional hair cutting service'
  }
]

describe('BookingModal - Simple Test', () => {
  it('should render with warm beige background', () => {
    render(
      <BookingModal
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        stylistName="Test Stylist"
        stylistId="1"
        availableServices={mockServices}
      />
    )

    // Check that the modal renders
    expect(screen.getByText('Book with Test Stylist')).toBeInTheDocument()
    
    // Check for warm beige background classes
    const modal = screen.getByText('Book with Test Stylist').closest('div')
    expect(modal).toHaveClass('bg-warm-beige')
  })

  it('should not render when closed', () => {
    render(
      <BookingModal
        isOpen={false}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        stylistName="Test Stylist"
        stylistId="1"
        availableServices={mockServices}
      />
    )

    expect(screen.queryByText('Book with Test Stylist')).not.toBeInTheDocument()
  })

  it('should display services correctly', () => {
    render(
      <BookingModal
        isOpen={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        stylistName="Test Stylist"
        stylistId="1"
        availableServices={mockServices}
      />
    )

    expect(screen.getByText('Hair Cut')).toBeInTheDocument()
    expect(screen.getByText('€50.00')).toBeInTheDocument()
  })
})
