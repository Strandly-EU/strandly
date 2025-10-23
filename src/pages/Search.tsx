import { useState, useEffect } from "react";
import { HeaderSimple } from "@/components/layout/HeaderSimple";
import { Footer } from "@/components/layout/Footer";
import { SearchFilters } from "@/components/search/SearchFilters";
import { UnifiedStylistGrid } from "@/components/search/UnifiedStylistGrid";
import { StylistMap } from "@/components/search/StylistMap";
import { Button } from "@/components/ui/button";
import { Grid, Map, Filter, Search as SearchIcon } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function Search() {
  const [viewMode, setViewMode] = useState<"grid" | "map">("grid");
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLocation, setSearchLocation] = useState("");
  
  // Filter state
  const [filterLocation, setFilterLocation] = useState("");
  const [priceRange, setPriceRange] = useState<[number, number]>([20, 300]);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  
  // Sort state
  const [sortBy] = useState<string>("relevance");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q") || "";
    const loc = params.get("loc") || "";
    if (q) setSearchQuery(q);
    if (loc) setSearchLocation(loc);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <HeaderSimple />
      
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-foreground mb-2">
            Find a Stylist Near You
          </h1>
          <p className="font-body text-muted-foreground">
            Discover talented Afro hair specialists in your area
          </p>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative max-w-2xl">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by style, service, or city"
              className="pl-10 h-12 text-lg bg-background border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown text-strandly-brown"
            />
          </div>
        </div>

        {/* Controls Bar */}
        <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters((s) => !s)}
              className="text-strandly-brown border-strandly-brown/30 hover:bg-strandly-brown/10"
            >
              <Filter className="h-4 w-4 mr-2" />
              {showFilters ? "Hide Filters" : "Show Filters"}
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === "grid" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("grid")}
              className={`transition-all duration-300 ${
                viewMode === "grid" 
                  ? "bg-strandly-brown text-white hover:bg-[#8B4513]" 
                  : "text-strandly-brown border-strandly-brown/30 hover:bg-strandly-brown/10"
              }`}
            >
              <Grid className="h-4 w-4 mr-2" />
              Grid
            </Button>
            <Button
              variant={viewMode === "map" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("map")}
              className={`transition-all duration-300 ${
                viewMode === "map" 
                  ? "bg-strandly-brown text-white hover:bg-[#8B4513]" 
                  : "text-strandly-brown border-strandly-brown/30 hover:bg-strandly-brown/10"
              }`}
            >
              <Map className="h-4 w-4 mr-2" />
              Map
            </Button>
          </div>
        </div>

        {/* Content Layout */}
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Filters Sidebar */}
          {showFilters && (
            <div className="w-full lg:w-80 flex-shrink-0 mb-6 lg:mb-0">
              <SearchFilters
                location={filterLocation}
                setLocation={setFilterLocation}
                priceRange={priceRange}
                setPriceRange={setPriceRange}
                selectedServices={selectedServices}
                setSelectedServices={setSelectedServices}
                onApplyFilters={() => {
                  // Apply filters by updating search location and triggering re-render
                  setSearchLocation(filterLocation);
                }}
                onClearFilters={() => {
                  // Clear all filters including search location
                  setFilterLocation("");
                  setPriceRange([20, 300]);
                  setSelectedServices([]);
                  setSearchLocation("");
                }}
              />
            </div>
          )}

          {/* Main Content */}
          <div className="flex-1 min-h-[600px]">
            <div className="relative w-full h-full">
              {/* Grid View */}
              <div className={`
                transition-all duration-300 ease-in-out
                ${viewMode === "grid" 
                  ? "opacity-100 transform translate-x-0" 
                  : "opacity-0 transform translate-x-4 pointer-events-none absolute inset-0"
                }
              `}>
                <UnifiedStylistGrid 
                  columns={showFilters ? 3 : 4} 
                  query={searchQuery} 
                  location={searchLocation}
                  selectedServices={selectedServices}
                  priceRange={priceRange}
                  sortBy={sortBy}
                  // onSortChange={setSortBy}
                />
              </div>

              {/* Map View */}
              <div className={`
                transition-all duration-300 ease-in-out
                ${viewMode === "map" 
                  ? "opacity-100 transform translate-x-0" 
                  : "opacity-0 transform -translate-x-4 pointer-events-none absolute inset-0"
                }
              `}>
                <StylistMap />
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}