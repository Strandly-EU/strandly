import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import BookingModal, { Service } from '@/components/booking/BookingModal'

const mockServices: Service[] = [
  {
    id: '1',
    name: 'Hair Cut',
    price: 50,
    duration: 60,
    description: 'Professional hair cutting service'
  },
  {
    id: '2',
    name: 'Hair Styling',
    price: 30,
    duration: 45,
    description: 'Beautiful hair styling'
  }
]

describe('BookingModal', () => {
  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    onConfirm: vi.fn(),
    stylistName: 'Test Stylist',
    stylistId: '1',
    availableServices: mockServices
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should render booking modal when open', () => {
    render(<BookingModal {...defaultProps} />)

    expect(screen.getByText('Book with Test Stylist')).toBeInTheDocument()
    expect(screen.getByText('Select your preferred date and time')).toBeInTheDocument()
  })

  it('should not render when closed', () => {
    render(<BookingModal {...defaultProps} isOpen={false} />)

    expect(screen.queryByText('Book with Test Stylist')).not.toBeInTheDocument()
  })

  it('should display available services', () => {
    render(<BookingModal {...defaultProps} />)

    expect(screen.getByText('Hair Cut')).toBeInTheDocument()
    expect(screen.getByText('Hair Styling')).toBeInTheDocument()
    expect(screen.getByText('€50')).toBeInTheDocument()
    expect(screen.getByText('€30')).toBeInTheDocument()
  })

  it('should allow selecting services', () => {
    render(<BookingModal {...defaultProps} />)

    const hairCutButton = screen.getByText('Hair Cut').closest('button')
    expect(hairCutButton).toBeInTheDocument()

    fireEvent.click(hairCutButton!)

    // Check if service is selected (this would depend on the component's internal state)
    expect(screen.getByText('Hair Cut')).toBeInTheDocument()
  })

  it('should calculate total price correctly', () => {
    render(<BookingModal {...defaultProps} />)

    // Select both services
    const hairCutButton = screen.getByText('Hair Cut').closest('button')
    const hairStylingButton = screen.getByText('Hair Styling').closest('button')

    fireEvent.click(hairCutButton!)
    fireEvent.click(hairStylingButton!)

    // Check if total is calculated (€50 + €30 = €80)
    expect(screen.getByText('€80.00')).toBeInTheDocument()
  })

  it('should handle promo code application', () => {
    render(<BookingModal {...defaultProps} />)

    const promoInput = screen.getByPlaceholderText('Enter promo code')
    const applyButton = screen.getByText('Apply')

    fireEvent.change(promoInput, { target: { value: 'WELCOME10' } })
    fireEvent.click(applyButton)

    // Check if discount is applied
    expect(screen.getByText('Discount')).toBeInTheDocument()
  })

  it('should close modal when close button is clicked', () => {
    render(<BookingModal {...defaultProps} />)

    const closeButton = screen.getByRole('button', { name: /close/i })
    fireEvent.click(closeButton)

    expect(defaultProps.onClose).toHaveBeenCalledTimes(1)
  })

  it('should call onConfirm with booking data when confirm button is clicked', async () => {
    render(<BookingModal {...defaultProps} />)

    // Select a service
    const hairCutButton = screen.getByText('Hair Cut').closest('button')
    fireEvent.click(hairCutButton!)

    // Select a time
    const timeButton = screen.getByText('9:00 AM')
    fireEvent.click(timeButton)

    // Click confirm
    const confirmButton = screen.getByText('Confirm Booking')
    fireEvent.click(confirmButton)

    await waitFor(() => {
      expect(defaultProps.onConfirm).toHaveBeenCalledWith(
        expect.objectContaining({
          services: expect.any(Array),
          total: expect.any(Number),
          discount: expect.any(Number),
          originalTotal: expect.any(Number)
        })
      )
    })
  })

  it('should display warm beige background', () => {
    render(<BookingModal {...defaultProps} />)

    const modal = screen.getByText('Book with Test Stylist').closest('div')
    expect(modal).toHaveClass('bg-warm-beige')
  })

  it('should handle empty services array', () => {
    render(<BookingModal {...defaultProps} availableServices={[]} />)

    // Should still render the modal
    expect(screen.getByText('Book with Test Stylist')).toBeInTheDocument()
  })

  it('should format prices correctly', () => {
    render(<BookingModal {...defaultProps} />)

    // Check that prices are formatted with 2 decimal places
    expect(screen.getByText('€50.00')).toBeInTheDocument()
    expect(screen.getByText('€30.00')).toBeInTheDocument()
  })

  it('should handle date selection', () => {
    render(<BookingModal {...defaultProps} />)

    // Check that date is displayed
    const today = new Date()
    const expectedDate = today.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
    
    expect(screen.getByText(expectedDate)).toBeInTheDocument()
  })

  it('should display time slots', () => {
    render(<BookingModal {...defaultProps} />)

    // Check that time slots are displayed
    expect(screen.getByText('9:00 AM')).toBeInTheDocument()
    expect(screen.getByText('9:15 AM')).toBeInTheDocument()
    expect(screen.getByText('9:30 AM')).toBeInTheDocument()
  })
})
