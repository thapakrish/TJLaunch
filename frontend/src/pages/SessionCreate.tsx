import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MapLocationPicker, type LocationData } from '@/components/MapLocationPicker';
import { createSession } from '@/lib/api';
import { ArrowLeft, Loader2, MapPin, Building, Car, DollarSign, CheckCircle } from 'lucide-react';

export function SessionCreate() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(null);

  const [siteDetails, setSiteDetails] = useState({
    square_footage: '12000',
    parking_spaces: '60',
    lease_rate_sqft: '35',
    additional_context: '',
  });

  const handleLocationSelect = (location: LocationData) => {
    setSelectedLocation(location);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedLocation) {
      setError('Please select a location on the map');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const fullAddress = `${selectedLocation.address}, ${selectedLocation.city}, ${selectedLocation.state} ${selectedLocation.zipCode}`;

      const session = await createSession({
        address: fullAddress,
        square_footage: parseInt(siteDetails.square_footage),
        parking_spaces: parseInt(siteDetails.parking_spaces),
        lease_rate_sqft: parseFloat(siteDetails.lease_rate_sqft),
        additional_context: siteDetails.additional_context || undefined,
      });

      navigate(`/sessions/${session.session_id}`);
    } catch (err) {
      setError('Failed to create session. Please try again.');
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setSiteDetails((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // Demo scenarios for quick fill
  const fillDemoScenario = (scenario: 'boulder' | 'phoenix' | 'brooklyn') => {
    const scenarios = {
      boulder: {
        location: {
          address: '1847 Pearl Street',
          city: 'Boulder',
          state: 'CO',
          zipCode: '80302',
          lat: 40.0189,
          lng: -105.2747,
        },
        details: {
          square_footage: '11200',
          parking_spaces: '72',
          lease_rate_sqft: '28',
          additional_context: 'Prime location on Pearl Street Mall. Strong community demand with 12,000+ petition signatures.',
        },
      },
      phoenix: {
        location: {
          address: '4521 E Camelback Rd',
          city: 'Phoenix',
          state: 'AZ',
          zipCode: '85018',
          lat: 33.5097,
          lng: -111.9707,
        },
        details: {
          square_footage: '14000',
          parking_spaces: '95',
          lease_rate_sqft: '42',
          additional_context: 'Affluent Arcadia neighborhood. No existing petition or organic community demand.',
        },
      },
      brooklyn: {
        location: {
          address: '287 Atlantic Ave',
          city: 'Brooklyn',
          state: 'NY',
          zipCode: '11201',
          lat: 40.6892,
          lng: -73.9894,
        },
        details: {
          square_footage: '8500',
          parking_spaces: '12',
          lease_rate_sqft: '85',
          additional_context: 'Massive community demand but only 12 parking spaces. Street-only loading dock access.',
        },
      },
    };

    const selected = scenarios[scenario];
    setSelectedLocation(selected.location);
    setSiteDetails(selected.details);
  };

  const canSubmit = selectedLocation && siteDetails.square_footage && siteDetails.parking_spaces && siteDetails.lease_rate_sqft;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="container mx-auto px-4 py-4">
          <Link to="/" className="inline-flex items-center text-slate-600 hover:text-slate-900">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Map Selection */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Select Location
                </CardTitle>
                <CardDescription>
                  Click on the map or search for an address
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* Demo Scenarios */}
                <div className="mb-4 p-3 bg-slate-100 rounded-lg">
                  <p className="text-xs font-medium mb-2 text-slate-600">Quick Demo Scenarios:</p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fillDemoScenario('boulder')}
                    >
                      Boulder, CO
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fillDemoScenario('phoenix')}
                    >
                      Phoenix, AZ
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fillDemoScenario('brooklyn')}
                    >
                      Brooklyn, NY
                    </Button>
                  </div>
                </div>

                <MapLocationPicker
                  onLocationSelect={handleLocationSelect}
                  initialLocation={selectedLocation ? { lat: selectedLocation.lat, lng: selectedLocation.lng } : undefined}
                />
              </CardContent>
            </Card>

            {/* Right: Site Details */}
            <div className="space-y-6">
              {/* Selected Location Summary */}
              <Card className={selectedLocation ? 'border-green-200 bg-green-50/30' : ''}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    {selectedLocation ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        Location Selected
                      </>
                    ) : (
                      <>
                        <MapPin className="w-4 h-4 text-slate-400" />
                        No Location Selected
                      </>
                    )}
                  </CardTitle>
                </CardHeader>
                {selectedLocation && (
                  <CardContent className="pt-0">
                    <p className="font-medium">{selectedLocation.address}</p>
                    <p className="text-sm text-slate-600">
                      {selectedLocation.city}, {selectedLocation.state} {selectedLocation.zipCode}
                    </p>
                  </CardContent>
                )}
              </Card>

              {/* Site Details Form */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building className="w-5 h-5" />
                    Site Details
                  </CardTitle>
                  <CardDescription>
                    Enter the property specifications
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="square_footage" className="flex items-center gap-2">
                      <Building className="w-4 h-4 text-slate-400" />
                      Square Footage
                    </Label>
                    <Input
                      id="square_footage"
                      name="square_footage"
                      type="number"
                      placeholder="11200"
                      value={siteDetails.square_footage}
                      onChange={handleChange}
                      required
                      min={1000}
                      max={50000}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="parking_spaces" className="flex items-center gap-2">
                      <Car className="w-4 h-4 text-slate-400" />
                      Parking Spaces
                    </Label>
                    <Input
                      id="parking_spaces"
                      name="parking_spaces"
                      type="number"
                      placeholder="72"
                      value={siteDetails.parking_spaces}
                      onChange={handleChange}
                      required
                      min={0}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="lease_rate_sqft" className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-slate-400" />
                      Lease Rate ($/sqft/year)
                    </Label>
                    <Input
                      id="lease_rate_sqft"
                      name="lease_rate_sqft"
                      type="number"
                      step="0.01"
                      placeholder="28.00"
                      value={siteDetails.lease_rate_sqft}
                      onChange={handleChange}
                      required
                      min={0}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="additional_context">Additional Context (optional)</Label>
                    <textarea
                      id="additional_context"
                      name="additional_context"
                      className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      placeholder="Any additional information about the location..."
                      value={siteDetails.additional_context}
                      onChange={handleChange}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Error Message */}
              {error && (
                <div className="p-3 bg-red-50 text-red-700 rounded-md text-sm">
                  {error}
                </div>
              )}

              {/* Submit Button */}
              <div className="flex gap-4">
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={isSubmitting || !canSubmit}
                  size="lg"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Start Evaluation'
                  )}
                </Button>
                <Link to="/sessions">
                  <Button type="button" variant="outline" size="lg">
                    Cancel
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
