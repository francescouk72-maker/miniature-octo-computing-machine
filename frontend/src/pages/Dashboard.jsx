import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dashboardAPI, alertsAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { ScrollArea } from '../components/ui/scroll-area';
import { 
  Users, 
  FileText, 
  AlertTriangle, 
  Euro, 
  Clock, 
  ArrowRight,
  Calendar,
  TrendingUp
} from 'lucide-react';
import { format, parseISO, differenceInDays } from 'date-fns';
import { it } from 'date-fns/locale';

export const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, alertsRes] = await Promise.all([
        dashboardAPI.getStats(),
        alertsAPI.getAll()
      ]);
      setStats(statsRes.data);
      setAlerts(alertsRes.data);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAlertColor = (days) => {
    if (days < 0) return 'destructive';
    if (days <= 7) return 'destructive';
    return 'warning';
  };

  const getAlertBg = (days) => {
    if (days < 0) return 'bg-destructive/10 border-destructive/30';
    if (days <= 7) return 'bg-orange-500/10 border-orange-500/30';
    return 'bg-yellow-500/10 border-yellow-500/30';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in" data-testid="dashboard">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Panoramica delle tue scadenze</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="stat-card card-hover" data-testid="stat-customers">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">Clienti</p>
                <p className="text-3xl font-bold mt-2 font-mono">{stats?.total_customers || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="stat-card card-hover" data-testid="stat-services">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">Servizi</p>
                <p className="text-3xl font-bold mt-2 font-mono">{stats?.total_services || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <FileText className="h-6 w-6 text-blue-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="stat-card card-hover" data-testid="stat-pending">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">Da Incassare</p>
                <p className="text-3xl font-bold mt-2 font-mono">
                  €{(stats?.pending_amount || 0).toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-yellow-500/10 flex items-center justify-center">
                <Euro className="h-6 w-6 text-yellow-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="stat-card card-hover" data-testid="stat-expiring">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">In Scadenza</p>
                <p className="text-3xl font-bold mt-2 font-mono text-orange-500">
                  {stats?.expiring_soon || 0}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-orange-500/10 flex items-center justify-center">
                <Clock className="h-6 w-6 text-orange-500" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2" data-testid="alerts-section">
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-orange-500" />
              </div>
              <div>
                <CardTitle className="text-lg">Avvisi Scadenze</CardTitle>
                <p className="text-sm text-muted-foreground">Servizi in scadenza entro 15 giorni</p>
              </div>
            </div>
            <Link to="/alerts">
              <Button variant="ghost" size="sm" data-testid="view-all-alerts-btn">
                Vedi tutti <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {alerts.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Clock className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>Nessuna scadenza nei prossimi 15 giorni</p>
              </div>
            ) : (
              <ScrollArea className="h-[300px] pr-4">
                <div className="space-y-3">
                  {alerts.slice(0, 10).map((alert, index) => (
                    <div
                      key={alert.service.id}
                      className={`p-4 rounded-lg border ${getAlertBg(alert.days_until_due)} animate-fade-in`}
                      style={{ animationDelay: `${index * 50}ms` }}
                      data-testid={`alert-item-${index}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold truncate">{alert.service.name}</span>
                            <Badge variant={getAlertColor(alert.days_until_due)} className="shrink-0">
                              {alert.days_until_due < 0 
                                ? `Scaduto da ${Math.abs(alert.days_until_due)}g`
                                : alert.days_until_due === 0 
                                  ? 'Scade oggi!'
                                  : `${alert.days_until_due}g`
                              }
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground truncate">
                            {alert.customer.name}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono font-semibold">
                            €{alert.service.amount.toLocaleString('it-IT', { minimumFractionDigits: 2 })}
                          </p>
                          <p className="text-xs text-muted-foreground font-mono">
                            {format(parseISO(alert.service.due_date), 'dd MMM yyyy', { locale: it })}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card data-testid="quick-actions">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-primary" />
              </div>
              <CardTitle className="text-lg">Azioni Rapide</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link to="/clienti/nuovo" className="block">
              <Button variant="outline" className="w-full justify-start card-hover" data-testid="quick-add-customer">
                <Users className="mr-3 h-4 w-4" />
                Nuovo Cliente
              </Button>
            </Link>
            <Link to="/clienti" className="block">
              <Button variant="outline" className="w-full justify-start card-hover" data-testid="quick-view-customers">
                <FileText className="mr-3 h-4 w-4" />
                Gestisci Servizi
              </Button>
            </Link>
            <Link to="/template" className="block">
              <Button variant="outline" className="w-full justify-start card-hover" data-testid="quick-template">
                <Calendar className="mr-3 h-4 w-4" />
                Genera Template
              </Button>
            </Link>
            <Link to="/scadenze" className="block">
              <Button variant="outline" className="w-full justify-start card-hover" data-testid="quick-calendar">
                <Calendar className="mr-3 h-4 w-4" />
                Calendario Scadenze
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Overdue Alert Banner */}
      {stats?.overdue_count > 0 && (
        <Card className="border-destructive/50 bg-destructive/5" data-testid="overdue-banner">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5 text-destructive" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-destructive">
                  {stats.overdue_count} {stats.overdue_count === 1 ? 'servizio scaduto' : 'servizi scaduti'}
                </p>
                <p className="text-sm text-muted-foreground">
                  Hai pagamenti in ritardo che richiedono attenzione immediata
                </p>
              </div>
              <Link to="/alerts">
                <Button variant="destructive" size="sm" data-testid="view-overdue-btn">
                  Visualizza
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
