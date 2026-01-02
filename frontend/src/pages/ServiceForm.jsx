import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { servicesAPI, customersAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Switch } from '../components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { Calendar } from '../components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover';
import { ArrowLeft, Loader2, Save, FileText, CalendarIcon } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import { toast } from 'sonner';
import { cn } from '../lib/utils';

export const ServiceForm = () => {
  const { customerId, serviceId } = useParams();
  const navigate = useNavigate();
  const isEdit = !!serviceId;
  
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [customer, setCustomer] = useState(null);
  const [date, setDate] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    amount: '',
    recurring: false,
    recurring_months: '',
    status: 'pending'
  });

  useEffect(() => {
    loadData();
  }, [customerId, serviceId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const customerRes = await customersAPI.getOne(customerId);
      setCustomer(customerRes.data);
      
      if (isEdit) {
        const serviceRes = await servicesAPI.getOne(serviceId);
        const service = serviceRes.data;
        setFormData({
          name: service.name || '',
          description: service.description || '',
          amount: service.amount?.toString() || '',
          recurring: service.recurring || false,
          recurring_months: service.recurring_months?.toString() || '',
          status: service.status || 'pending'
        });
        setDate(parseISO(service.due_date));
      }
    } catch (error) {
      toast.error('Errore nel caricamento');
      navigate(`/clienti/${customerId}`);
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
    
    if (!formData.name || !formData.amount || !date) {
      toast.error('Nome, Importo e Data Scadenza sono obbligatori');
      return;
    }
    
    const amount = parseFloat(formData.amount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Importo non valido');
      return;
    }
    
    setSaving(true);
    try {
      const payload = {
        name: formData.name,
        description: formData.description || null,
        amount: amount,
        due_date: format(date, 'yyyy-MM-dd'),
        recurring: formData.recurring,
        recurring_months: formData.recurring ? parseInt(formData.recurring_months) || null : null,
        status: formData.status,
        customer_id: customerId
      };
      
      if (isEdit) {
        await servicesAPI.update(serviceId, payload);
        toast.success('Servizio aggiornato');
      } else {
        await servicesAPI.create(payload);
        toast.success('Servizio creato');
      }
      navigate(`/clienti/${customerId}`);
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
    <div className="space-y-6 animate-fade-in max-w-2xl" data-testid="service-form-page">
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={() => navigate(`/clienti/${customerId}`)}
          data-testid="back-btn"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {isEdit ? 'Modifica Servizio' : 'Nuovo Servizio'}
          </h1>
          <p className="text-muted-foreground mt-1">
            Cliente: <span className="text-foreground font-medium">{customer?.name}</span>
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Dettagli Servizio
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Nome Servizio *</Label>
              <Input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="es. Hosting Web Annuale"
                className="bg-input/50"
                data-testid="service-name-input"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descrizione</Label>
              <Textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Descrizione dettagliata del servizio..."
                className="bg-input/50 min-h-[80px]"
                data-testid="service-description-input"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="amount">Importo (€) *</Label>
                <Input
                  id="amount"
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.amount}
                  onChange={handleChange}
                  placeholder="0.00"
                  className="bg-input/50 font-mono"
                  data-testid="service-amount-input"
                />
              </div>

              <div className="space-y-2">
                <Label>Data Scadenza *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal bg-input/50",
                        !date && "text-muted-foreground"
                      )}
                      data-testid="date-picker-trigger"
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {date ? format(date, 'dd MMMM yyyy', { locale: it }) : 'Seleziona data'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={date}
                      onSelect={setDate}
                      locale={it}
                      initialFocus
                      data-testid="calendar"
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Stato</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}
              >
                <SelectTrigger className="bg-input/50" data-testid="status-select">
                  <SelectValue placeholder="Seleziona stato" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">In attesa</SelectItem>
                  <SelectItem value="paid">Pagato</SelectItem>
                  <SelectItem value="overdue">Scaduto</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30 border border-border">
              <div>
                <Label htmlFor="recurring" className="text-base">Servizio Ricorrente</Label>
                <p className="text-sm text-muted-foreground">
                  Attiva se il servizio si rinnova periodicamente
                </p>
              </div>
              <Switch
                id="recurring"
                checked={formData.recurring}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, recurring: checked }))}
                data-testid="recurring-switch"
              />
            </div>

            {formData.recurring && (
              <div className="space-y-2 animate-fade-in">
                <Label htmlFor="recurring_months">Rinnovo ogni (mesi)</Label>
                <Select
                  value={formData.recurring_months}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, recurring_months: value }))}
                >
                  <SelectTrigger className="bg-input/50" data-testid="recurring-months-select">
                    <SelectValue placeholder="Seleziona periodo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Mensile (1 mese)</SelectItem>
                    <SelectItem value="3">Trimestrale (3 mesi)</SelectItem>
                    <SelectItem value="6">Semestrale (6 mesi)</SelectItem>
                    <SelectItem value="12">Annuale (12 mesi)</SelectItem>
                    <SelectItem value="24">Biennale (24 mesi)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <Button 
                type="submit" 
                disabled={saving}
                className="btn-scale"
                data-testid="save-service-btn"
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Salvataggio...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    {isEdit ? 'Aggiorna' : 'Crea Servizio'}
                  </>
                )}
              </Button>
              <Button 
                type="button" 
                variant="outline"
                onClick={() => navigate(`/clienti/${customerId}`)}
                data-testid="cancel-service-btn"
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
