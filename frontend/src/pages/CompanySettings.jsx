import { useState, useEffect } from 'react';
import { companyAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { 
  Building2, 
  Save, 
  Loader2, 
  Upload,
  Globe,
  Mail,
  Phone,
  Smartphone,
  MapPin,
  Image
} from 'lucide-react';
import { toast } from 'sonner';

export const CompanySettings = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    mobile: '',
    address: '',
    city: '',
    cap: '',
    piva: '',
    codice_fiscale: '',
    website: '',
    logo_url: '',
    notes: ''
  });

  useEffect(() => {
    loadCompany();
  }, []);

  const loadCompany = async () => {
    try {
      const res = await companyAPI.get();
      if (res.data) {
        setFormData({
          name: res.data.name || '',
          email: res.data.email || '',
          phone: res.data.phone || '',
          mobile: res.data.mobile || '',
          address: res.data.address || '',
          city: res.data.city || '',
          cap: res.data.cap || '',
          piva: res.data.piva || '',
          codice_fiscale: res.data.codice_fiscale || '',
          website: res.data.website || '',
          logo_url: res.data.logo_url || '',
          notes: res.data.notes || ''
        });
      }
    } catch (error) {
      // No company yet, that's fine
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast.error('Il nome dell\'azienda è obbligatorio');
      return;
    }
    
    setSaving(true);
    try {
      await companyAPI.update(formData);
      toast.success('Dati azienda salvati');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Errore nel salvataggio');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl" data-testid="company-settings-page">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Impostazioni Azienda</h1>
        <p className="text-muted-foreground mt-1">
          Configura i dati della tua azienda per i template e le intestazioni
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Logo Section */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Image className="h-5 w-5 text-primary" />
              Logo Aziendale
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-6">
              {/* Logo Preview */}
              <div className="w-32 h-32 rounded-lg border-2 border-dashed border-border flex items-center justify-center bg-secondary/20 overflow-hidden">
                {formData.logo_url ? (
                  <img 
                    src={formData.logo_url} 
                    alt="Logo" 
                    className="max-w-full max-h-full object-contain"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                ) : (
                  <Upload className="h-8 w-8 text-muted-foreground" />
                )}
              </div>
              <div className="flex-1 space-y-2">
                <Label htmlFor="logo_url">URL del Logo</Label>
                <Input
                  id="logo_url"
                  name="logo_url"
                  value={formData.logo_url}
                  onChange={handleChange}
                  placeholder="https://esempio.com/logo.png"
                  className="bg-input/50"
                  data-testid="logo-url-input"
                />
                <p className="text-xs text-muted-foreground">
                  Inserisci l'URL di un'immagine online (PNG, JPG). Il logo apparirà nelle intestazioni dei template.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Company Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              Dati Aziendali
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome Azienda / Ragione Sociale *</Label>
              <Input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="La Mia Azienda S.r.l."
                className="bg-input/50"
                data-testid="company-name-input"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="piva">Partita IVA</Label>
                <Input
                  id="piva"
                  name="piva"
                  value={formData.piva}
                  onChange={handleChange}
                  placeholder="IT12345678901"
                  className="bg-input/50 font-mono"
                  data-testid="company-piva-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="codice_fiscale">Codice Fiscale</Label>
                <Input
                  id="codice_fiscale"
                  name="codice_fiscale"
                  value={formData.codice_fiscale}
                  onChange={handleChange}
                  placeholder="12345678901"
                  className="bg-input/50 font-mono"
                  data-testid="company-cf-input"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contact Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Phone className="h-5 w-5 text-primary" />
              Contatti
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2">
                  <Mail className="h-4 w-4" /> Email
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="info@azienda.it"
                  className="bg-input/50"
                  data-testid="company-email-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="website" className="flex items-center gap-2">
                  <Globe className="h-4 w-4" /> Sito Web
                </Label>
                <Input
                  id="website"
                  name="website"
                  value={formData.website}
                  onChange={handleChange}
                  placeholder="www.azienda.it"
                  className="bg-input/50"
                  data-testid="company-website-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone" className="flex items-center gap-2">
                  <Phone className="h-4 w-4" /> Telefono Fisso
                </Label>
                <Input
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+39 02 12345678"
                  className="bg-input/50"
                  data-testid="company-phone-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mobile" className="flex items-center gap-2">
                  <Smartphone className="h-4 w-4" /> Cellulare
                </Label>
                <Input
                  id="mobile"
                  name="mobile"
                  value={formData.mobile}
                  onChange={handleChange}
                  placeholder="+39 333 1234567"
                  className="bg-input/50"
                  data-testid="company-mobile-input"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Address */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              Indirizzo
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="address">Indirizzo</Label>
              <Input
                id="address"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Via Roma 123"
                className="bg-input/50"
                data-testid="company-address-input"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="city">Città</Label>
                <Input
                  id="city"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="Milano"
                  className="bg-input/50"
                  data-testid="company-city-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cap">CAP</Label>
                <Input
                  id="cap"
                  name="cap"
                  value={formData.cap}
                  onChange={handleChange}
                  placeholder="20100"
                  className="bg-input/50 font-mono"
                  data-testid="company-cap-input"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Note</Label>
              <Textarea
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="Note aggiuntive..."
                className="bg-input/50 min-h-[80px]"
                data-testid="company-notes-input"
              />
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <Button 
          type="submit" 
          disabled={saving}
          className="w-full sm:w-auto btn-scale"
          data-testid="save-company-btn"
        >
          {saving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Salvataggio...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Salva Impostazioni
            </>
          )}
        </Button>
      </form>
    </div>
  );
};
