import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { customersAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { ArrowLeft, Loader2, Save, User } from 'lucide-react';
import { toast } from 'sonner';

export const CustomerForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;
  
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    cap: '',
    piva: '',
    codice_fiscale: '',
    website: '',
    notes: ''
  });

  useEffect(() => {
    if (isEdit) {
      loadCustomer();
    }
  }, [id]);

  const loadCustomer = async () => {
    setLoading(true);
    try {
      const res = await customersAPI.getOne(id);
      setFormData({
        name: res.data.name || '',
        email: res.data.email || '',
        phone: res.data.phone || '',
        address: res.data.address || '',
        city: res.data.city || '',
        cap: res.data.cap || '',
        piva: res.data.piva || '',
        codice_fiscale: res.data.codice_fiscale || '',
        website: res.data.website || '',
        notes: res.data.notes || ''
      });
    } catch (error) {
      toast.error('Errore nel caricamento del cliente');
      navigate('/clienti');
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
    
    if (!formData.name || !formData.email) {
      toast.error('Nome e Email sono obbligatori');
      return;
    }
    
    setSaving(true);
    try {
      if (isEdit) {
        await customersAPI.update(id, formData);
        toast.success('Cliente aggiornato');
      } else {
        await customersAPI.create(formData);
        toast.success('Cliente creato');
      }
      navigate('/clienti');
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
    <div className="space-y-6 animate-fade-in max-w-3xl" data-testid="customer-form-page">
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={() => navigate(-1)}
          data-testid="back-btn"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {isEdit ? 'Modifica Cliente' : 'Nuovo Cliente'}
          </h1>
          <p className="text-muted-foreground mt-1">
            {isEdit ? 'Aggiorna i dati del cliente' : 'Inserisci i dati del nuovo cliente'}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            Dati Anagrafici
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome / Ragione Sociale *</Label>
                <Input
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Mario Rossi S.r.l."
                  className="bg-input/50"
                  data-testid="name-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="mario@esempio.it"
                  className="bg-input/50"
                  data-testid="email-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Telefono</Label>
                <Input
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+39 333 1234567"
                  className="bg-input/50"
                  data-testid="phone-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="piva">Partita IVA</Label>
                <Input
                  id="piva"
                  name="piva"
                  value={formData.piva}
                  onChange={handleChange}
                  placeholder="IT12345678901"
                  className="bg-input/50 font-mono"
                  data-testid="piva-input"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="codice_fiscale">Codice Fiscale</Label>
              <Input
                id="codice_fiscale"
                name="codice_fiscale"
                value={formData.codice_fiscale}
                onChange={handleChange}
                placeholder="RSSMRA80A01H501Z"
                className="bg-input/50 font-mono uppercase"
                data-testid="cf-input"
              />
            </div>

            {/* Address */}
            <div className="space-y-2">
              <Label htmlFor="address">Indirizzo</Label>
              <Input
                id="address"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Via Roma 123"
                className="bg-input/50"
                data-testid="address-input"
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
                  data-testid="city-input"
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
                  data-testid="cap-input"
                />
              </div>
            </div>

            {/* Website */}
            <div className="space-y-2">
              <Label htmlFor="website">Sito Web</Label>
              <Input
                id="website"
                name="website"
                value={formData.website}
                onChange={handleChange}
                placeholder="www.esempio.it"
                className="bg-input/50"
                data-testid="website-input"
              />
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Note</Label>
              <Textarea
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="Note aggiuntive sul cliente..."
                className="bg-input/50 min-h-[100px]"
                data-testid="notes-input"
              />
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <Button 
                type="submit" 
                disabled={saving}
                className="btn-scale"
                data-testid="save-btn"
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Salvataggio...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    {isEdit ? 'Aggiorna' : 'Crea Cliente'}
                  </>
                )}
              </Button>
              <Button 
                type="button" 
                variant="outline"
                onClick={() => navigate('/clienti')}
                data-testid="cancel-btn"
              >
                Annulla
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
