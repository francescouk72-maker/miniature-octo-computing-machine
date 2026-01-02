import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { customersAPI, templateAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { 
  FileText, 
  Copy, 
  Download,
  User,
  Euro,
  Loader2,
  CheckCircle
} from 'lucide-react';
import { toast } from 'sonner';

export const Template = () => {
  const [searchParams] = useSearchParams();
  const preselectedCustomer = searchParams.get('customer');
  
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(preselectedCustomer || '');
  const [template, setTemplate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadCustomers();
  }, []);

  useEffect(() => {
    if (selectedCustomer) {
      generateTemplate();
    } else {
      setTemplate(null);
    }
  }, [selectedCustomer]);

  const loadCustomers = async () => {
    try {
      const res = await customersAPI.getAll();
      setCustomers(res.data);
    } catch (error) {
      toast.error('Errore nel caricamento clienti');
    } finally {
      setLoadingCustomers(false);
    }
  };

  const generateTemplate = async () => {
    if (!selectedCustomer) return;
    
    setLoading(true);
    try {
      const res = await templateAPI.preview(selectedCustomer);
      setTemplate(res.data);
    } catch (error) {
      toast.error('Errore nella generazione del template');
      setTemplate(null);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async () => {
    if (!template) return;
    
    try {
      await navigator.clipboard.writeText(template.template_text);
      setCopied(true);
      toast.success('Template copiato!');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error('Errore nella copia');
    }
  };

  const downloadTemplate = () => {
    if (!template) return;
    
    const blob = new Blob([template.template_text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `template_${template.customer_name.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Template scaricato!');
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="template-page">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Generatore Template</h1>
        <p className="text-muted-foreground mt-1">
          Genera template di sollecito per i tuoi clienti
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Customer Selection */}
        <Card className="lg:col-span-1" data-testid="customer-selection-card">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              Seleziona Cliente
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Select
              value={selectedCustomer}
              onValueChange={setSelectedCustomer}
              disabled={loadingCustomers}
            >
              <SelectTrigger className="bg-input/50" data-testid="customer-select">
                <SelectValue placeholder={loadingCustomers ? 'Caricamento...' : 'Seleziona un cliente'} />
              </SelectTrigger>
              <SelectContent>
                {customers.map((customer) => (
                  <SelectItem key={customer.id} value={customer.id}>
                    {customer.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {customers.length === 0 && !loadingCustomers && (
              <p className="text-sm text-muted-foreground mt-4 text-center">
                Nessun cliente disponibile
              </p>
            )}
          </CardContent>
        </Card>

        {/* Template Preview */}
        <Card className="lg:col-span-2" data-testid="template-preview-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Anteprima Template
            </CardTitle>
            {template && (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={copyToClipboard}
                  disabled={copied}
                  data-testid="copy-template-btn"
                >
                  {copied ? (
                    <>
                      <CheckCircle className="mr-2 h-4 w-4 text-green-500" />
                      Copiato!
                    </>
                  ) : (
                    <>
                      <Copy className="mr-2 h-4 w-4" />
                      Copia
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={downloadTemplate}
                  data-testid="download-template-btn"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Scarica
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : !selectedCustomer ? (
              <div className="text-center py-12 text-muted-foreground">
                <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p>Seleziona un cliente per generare il template</p>
              </div>
            ) : template && template.services.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <CheckCircle className="h-16 w-16 mx-auto mb-4 opacity-50 text-green-500" />
                <p className="text-lg font-medium">Nessuna scadenza</p>
                <p className="text-sm mt-1">
                  Questo cliente non ha servizi in scadenza nei prossimi 15 giorni
                </p>
              </div>
            ) : template ? (
              <div className="space-y-4">
                {/* Summary */}
                <div className="grid grid-cols-2 gap-4 p-4 rounded-lg bg-secondary/30">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-muted-foreground">Cliente</p>
                    <p className="font-semibold">{template.customer_name}</p>
                    <p className="text-sm text-muted-foreground">{template.customer_email}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs uppercase tracking-widest text-muted-foreground">Totale Dovuto</p>
                    <p className="font-mono text-2xl font-bold text-primary">
                      €{template.total_amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {template.services.length} {template.services.length === 1 ? 'servizio' : 'servizi'}
                    </p>
                  </div>
                </div>

                {/* Services List */}
                <div className="space-y-2">
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">Servizi in scadenza</p>
                  <div className="space-y-2">
                    {template.services.map((service, index) => (
                      <div 
                        key={index}
                        className="flex items-center justify-between p-3 rounded-lg bg-card border border-border"
                        data-testid={`service-item-${index}`}
                      >
                        <div>
                          <p className="font-medium">{service.name}</p>
                          <p className="text-sm text-muted-foreground font-mono">
                            Scadenza: {service.due_date.slice(0, 10)}
                          </p>
                        </div>
                        <p className="font-mono font-semibold">
                          €{service.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Template Text */}
                <div className="space-y-2">
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">Testo Template</p>
                  <Textarea
                    value={template.template_text}
                    readOnly
                    className="min-h-[300px] font-mono text-sm bg-card"
                    data-testid="template-text"
                  />
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
