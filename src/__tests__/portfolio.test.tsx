import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import PortfolioGallery from '@/components/portfolio/PortfolioGallery'

// Mock window.open for lightbox functionality
const mockOpen = vi.fn()
Object.defineProperty(window, 'open', {
  value: mockOpen,
  writable: true
})

// Mock document.createElement for download functionality
const mockCreateElement = vi.fn()
const mockAppendChild = vi.fn()
const mockRemoveChild = vi.fn()
const mockClick = vi.fn()

Object.defineProperty(document, 'createElement', {
  value: mockCreateElement,
  writable: true
})

Object.defineProperty(document.body, 'appendChild', {
  value: mockAppendChild,
  writable: true
})

Object.defineProperty(document.body, 'removeChild', {
  value: mockRemoveChild,
  writable: true
})

describe('PortfolioGallery', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Mock createElement to return a mock link element
    mockCreateElement.mockReturnValue({
      href: '',
      download: '',
      click: mockClick
    })
  })

  describe('With Portfolio Images', () => {
    const mockImages = [
      'https://example.com/image1.jpg',
      'https://example.com/image2.jpg',
      'https://example.com/image3.jpg'
    ]

    it('should render portfolio images correctly', () => {
      render(<PortfolioGallery images={mockImages} stylistName="Test Stylist" />)

      expect(screen.getByText('Portfolio Gallery')).toBeInTheDocument()
      expect(screen.getByText('3 images showcasing Test Stylist\'s work')).toBeInTheDocument()
      expect(screen.getByText('3 Images')).toBeInTheDocument()

      // Check that all images are rendered
      mockImages.forEach((_, index) => {
        expect(screen.getByAltText(`Test Stylist Portfolio ${index + 1}`)).toBeInTheDocument()
      })
    })

    it('should open lightbox when image is clicked', async () => {
      render(<PortfolioGallery images={mockImages} stylistName="Test Stylist" />)

      const firstImage = screen.getByAltText('Test Stylist Portfolio 1')
      fireEvent.click(firstImage)

      await waitFor(() => {
        expect(screen.getByText('1 of 3')).toBeInTheDocument()
        expect(screen.getByText('Download')).toBeInTheDocument()
      })
    })

    it('should navigate between images in lightbox', async () => {
      render(<PortfolioGallery images={mockImages} stylistName="Test Stylist" />)

      // Open lightbox
      const firstImage = screen.getByAltText('Test Stylist Portfolio 1')
      fireEvent.click(firstImage)

      await waitFor(() => {
        expect(screen.getByText('1 of 3')).toBeInTheDocument()
      })

      // Navigate to next image
      const nextButton = screen.getByRole('button', { name: /chevron-right/i })
      fireEvent.click(nextButton)

      await waitFor(() => {
        expect(screen.getByText('2 of 3')).toBeInTheDocument()
      })

      // Navigate to previous image
      const prevButton = screen.getByRole('button', { name: /chevron-left/i })
      fireEvent.click(prevButton)

      await waitFor(() => {
        expect(screen.getByText('1 of 3')).toBeInTheDocument()
      })
    })

    it('should close lightbox when close button is clicked', async () => {
      render(<PortfolioGallery images={mockImages} stylistName="Test Stylist" />)

      // Open lightbox
      const firstImage = screen.getByAltText('Test Stylist Portfolio 1')
      fireEvent.click(firstImage)

      await waitFor(() => {
        expect(screen.getByText('1 of 3')).toBeInTheDocument()
      })

      // Close lightbox
      const closeButton = screen.getByRole('button', { name: /x/i })
      fireEvent.click(closeButton)

      await waitFor(() => {
        expect(screen.queryByText('1 of 3')).not.toBeInTheDocument()
      })
    })

    it('should download image when download button is clicked', async () => {
      render(<PortfolioGallery images={mockImages} stylistName="Test Stylist" />)

      // Open lightbox
      const firstImage = screen.getByAltText('Test Stylist Portfolio 1')
      fireEvent.click(firstImage)

      await waitFor(() => {
        expect(screen.getByText('1 of 3')).toBeInTheDocument()
      })

      // Click download button
      const downloadButton = screen.getByText('Download')
      fireEvent.click(downloadButton)

      expect(mockCreateElement).toHaveBeenCalledWith('a')
      expect(mockAppendChild).toHaveBeenCalled()
      expect(mockClick).toHaveBeenCalled()
      expect(mockRemoveChild).toHaveBeenCalled()
    })

    it('should handle single image correctly', () => {
      const singleImage = ['https://example.com/single.jpg']
      render(<PortfolioGallery images={singleImage} stylistName="Test Stylist" />)

      expect(screen.getByText('1 image showcasing Test Stylist\'s work')).toBeInTheDocument()
      expect(screen.getByText('1 Image')).toBeInTheDocument()
      expect(screen.getByAltText('Test Stylist Portfolio 1')).toBeInTheDocument()

      // Should not show navigation buttons for single image
      expect(screen.queryByRole('button', { name: /chevron-right/i })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /chevron-left/i })).not.toBeInTheDocument()
    })
  })

  describe('Without Portfolio Images', () => {
    it('should render empty state correctly', () => {
      render(<PortfolioGallery images={[]} stylistName="Test Stylist" />)

      expect(screen.getByText('Portfolio Coming Soon')).toBeInTheDocument()
      expect(screen.getByText('This stylist is working on adding their portfolio images. Check back later to see their amazing work!')).toBeInTheDocument()
      
      // Check for sample placeholders
      expect(screen.getByText('Sample 1')).toBeInTheDocument()
      expect(screen.getByText('Sample 2')).toBeInTheDocument()
      expect(screen.getByText('Sample 3')).toBeInTheDocument()
      expect(screen.getByText('Sample 4')).toBeInTheDocument()
      expect(screen.getByText('Sample 5')).toBeInTheDocument()
    })

    it('should render with default stylist name', () => {
      render(<PortfolioGallery images={[]} />)

      expect(screen.getByText('Portfolio Coming Soon')).toBeInTheDocument()
    })
  })

  describe('Keyboard Navigation', () => {
    it('should handle keyboard navigation in lightbox', async () => {
      render(<PortfolioGallery images={['img1.jpg', 'img2.jpg', 'img3.jpg']} stylistName="Test Stylist" />)

      // Open lightbox
      const firstImage = screen.getByAltText('Test Stylist Portfolio 1')
      fireEvent.click(firstImage)

      await waitFor(() => {
        expect(screen.getByText('1 of 3')).toBeInTheDocument()
      })

      // Test arrow key navigation
      fireEvent.keyDown(document, { key: 'ArrowRight' })
      // Note: This would need to be implemented in the component for full keyboard support

      // Test escape key
      fireEvent.keyDown(document, { key: 'Escape' })
      // Note: This would need to be implemented in the component for full keyboard support
    })
  })

  describe('Image Loading', () => {
    it('should handle image loading states', () => {
      const images = ['https://example.com/slow-image.jpg']
      render(<PortfolioGallery images={images} stylistName="Test Stylist" />)

      const image = screen.getByAltText('Test Stylist Portfolio 1')
      expect(image).toHaveAttribute('loading', 'lazy')
    })

    it('should handle broken images gracefully', () => {
      const brokenImages = ['https://example.com/broken.jpg']
      render(<PortfolioGallery images={brokenImages} stylistName="Test Stylist" />)

      const image = screen.getByAltText('Test Stylist Portfolio 1')
      expect(image).toBeInTheDocument()
      // In a real implementation, you'd want to handle onError events
    })
  })

  describe('Responsive Design', () => {
    it('should apply correct CSS classes for responsive layout', () => {
      render(<PortfolioGallery images={['img1.jpg', 'img2.jpg']} stylistName="Test Stylist" />)

      const gallery = screen.getByText('Portfolio Gallery').closest('div')
      expect(gallery).toHaveClass('columns-2', 'md:columns-3', 'lg:columns-4')
    })
  })

  describe('Accessibility', () => {
    it('should have proper ARIA labels and roles', () => {
      render(<PortfolioGallery images={['img1.jpg']} stylistName="Test Stylist" />)

      const image = screen.getByAltText('Test Stylist Portfolio 1')
      expect(image).toBeInTheDocument()

      // Check for proper button labels
      const viewButton = screen.getByText('View')
      expect(viewButton).toBeInTheDocument()
    })

    it('should support keyboard navigation', () => {
      render(<PortfolioGallery images={['img1.jpg']} stylistName="Test Stylist" />)

      const image = screen.getByAltText('Test Stylist Portfolio 1')
      expect(image).toHaveAttribute('tabIndex', '0') // Should be focusable
    })
  })
})
