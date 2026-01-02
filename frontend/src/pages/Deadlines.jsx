import { useState, useEffect } from 'react';
import { dashboardAPI, customersAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { ScrollArea } from '../components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { 
  ChevronLeft, 
  ChevronRight, 
  CalendarDays,
  Euro,
  FileText,
  X
} from 'lucide-react';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

const MONTH_NAMES = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'
];

export const Deadlines = () => {
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarData, setCalendarData] = useState(null);
  const [selectedCell, setSelectedCell] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth() + 1;

  useEffect(() => {
    loadCalendarData();
  }, [year, month]);

  const loadCalendarData = async () => {
    setLoading(true);
    try {
      const res = await dashboardAPI.getMonthlyCalendar(year, month);
      setCalendarData(res.data);
    } catch (error) {
      console.error('Error loading calendar:', error);
    } finally {
      setLoading(false);
    }
  };

  const goToPrevMonth = () => {
    setCurrentDate(new Date(year, month - 2, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(year, month, 1));
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const handleCellClick = (customer, day, services) => {
    if (services && services.length > 0) {
      setSelectedCell({ customer, day, services });
      setDialogOpen(true);
    }
  };

  const getTotalForServices = (services) => {
    return services.reduce((sum, s) => sum + s.amount, 0);
  };

  const getCellClass = (services) => {
    if (!services || services.length === 0) return '';
    const hasOverdue = services.some(s => s.status === 'overdue');
    if (hasOverdue) return 'bg-destructive/20 hover:bg-destructive/30';
    return 'bg-primary/20 hover:bg-primary/30';
  };

  if (loading && !calendarData) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="spinner" />
      </div>
    );
  }

  const daysInMonth = calendarData?.days_in_month || 31;
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <div className="space-y-6 animate-fade-in" data-testid="deadlines-page">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Calendario Scadenze</h1>
          <p className="text-muted-foreground mt-1">Vista mensile delle scadenze per cliente</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={goToPrevMonth} data-testid="prev-month-btn">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" onClick={goToToday} data-testid="today-btn">
            Oggi
          </Button>
          <Button variant="outline" size="icon" onClick={goToNextMonth} data-testid="next-month-btn">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xl flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-primary" />
            {MONTH_NAMES[month - 1]} {year}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="w-full">
            <div className="min-w-[1200px]">
              {/* Header Row - Days */}
              <div className="flex border-b border-border sticky top-0 bg-card z-10">
                <div className="w-48 min-w-[192px] p-3 border-r border-border bg-secondary/30 font-semibold text-sm uppercase tracking-widest">
                  Cliente
                </div>
                {days.map(day => (
                  <div 
                    key={day}
                    className="flex-1 min-w-[40px] p-2 text-center border-r border-border bg-secondary/30 font-mono text-sm"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Customer Rows */}
              {calendarData?.customers && calendarData.customers.length > 0 ? (
                calendarData.customers.map((customerData, index) => (
                  <div 
                    key={customerData.customer.id} 
                    className="flex border-b border-border hover:bg-secondary/10 transition-colors"
                    data-testid={`calendar-row-${index}`}
                  >
                    <div className="w-48 min-w-[192px] p-3 border-r border-border font-medium truncate">
                      {customerData.customer.name}
                    </div>
                    {days.map(day => {
                      const services = customerData.days[day] || [];
                      return (
                        <div 
                          key={day}
                          className={`flex-1 min-w-[40px] p-1 border-r border-border cursor-pointer transition-colors ${getCellClass(services)}`}
                          onClick={() => handleCellClick(customerData.customer, day, services)}
                          data-testid={`cell-${customerData.customer.id}-${day}`}
                        >
                          {services.length > 0 && (
                            <div className="flex flex-col items-center justify-center h-full min-h-[40px]">
                              <span className="text-xs font-bold">{services.length}</span>
                              <span className="text-[10px] font-mono text-muted-foreground">
                                €{getTotalForServices(services).toLocaleString('it-IT', { maximumFractionDigits: 0 })}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))
              ) : (
                <div className="p-12 text-center text-muted-foreground">
                  <CalendarDays className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg">Nessun cliente trovato</p>
                  <p className="text-sm">Aggiungi dei clienti per visualizzare le scadenze</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Legend */}
      <div className="flex gap-6 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-primary/20 border border-primary/40" />
          <span className="text-muted-foreground">Scadenze in programma</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-destructive/20 border border-destructive/40" />
          <span className="text-muted-foreground">Scadenze con pagamenti scaduti</span>
        </div>
      </div>

      {/* Detail Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              {selectedCell && (
                <>
                  Scadenze del {selectedCell.day} {MONTH_NAMES[month - 1]}
                </>
              )}
            </DialogTitle>
          </DialogHeader>
          
          {selectedCell && (
            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-secondary/30">
                <p className="text-xs uppercase tracking-widest text-muted-foreground">Cliente</p>
                <p className="font-semibold text-lg">{selectedCell.customer.name}</p>
                {selectedCell.customer.email && (
                  <p className="text-sm text-muted-foreground">{selectedCell.customer.email}</p>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs uppercase tracking-widest text-muted-foreground">
                  Servizi in scadenza ({selectedCell.services.length})
                </p>
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {selectedCell.services.map((service, index) => (
                    <div 
                      key={service.id}
                      className="p-3 rounded-lg bg-card border border-border"
                      data-testid={`dialog-service-${index}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-primary" />
                            <span className="font-medium">{service.name}</span>
                            {service.status === 'overdue' && (
                              <Badge variant="destructive" className="text-xs">Scaduto</Badge>
                            )}
                          </div>
                          {service.description && (
                            <p className="text-sm text-muted-foreground mt-1">{service.description}</p>
                          )}
                        </div>
                        <p className="font-mono font-semibold text-lg shrink-0">
                          €{service.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-lg bg-primary/10 border border-primary/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Euro className="h-5 w-5 text-primary" />
                    <span className="font-semibold">Totale Dovuto</span>
                  </div>
                  <span className="font-mono text-2xl font-bold text-primary">
                    €{getTotalForServices(selectedCell.services).toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
