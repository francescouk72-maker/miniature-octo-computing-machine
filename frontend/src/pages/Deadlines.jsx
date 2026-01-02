import { useState, useEffect } from 'react';
import { servicesAPI, customersAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Calendar } from '../components/ui/calendar';
import { ScrollArea } from '../components/ui/scroll-area';
import { 
  CalendarDays, 
  FileText,
  Euro,
  User
} from 'lucide-react';
import { format, parseISO, isSameDay, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';
import { it } from 'date-fns/locale';
import { useNavigate } from 'react-router-dom';

export const Deadlines = () => {
  const [services, setServices] = useState([]);
  const [customers, setCustomers] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [servicesRes, customersRes] = await Promise.all([
        servicesAPI.getAll(),
        customersAPI.getAll()
      ]);
      setServices(servicesRes.data);
      
      // Create customer lookup map
      const customerMap = {};
      customersRes.data.forEach(c => {
        customerMap[c.id] = c;
      });
      setCustomers(customerMap);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Get services for selected date
  const selectedDateServices = services.filter(s => {
    try {
      const dueDate = parseISO(s.due_date);
      return isSameDay(dueDate, selectedDate);
    } catch {
      return false;
    }
  });

  // Get dates with deadlines for the current month
  const datesWithDeadlines = services.reduce((acc, s) => {
    try {
      const dueDate = parseISO(s.due_date);
      const dateStr = format(dueDate, 'yyyy-MM-dd');
      if (!acc[dateStr]) {
        acc[dateStr] = { count: 0, total: 0, hasOverdue: false };
      }
      acc[dateStr].count += 1;
      acc[dateStr].total += s.amount;
      if (s.status === 'overdue' || dueDate < new Date()) {
        acc[dateStr].hasOverdue = true;
      }
    } catch {
      // ignore invalid dates
    }
    return acc;
  }, {});

  const getStatusBadge = (status, dueDate) => {
    const isPast = parseISO(dueDate) < new Date();
    if (status === 'paid') {
      return <Badge className="status-paid">Pagato</Badge>;
    }
    if (status === 'overdue' || isPast) {
      return <Badge className="status-overdue">Scaduto</Badge>;
    }
    return <Badge className="status-pending">In attesa</Badge>;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in" data-testid="deadlines-page">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Calendario Scadenze</h1>
        <p className="text-muted-foreground mt-1">
          Visualizza tutte le scadenze per data
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <Card className="lg:col-span-1" data-testid="calendar-card">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              Calendario
            </CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              month={currentMonth}
              onMonthChange={setCurrentMonth}
              locale={it}
              modifiers={{
                hasDeadline: (date) => {
                  const dateStr = format(date, 'yyyy-MM-dd');
                  return !!datesWithDeadlines[dateStr];
                },
                hasOverdue: (date) => {
                  const dateStr = format(date, 'yyyy-MM-dd');
                  return datesWithDeadlines[dateStr]?.hasOverdue;
                }
              }}
              modifiersStyles={{
                hasDeadline: {
                  backgroundColor: 'hsl(var(--primary) / 0.2)',
                  fontWeight: 'bold'
                },
                hasOverdue: {
                  backgroundColor: 'hsl(var(--destructive) / 0.2)',
                  fontWeight: 'bold'
                }
              }}
              className="rounded-md border"
              data-testid="calendar"
            />
          </CardContent>
        </Card>

        {/* Services for Selected Date */}
        <Card className="lg:col-span-2" data-testid="selected-date-services">
          <CardHeader>
            <CardTitle className="text-lg">
              Scadenze del {format(selectedDate, 'd MMMM yyyy', { locale: it })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedDateServices.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <CalendarDays className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p>Nessuna scadenza per questa data</p>
              </div>
            ) : (
              <ScrollArea className="h-[400px] pr-4">
                <div className="space-y-3">
                  {selectedDateServices.map((service, index) => {
                    const customer = customers[service.customer_id];
                    return (
                      <div
                        key={service.id}
                        className="p-4 rounded-lg bg-card border border-border card-hover cursor-pointer animate-fade-in"
                        style={{ animationDelay: `${index * 50}ms` }}
                        onClick={() => navigate(`/clienti/${service.customer_id}`)}
                        data-testid={`service-item-${index}`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2">
                              <FileText className="h-4 w-4 text-primary" />
                              <span className="font-semibold">{service.name}</span>
                              {getStatusBadge(service.status, service.due_date)}
                            </div>
                            {customer && (
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <User className="h-4 w-4" />
                                <span>{customer.name}</span>
                              </div>
                            )}
                            {service.description && (
                              <p className="text-sm text-muted-foreground mt-1 truncate">
                                {service.description}
                              </p>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-mono font-semibold text-lg">
                              €{service.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Monthly Summary */}
      <Card data-testid="monthly-summary">
        <CardHeader>
          <CardTitle className="text-lg">
            Riepilogo {format(currentMonth, 'MMMM yyyy', { locale: it })}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {(() => {
            const start = startOfMonth(currentMonth);
            const end = endOfMonth(currentMonth);
            const monthServices = services.filter(s => {
              try {
                const dueDate = parseISO(s.due_date);
                return dueDate >= start && dueDate <= end;
              } catch {
                return false;
              }
            });
            
            const totalAmount = monthServices.reduce((sum, s) => sum + s.amount, 0);
            const pendingCount = monthServices.filter(s => s.status !== 'paid').length;
            const paidCount = monthServices.filter(s => s.status === 'paid').length;
            
            return (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-lg bg-secondary/30">
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">Totale Scadenze</p>
                  <p className="text-2xl font-bold font-mono">{monthServices.length}</p>
                </div>
                <div className="p-4 rounded-lg bg-secondary/30">
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">Importo Totale</p>
                  <p className="text-2xl font-bold font-mono text-primary">
                    €{totalAmount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-secondary/30">
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">In Attesa</p>
                  <p className="text-2xl font-bold font-mono text-yellow-500">{pendingCount}</p>
                </div>
                <div className="p-4 rounded-lg bg-secondary/30">
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">Pagati</p>
                  <p className="text-2xl font-bold font-mono text-green-500">{paidCount}</p>
                </div>
              </div>
            );
          })()}
        </CardContent>
      </Card>
    </div>
  );
};
