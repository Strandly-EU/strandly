import { useState, useEffect } from "react";
import { HeaderSimple } from "@/components/layout/HeaderSimple";
import Footer from "@/components/layout/Footer";
import { FilterPanel } from "@/components/search/FilterPanel";
import { UnifiedStylistGrid } from "@/components/search/UnifiedStylistGrid";
import { Button } from "@/components/ui/button";
import { Filter, Search as SearchIcon } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function Search() {
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLocation, setSearchLocation] = useState("");
  
  // Filter state
  const [filterLocation, setFilterLocation] = useState("");
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 1000]);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [minRating, setMinRating] = useState(0);
  const [availability, setAvailability] = useState<'any' | 'today' | 'tomorrow' | 'this-week'>('any');
  const [closestStylist, setClosestStylist] = useState(false);
  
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

        {/* Controls Bar */}
        <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex w-full lg:w-auto items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters((s) => !s)}
            >
              <Filter className="h-4 w-4 mr-2" />
              {showFilters ? "Hide Filters" : "Show Filters"}
            </Button>
            <div className="relative flex-1 lg:w-96">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by style, service, or city"
                className="pl-9"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* <Button
              variant={viewMode === "grid" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("grid")}
              className="transition-all duration-300"
            >
              <Grid className="h-4 w-4 mr-2" />
              Grid
            </Button>
            <Button
              variant={viewMode === "map" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("map")}
              className="transition-all duration-300"
            >
              <Map className="h-4 w-4 mr-2" />
              Map
            </Button> */}
          </div>
        </div>

        {/* Content Layout */}
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Filters Sidebar */}
          {showFilters && (
            <div className="w-full lg:w-80 flex-shrink-0 mb-6 lg:mb-0">
              <FilterPanel
                filters={{
                  location: filterLocation,
                  priceRange: priceRange,
                  minRating: minRating,
                  availability: availability,
                  specialties: selectedServices,
                  closestStylist: closestStylist
                }}
                onUpdateFilter={(newFilters) => {
                  if (newFilters.location !== undefined) setFilterLocation(newFilters.location);
                  if (newFilters.priceRange !== undefined) setPriceRange(newFilters.priceRange);
                  if (newFilters.minRating !== undefined) setMinRating(newFilters.minRating);
                  if (newFilters.availability !== undefined) setAvailability(newFilters.availability);
                  if (newFilters.specialties !== undefined) setSelectedServices(newFilters.specialties);
                  if (newFilters.closestStylist !== undefined) setClosestStylist(newFilters.closestStylist);
                }}
                onResetFilters={() => {
                  setFilterLocation("");
                  setPriceRange([0, 1000]);
                  setMinRating(0);
                  setAvailability("any");
                  setSelectedServices([]);
                  setSearchLocation("");
                  setClosestStylist(false);
                }}
                searchHistory={[]} // TODO: Implement search history
                onClearHistory={() => {}}
              />
            </div>
          )}

          {/* Main Content */}
          <div className="flex-1 min-h-[600px]">
            <div className="relative w-full h-full">
              {/* Grid View */}
              <div className="opacity-100 transform translate-x-0 transition-all duration-300 ease-in-out">
                <UnifiedStylistGrid 
                  columns={showFilters ? 3 : 4} 
                  query={searchQuery} 
                  location={searchLocation}
                  selectedServices={selectedServices}
                  priceRange={priceRange}
                  minRating={minRating}
                  availability={availability}
                  sortBy={sortBy}
                  closestStylist={closestStylist}
                  // onSortChange={setSortBy}
                />
              </div>

              {/* Map View - Hidden since toggle is commented out */}
              {/* <div className={`
                transition-all duration-300 ease-in-out
                ${viewMode === "map" 
                  ? "opacity-100 transform translate-x-0" 
                  : "opacity-0 transform -translate-x-4 pointer-events-none absolute inset-0"
                }
              `}>
                <StylistMap />
              </div> */}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}