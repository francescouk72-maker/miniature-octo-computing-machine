import { useState, useEffect } from 'react';
import { alertsAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { ScrollArea } from '../components/ui/scroll-area';
import { 
  AlertTriangle, 
  Clock, 
  User,
  Euro,
  FileText,
  ArrowRight
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import { useNavigate } from 'react-router-dom';

export const Alerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    try {
      const res = await alertsAPI.getAll();
      setAlerts(res.data);
    } catch (error) {
      console.error('Error loading alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAlertStyle = (days) => {
    if (days < 0) return {
      bg: 'bg-destructive/10 border-destructive/30',
      badge: 'destructive',
      icon: 'text-destructive'
    };
    if (days <= 7) return {
      bg: 'bg-orange-500/10 border-orange-500/30',
      badge: 'warning',
      icon: 'text-orange-500'
    };
    return {
      bg: 'bg-yellow-500/10 border-yellow-500/30',
      badge: 'secondary',
      icon: 'text-yellow-500'
    };
  };

  const overdueAlerts = alerts.filter(a => a.days_until_due < 0);
  const urgentAlerts = alerts.filter(a => a.days_until_due >= 0 && a.days_until_due <= 7);
  const upcomingAlerts = alerts.filter(a => a.days_until_due > 7);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="spinner" />
      </div>
    );
  }

  const AlertSection = ({ title, items, icon: Icon, iconColor, emptyMessage }) => (
    <Card className="mb-6" data-testid={`alert-section-${title.toLowerCase().replace(' ', '-')}`}>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg bg-opacity-10 flex items-center justify-center ${iconColor}`}>
            <Icon className={`h-5 w-5 ${iconColor}`} />
          </div>
          {title} ({items.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-muted-foreground text-center py-4">{emptyMessage}</p>
        ) : (
          <div className="space-y-3">
            {items.map((alert, index) => {
              const style = getAlertStyle(alert.days_until_due);
              return (
                <div
                  key={alert.service.id}
                  className={`p-4 rounded-lg border ${style.bg} animate-fade-in cursor-pointer hover:opacity-80 transition-opacity`}
                  style={{ animationDelay: `${index * 50}ms` }}
                  onClick={() => navigate(`/clienti/${alert.customer.id}`)}
                  data-testid={`alert-item-${index}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <FileText className={`h-4 w-4 ${style.icon}`} />
                        <span className="font-semibold">{alert.service.name}</span>
                        <Badge variant={style.badge}>
                          {alert.days_until_due < 0 
                            ? `Scaduto da ${Math.abs(alert.days_until_due)} giorni`
                            : alert.days_until_due === 0 
                              ? 'Scade oggi!'
                              : `${alert.days_until_due} giorni`
                          }
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <User className="h-4 w-4" />
                        <span>{alert.customer.name}</span>
                      </div>
                      {alert.service.description && (
                        <p className="text-sm text-muted-foreground mt-1 truncate">
                          {alert.service.description}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono font-semibold text-lg">
                        €{alert.service.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                      </p>
                      <p className="text-sm text-muted-foreground font-mono">
                        {format(parseISO(alert.service.due_date), 'dd MMM yyyy', { locale: it })}
                      </p>
                      <Button variant="ghost" size="sm" className="mt-2">
                        Dettagli <ArrowRight className="ml-1 h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6 animate-fade-in" data-testid="alerts-page">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Avvisi Scadenze</h1>
        <p className="text-muted-foreground mt-1">
          Servizi in scadenza entro 15 giorni
        </p>
      </div>

      {alerts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Clock className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h3 className="text-lg font-semibold mb-2">Nessuna scadenza imminente</h3>
            <p className="text-muted-foreground">
              Non ci sono servizi in scadenza nei prossimi 15 giorni
            </p>
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="h-[calc(100vh-200px)]">
          <AlertSection
            title="Scaduti"
            items={overdueAlerts}
            icon={AlertTriangle}
            iconColor="text-destructive"
            emptyMessage="Nessun servizio scaduto"
          />
          
          <AlertSection
            title="Urgenti"
            items={urgentAlerts}
            icon={AlertTriangle}
            iconColor="text-orange-500"
            emptyMessage="Nessun servizio in scadenza entro 7 giorni"
          />
          
          <AlertSection
            title="In Arrivo"
            items={upcomingAlerts}
            icon={Clock}
            iconColor="text-yellow-500"
            emptyMessage="Nessun altro servizio in scadenza"
          />
        </ScrollArea>
      )}
    </div>
  );
};
