import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { customersAPI, servicesAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '../components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog';
import { 
  ArrowLeft, 
  Pencil, 
  Trash2, 
  Plus,
  Mail,
  Phone,
  MapPin,
  FileText,
  Euro,
  Calendar
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import { toast } from 'sonner';

export const CustomerDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteServiceId, setDeleteServiceId] = useState(null);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      const [customerRes, servicesRes] = await Promise.all([
        customersAPI.getOne(id),
        servicesAPI.getAll(id)
      ]);
      setCustomer(customerRes.data);
      setServices(servicesRes.data);
    } catch (error) {
      toast.error('Errore nel caricamento');
      navigate('/clienti');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteService = async () => {
    if (!deleteServiceId) return;
    try {
      await servicesAPI.delete(deleteServiceId);
      setServices(services.filter(s => s.id !== deleteServiceId));
      toast.success('Servizio eliminato');
    } catch (error) {
      toast.error('Errore durante l\'eliminazione');
    } finally {
      setDeleteServiceId(null);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'paid':
        return <Badge className="status-paid">Pagato</Badge>;
      case 'overdue':
        return <Badge className="status-overdue">Scaduto</Badge>;
      default:
        return <Badge className="status-pending">In attesa</Badge>;
    }
  };

  const totalPending = services
    .filter(s => s.status !== 'paid')
    .reduce((sum, s) => sum + s.amount, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="spinner" />
      </div>
    );
  }

  if (!customer) {
    return null;
  }

  return (
    <div className="space-y-6 animate-fade-in" data-testid="customer-detail-page">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => navigate('/clienti')}
            data-testid="back-btn"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{customer.name}</h1>
            <p className="text-muted-foreground mt-1">Dettaglio cliente</p>
          </div>
        </div>
        <div className="flex gap-2 ml-14 sm:ml-0">
          <Button 
            variant="outline"
            onClick={() => navigate(`/clienti/${id}/modifica`)}
            data-testid="edit-customer-btn"
          >
            <Pencil className="mr-2 h-4 w-4" />
            Modifica
          </Button>
          <Link to={`/template?customer=${id}`}>
            <Button data-testid="generate-template-btn">
              <FileText className="mr-2 h-4 w-4" />
              Template
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Customer Info Card */}
        <Card className="lg:col-span-1" data-testid="customer-info-card">
          <CardHeader>
            <CardTitle className="text-lg">Informazioni</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 text-sm">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <span>{customer.email}</span>
            </div>
            {customer.phone && (
              <div className="flex items-center gap-3 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span>{customer.phone}</span>
              </div>
            )}
            {(customer.address || customer.city) && (
              <div className="flex items-start gap-3 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div>
                  {customer.address && <p>{customer.address}</p>}
                  {customer.city && (
                    <p>{customer.cap && `${customer.cap} `}{customer.city}</p>
                  )}
                </div>
              </div>
            )}
            {customer.piva && (
              <div className="pt-2 border-t border-border">
                <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">P.IVA</p>
                <p className="font-mono">{customer.piva}</p>
              </div>
            )}
            {customer.codice_fiscale && (
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Codice Fiscale</p>
                <p className="font-mono">{customer.codice_fiscale}</p>
              </div>
            )}
            {customer.notes && (
              <div className="pt-2 border-t border-border">
                <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Note</p>
                <p className="text-sm">{customer.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Services Card */}
        <Card className="lg:col-span-2" data-testid="services-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg">Servizi ({services.length})</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Totale da incassare: <span className="font-mono font-semibold text-primary">€{totalPending.toLocaleString('it-IT', { minimumFractionDigits: 2 })}</span>
              </p>
            </div>
            <Link to={`/clienti/${id}/servizio/nuovo`}>
              <Button size="sm" data-testid="add-service-btn">
                <Plus className="mr-2 h-4 w-4" />
                Aggiungi
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {services.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>Nessun servizio registrato</p>
                <Link to={`/clienti/${id}/servizio/nuovo`}>
                  <Button className="mt-4" size="sm" data-testid="empty-add-service-btn">
                    <Plus className="mr-2 h-4 w-4" />
                    Aggiungi Servizio
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="rounded-lg border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-secondary/30">
                      <TableHead className="uppercase text-xs tracking-widest">Servizio</TableHead>
                      <TableHead className="uppercase text-xs tracking-widest">Importo</TableHead>
                      <TableHead className="uppercase text-xs tracking-widest">Scadenza</TableHead>
                      <TableHead className="uppercase text-xs tracking-widest">Stato</TableHead>
                      <TableHead className="uppercase text-xs tracking-widest text-right">Azioni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {services.map((service, index) => (
                      <TableRow 
                        key={service.id}
                        className="card-hover"
                        data-testid={`service-row-${index}`}
                      >
                        <TableCell>
                          <div>
                            <p className="font-medium">{service.name}</p>
                            {service.description && (
                              <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                                {service.description}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="font-mono">
                          €{service.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {format(parseISO(service.due_date), 'dd MMM yyyy', { locale: it })}
                        </TableCell>
                        <TableCell>{getStatusBadge(service.status)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => navigate(`/clienti/${id}/servizio/${service.id}/modifica`)}
                              data-testid={`edit-service-${index}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive hover:text-destructive"
                              onClick={() => setDeleteServiceId(service.id)}
                              data-testid={`delete-service-${index}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Delete Service Dialog */}
      <AlertDialog open={!!deleteServiceId} onOpenChange={() => setDeleteServiceId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Conferma Eliminazione</AlertDialogTitle>
            <AlertDialogDescription>
              Sei sicuro di voler eliminare questo servizio? Questa azione non può essere annullata.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-delete-service-btn">Annulla</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteService}
              className="bg-destructive hover:bg-destructive/90"
              data-testid="confirm-delete-service-btn"
            >
              Elimina
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
