import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createSession } from '@/lib/api';
import { ArrowLeft, Loader2 } from 'lucide-react';

export function SessionCreate() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    address: '',
    square_footage: '',
    parking_spaces: '',
    lease_rate_sqft: '',
    additional_context: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const session = await createSession({
        address: formData.address,
        square_footage: parseInt(formData.square_footage),
        parking_spaces: parseInt(formData.parking_spaces),
        lease_rate_sqft: parseFloat(formData.lease_rate_sqft),
        additional_context: formData.additional_context || undefined,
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
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // Demo scenarios for quick fill
  const fillDemoScenario = (scenario: 'boulder' | 'phoenix' | 'brooklyn') => {
    const scenarios = {
      boulder: {
        address: '1847 Pearl Street, Boulder, CO 80302',
        square_footage: '11200',
        parking_spaces: '72',
        lease_rate_sqft: '28',
        additional_context: 'Prime location on Pearl Street Mall. Strong community demand with 12,000+ petition signatures.',
      },
      phoenix: {
        address: '4521 E Camelback Rd, Phoenix, AZ 85018',
        square_footage: '14000',
        parking_spaces: '95',
        lease_rate_sqft: '42',
        additional_context: 'Affluent Arcadia neighborhood. No existing petition or organic community demand.',
      },
      brooklyn: {
        address: '287 Atlantic Ave, Brooklyn, NY 11201',
        square_footage: '8500',
        parking_spaces: '12',
        lease_rate_sqft: '85',
        additional_context: 'Massive community demand but only 12 parking spaces. Street-only loading dock access.',
      },
    };

    setFormData(scenarios[scenario]);
  };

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

      <main className="container mx-auto px-4 py-8 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>New Location Evaluation</CardTitle>
            <CardDescription>
              Enter the location details to start a multi-agent evaluation.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Demo Scenarios */}
            <div className="mb-6 p-4 bg-slate-100 rounded-lg">
              <p className="text-sm font-medium mb-2">Quick Fill Demo Scenarios:</p>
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

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="address">Street Address</Label>
                <Input
                  id="address"
                  name="address"
                  placeholder="1847 Pearl Street, Boulder, CO 80302"
                  value={formData.address}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="square_footage">Square Footage</Label>
                  <Input
                    id="square_footage"
                    name="square_footage"
                    type="number"
                    placeholder="11200"
                    value={formData.square_footage}
                    onChange={handleChange}
                    required
                    min={1000}
                    max={50000}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="parking_spaces">Parking Spaces</Label>
                  <Input
                    id="parking_spaces"
                    name="parking_spaces"
                    type="number"
                    placeholder="72"
                    value={formData.parking_spaces}
                    onChange={handleChange}
                    required
                    min={0}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lease_rate_sqft">Lease Rate ($/sqft)</Label>
                  <Input
                    id="lease_rate_sqft"
                    name="lease_rate_sqft"
                    type="number"
                    step="0.01"
                    placeholder="28.00"
                    value={formData.lease_rate_sqft}
                    onChange={handleChange}
                    required
                    min={0}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="additional_context">Additional Context (optional)</Label>
                <textarea
                  id="additional_context"
                  name="additional_context"
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Any additional information about the location..."
                  value={formData.additional_context}
                  onChange={handleChange}
                />
              </div>

              {error && (
                <div className="p-3 bg-red-50 text-red-700 rounded-md text-sm">
                  {error}
                </div>
              )}

              <div className="flex gap-4">
                <Button type="submit" className="flex-1" disabled={isSubmitting}>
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
                  <Button type="button" variant="outline">
                    Cancel
                  </Button>
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
