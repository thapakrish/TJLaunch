import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import { Icon, LatLng } from 'leaflet';
import { Search, MapPin, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import 'leaflet/dist/leaflet.css';

// Fix default marker icon issue with Leaflet + Webpack/Vite
const defaultIcon = new Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

export interface LocationData {
  address: string;
  city: string;
  state: string;
  zipCode: string;
  lat: number;
  lng: number;
}

interface MapLocationPickerProps {
  onLocationSelect: (location: LocationData) => void;
  initialLocation?: { lat: number; lng: number };
}

// Component to handle map click events
function MapClickHandler({ onMapClick }: { onMapClick: (latlng: LatLng) => void }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng);
    },
  });
  return null;
}

// Component to recenter map
function MapRecenter({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

export function MapLocationPicker({ onLocationSelect, initialLocation }: MapLocationPickerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState<[number, number] | null>(
    initialLocation ? [initialLocation.lat, initialLocation.lng] : null
  );
  const [mapCenter, setMapCenter] = useState<[number, number]>(
    initialLocation ? [initialLocation.lat, initialLocation.lng] : [39.8283, -98.5795] // Center of USA
  );
  const [selectedAddress, setSelectedAddress] = useState<LocationData | null>(null);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showResults, setShowResults] = useState(false);

  // Reverse geocode a position to get address
  const reverseGeocode = async (lat: number, lng: number): Promise<LocationData | null> => {
    setIsGeocoding(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
        {
          headers: {
            'Accept-Language': 'en',
          },
        }
      );
      const data = await response.json();

      if (data && data.address) {
        const addr = data.address;
        const streetNumber = addr.house_number || '';
        const street = addr.road || addr.street || '';
        const city = addr.city || addr.town || addr.village || addr.municipality || '';
        const state = addr.state || '';
        const zipCode = addr.postcode || '';

        return {
          address: `${streetNumber} ${street}`.trim() || data.display_name.split(',')[0],
          city,
          state,
          zipCode,
          lat,
          lng,
        };
      }
      return null;
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return null;
    } finally {
      setIsGeocoding(false);
    }
  };

  // Search for locations
  const searchLocations = async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setShowResults(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&countrycodes=us&limit=5&addressdetails=1`,
        {
          headers: {
            'Accept-Language': 'en',
          },
        }
      );
      const data = await response.json();
      setSearchResults(data);
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Handle selecting a search result
  const selectSearchResult = async (result: any) => {
    const lat = parseFloat(result.lat);
    const lng = parseFloat(result.lon);
    setSelectedPosition([lat, lng]);
    setMapCenter([lat, lng]);
    setShowResults(false);
    setSearchQuery(result.display_name.split(',')[0]);

    const addr = result.address;
    const streetNumber = addr?.house_number || '';
    const street = addr?.road || addr?.street || '';
    const city = addr?.city || addr?.town || addr?.village || addr?.municipality || '';
    const state = addr?.state || '';
    const zipCode = addr?.postcode || '';

    const location: LocationData = {
      address: `${streetNumber} ${street}`.trim() || result.display_name.split(',')[0],
      city,
      state,
      zipCode,
      lat,
      lng,
    };

    setSelectedAddress(location);
    onLocationSelect(location);
  };

  // Handle map click
  const handleMapClick = async (latlng: LatLng) => {
    const { lat, lng } = latlng;
    setSelectedPosition([lat, lng]);

    const location = await reverseGeocode(lat, lng);
    if (location) {
      setSelectedAddress(location);
      onLocationSelect(location);
    }
  };

  return (
    <div className="space-y-3">
      {/* Search Bar */}
      <div className="relative">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Input
              placeholder="Search for an address or city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && searchLocations()}
              className="pr-10"
            />
            {isSearching && (
              <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-slate-400" />
            )}
          </div>
          <Button type="button" onClick={searchLocations} disabled={isSearching}>
            <Search className="w-4 h-4" />
          </Button>
        </div>

        {/* Search Results Dropdown */}
        {showResults && searchResults.length > 0 && (
          <div className="absolute z-[1000] w-full mt-1 bg-white border rounded-lg shadow-lg max-h-60 overflow-y-auto">
            {searchResults.map((result, idx) => (
              <button
                key={idx}
                type="button"
                className="w-full px-3 py-2 text-left text-sm hover:bg-slate-100 border-b last:border-0 flex items-start gap-2"
                onClick={() => selectSearchResult(result)}
              >
                <MapPin className="w-4 h-4 mt-0.5 text-slate-400 flex-shrink-0" />
                <span className="line-clamp-2">{result.display_name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Map */}
      <div className="relative h-[400px] rounded-lg overflow-hidden border">
        <MapContainer
          center={mapCenter}
          zoom={initialLocation ? 14 : 4}
          style={{ height: '100%', width: '100%' }}
          className="z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler onMapClick={handleMapClick} />
          <MapRecenter center={mapCenter} />
          {selectedPosition && (
            <Marker position={selectedPosition} icon={defaultIcon} />
          )}
        </MapContainer>

        {/* Geocoding overlay */}
        {isGeocoding && (
          <div className="absolute inset-0 bg-white/50 flex items-center justify-center z-10">
            <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm">Getting address...</span>
            </div>
          </div>
        )}
      </div>

      {/* Selected Location Display */}
      {selectedAddress && (
        <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-green-600 mt-0.5" />
            <div>
              <p className="font-medium text-green-800">{selectedAddress.address}</p>
              <p className="text-sm text-green-600">
                {selectedAddress.city}, {selectedAddress.state} {selectedAddress.zipCode}
              </p>
              <p className="text-xs text-green-500 mt-1">
                Coordinates: {selectedAddress.lat.toFixed(6)}, {selectedAddress.lng.toFixed(6)}
              </p>
            </div>
          </div>
        </div>
      )}

      <p className="text-xs text-slate-500 text-center">
        Click on the map or search for an address to select a location
      </p>
    </div>
  );
}
