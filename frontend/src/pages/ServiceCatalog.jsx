import { useState, useEffect } from 'react';
import { catalogAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '../components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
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
  Plus, 
  Search, 
  Pencil, 
  Trash2,
  Package,
  Loader2,
  Save
} from 'lucide-react';
import { toast } from 'sonner';

export const ServiceCatalog = () => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    default_price: ''
  });

  useEffect(() => {
    loadServices();
  }, []);

  const loadServices = async () => {
    try {
      const res = await catalogAPI.getAll();
      setServices(res.data);
    } catch (error) {
      toast.error('Errore nel caricamento servizi');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (service = null) => {
    if (service) {
      setEditingService(service);
      setFormData({
        name: service.name || '',
        description: service.description || '',
        default_price: service.default_price?.toString() || ''
      });
    } else {
      setEditingService(null);
      setFormData({ name: '', description: '', default_price: '' });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingService(null);
    setFormData({ name: '', description: '', default_price: '' });
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error('Il nome del servizio è obbligatorio');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        default_price: formData.default_price ? parseFloat(formData.default_price) : null
      };

      if (editingService) {
        await catalogAPI.update(editingService.id, payload);
        toast.success('Servizio aggiornato');
      } else {
        await catalogAPI.create(payload);
        toast.success('Servizio creato');
      }
      
      handleCloseDialog();
      loadServices();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Errore nel salvataggio');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await catalogAPI.delete(deleteId);
      setServices(services.filter(s => s.id !== deleteId));
      toast.success('Servizio eliminato');
    } catch (error) {
      toast.error('Errore durante l\'eliminazione');
    } finally {
      setDeleteId(null);
    }
  };

  const filteredServices = services.filter(s => 
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in" data-testid="catalog-page">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Catalogo Servizi</h1>
          <p className="text-muted-foreground mt-1">Gestisci i servizi che offri ai tuoi clienti</p>
        </div>
        <Button className="btn-scale" onClick={() => handleOpenDialog()} data-testid="add-catalog-btn">
          <Plus className="mr-2 h-4 w-4" />
          Nuovo Servizio
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              Lista Servizi ({filteredServices.length})
            </CardTitle>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Cerca servizio..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 bg-input/50"
                data-testid="search-catalog-input"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredServices.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Package className="h-16 w-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg">Nessun servizio trovato</p>
              <p className="text-sm mt-1">Inizia creando il tuo primo servizio</p>
              <Button className="mt-4" onClick={() => handleOpenDialog()} data-testid="empty-add-catalog-btn">
                <Plus className="mr-2 h-4 w-4" />
                Aggiungi Servizio
              </Button>
            </div>
          ) : (
            <div className="rounded-lg border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-secondary/30">
                    <TableHead className="uppercase text-xs tracking-widest">Nome</TableHead>
                    <TableHead className="uppercase text-xs tracking-widest">Descrizione</TableHead>
                    <TableHead className="uppercase text-xs tracking-widest">Prezzo Base</TableHead>
                    <TableHead className="uppercase text-xs tracking-widest text-right">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredServices.map((service, index) => (
                    <TableRow 
                      key={service.id} 
                      className="card-hover animate-fade-in"
                      style={{ animationDelay: `${index * 30}ms` }}
                      data-testid={`catalog-row-${index}`}
                    >
                      <TableCell className="font-medium">{service.name}</TableCell>
                      <TableCell className="text-muted-foreground max-w-[300px] truncate">
                        {service.description || '-'}
                      </TableCell>
                      <TableCell className="font-mono">
                        {service.default_price 
                          ? `€${service.default_price.toLocaleString('it-IT', { minimumFractionDigits: 2 })}`
                          : '-'
                        }
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenDialog(service)}
                            data-testid={`edit-catalog-${index}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleteId(service.id)}
                            data-testid={`delete-catalog-${index}`}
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

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingService ? 'Modifica Servizio' : 'Nuovo Servizio'}
            </DialogTitle>
            <DialogDescription>
              {editingService 
                ? 'Modifica i dettagli del servizio nel catalogo'
                : 'Aggiungi un nuovo servizio al catalogo'
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome Servizio *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="es. Hosting Web"
                className="bg-input/50"
                data-testid="catalog-name-input"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">Descrizione</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Descrizione del servizio..."
                className="bg-input/50 min-h-[80px]"
                data-testid="catalog-description-input"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="default_price">Prezzo Base (€)</Label>
              <Input
                id="default_price"
                type="number"
                step="0.01"
                min="0"
                value={formData.default_price}
                onChange={(e) => setFormData(prev => ({ ...prev, default_price: e.target.value }))}
                placeholder="0.00 (opzionale)"
                className="bg-input/50 font-mono"
                data-testid="catalog-price-input"
              />
              <p className="text-xs text-muted-foreground">
                Il prezzo può essere modificato quando associ il servizio a un cliente
              </p>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={handleCloseDialog} data-testid="cancel-catalog-btn">
              Annulla
            </Button>
            <Button onClick={handleSave} disabled={saving} data-testid="save-catalog-btn">
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Salvataggio...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {editingService ? 'Aggiorna' : 'Crea'}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Conferma Eliminazione</AlertDialogTitle>
            <AlertDialogDescription>
              Sei sicuro di voler eliminare questo servizio dal catalogo?
              Questa azione non può essere annullata.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-delete-catalog-btn">Annulla</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              className="bg-destructive hover:bg-destructive/90"
              data-testid="confirm-delete-catalog-btn"
            >
              Elimina
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
