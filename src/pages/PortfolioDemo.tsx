import { useState } from 'react'
import { HeaderSimple } from '@/components/layout/HeaderSimple'
import Footer from '@/components/layout/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PortfolioGallery } from '@/components/shared/PortfolioGallery'
import { Star, MapPin } from 'lucide-react'

// Sample portfolio data
const samplePortfolios = {
  withImages: [
    '/assets/braiding-service.jpg',
    '/assets/hair-dyeing.jpg',
    '/assets/wig-installation.jpg',
    '/assets/hero-image.png'
  ],
  empty: [],
  singleImage: ['/assets/hero-image.png']
}

const sampleStylists = [
  {
    id: 1,
    name: 'Amara Johnson',
    location: 'London, UK',
    rating: 4.9,
    portfolio: samplePortfolios.withImages,
    bio: 'Professional Afro hair stylist with over 8 years of experience specializing in natural hair care, braiding, and protective styles.'
  },
  {
    id: 2,
    name: 'Zara Williams',
    location: 'Manchester, UK',
    rating: 4.8,
    portfolio: samplePortfolios.singleImage,
    bio: 'Expert in loc maintenance, twists, and natural hair treatments. Passionate about healthy hair care and styling.'
  },
  {
    id: 3,
    name: 'Kemi Adebayo',
    location: 'Birmingham, UK',
    rating: 4.7,
    portfolio: samplePortfolios.empty,
    bio: 'Specialist in protective styles and natural hair care. Committed to promoting healthy hair practices.'
  }
]

export default function PortfolioDemo() {
  const [selectedStylist, setSelectedStylist] = useState(sampleStylists[0])

  return (
    <div className="min-h-screen bg-background">
      <HeaderSimple />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-8">
          <h1 className="font-display text-4xl text-foreground mb-4">Portfolio Gallery Demo</h1>
          <p className="font-body text-muted-foreground text-lg max-w-2xl mx-auto">
            Explore the portfolio functionality with different stylist profiles. 
            Click on images to view them in fullscreen with navigation controls.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Stylist Selection */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>Select Stylist</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {sampleStylists.map((stylist) => (
                  <div
                    key={stylist.id}
                    className={`p-4 rounded-lg border cursor-pointer transition-all ${
                      selectedStylist.id === stylist.id
                        ? 'border-cocoa-brown bg-cocoa-brown/5'
                        : 'border-border hover:border-cocoa-brown/50'
                    }`}
                    onClick={() => setSelectedStylist(stylist)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-display text-lg text-foreground">{stylist.name}</h3>
                      <Badge variant="secondary">
                        {stylist.portfolio.length} {stylist.portfolio.length === 1 ? 'image' : 'images'}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground text-sm mb-2">
                      <MapPin className="h-4 w-4" />
                      {stylist.location}
                    </div>
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4 fill-cocoa-brown text-cocoa-brown" />
                      <span className="text-sm font-medium text-cocoa-brown">{stylist.rating}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                      {stylist.bio}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Portfolio Features */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Portfolio Features</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-cocoa-brown rounded-full"></div>
                    Click images to view in fullscreen
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-cocoa-brown rounded-full"></div>
                    Navigate with arrow buttons
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-cocoa-brown rounded-full"></div>
                    Download images directly
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-cocoa-brown rounded-full"></div>
                    Responsive masonry layout
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-cocoa-brown rounded-full"></div>
                    Lazy loading for performance
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-cocoa-brown rounded-full"></div>
                    Empty state with placeholders
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Portfolio Display */}
          <div className="lg:col-span-2">
            <Tabs defaultValue="gallery" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="gallery">Portfolio Gallery</TabsTrigger>
                <TabsTrigger value="code">Implementation</TabsTrigger>
              </TabsList>

              <TabsContent value="gallery" className="mt-6">
                <PortfolioGallery 
                  images={(selectedStylist.portfolio as string[]).map((url, index) => ({
                    url,
                    alt: `Portfolio image ${index + 1} for ${selectedStylist.name}`
                  }))}
                  stylistName={selectedStylist.name}
                />
              </TabsContent>

              <TabsContent value="code" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Code Implementation</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <h4 className="font-semibold text-foreground mb-2">Component Usage:</h4>
                        <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
{`<PortfolioGallery 
  images={portfolioUrls}
  stylistName={stylistName}
/>`}
                        </pre>
                      </div>

                      <div>
                        <h4 className="font-semibold text-foreground mb-2">Props:</h4>
                        <ul className="space-y-1 text-sm text-muted-foreground">
                          <li><code className="bg-muted px-1 rounded">images: string[]</code> - Array of image URLs</li>
                          <li><code className="bg-muted px-1 rounded">stylistName?: string</code> - Name for alt text and downloads</li>
                          <li><code className="bg-muted px-1 rounded">className?: string</code> - Additional CSS classes</li>
                        </ul>
                      </div>

                      <div>
                        <h4 className="font-semibold text-foreground mb-2">Features:</h4>
                        <ul className="space-y-1 text-sm text-muted-foreground">
                          <li>• Responsive masonry layout (2-4 columns)</li>
                          <li>• Fullscreen lightbox with navigation</li>
                          <li>• Image download functionality</li>
                          <li>• Keyboard navigation support</li>
                          <li>• Lazy loading for performance</li>
                          <li>• Empty state with placeholders</li>
                          <li>• Hover effects and transitions</li>
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Test Different States */}
        <section className="mt-12">
          <h2 className="font-display text-2xl text-foreground mb-6 text-center">Test Different States</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Multiple Images</CardTitle>
              </CardHeader>
              <CardContent>
                <PortfolioGallery 
                  images={samplePortfolios.withImages.map((url, index) => ({
                    url,
                    alt: `Demo image ${index + 1}`
                  }))}
                  stylistName="Demo Stylist"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Single Image</CardTitle>
              </CardHeader>
              <CardContent>
                <PortfolioGallery 
                  images={samplePortfolios.singleImage.map((url, index) => ({
                    url,
                    alt: `Demo image ${index + 1}`
                  }))}
                  stylistName="Demo Stylist"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Empty Portfolio</CardTitle>
              </CardHeader>
              <CardContent>
                <PortfolioGallery 
                  images={samplePortfolios.empty}
                  stylistName="Demo Stylist"
                />
              </CardContent>
            </Card>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
