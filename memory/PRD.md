# Scadenziario - Product Requirements Document

## Original Problem Statement
Creare uno scadenziario per verificare tutti i servizi venduti ad ogni cliente con date di scadenza, alert 15 giorni in anticipo, e template automatico per solleciti.

## User Personas
- **Business Owner/Freelancer**: Gestisce più clienti con servizi ricorrenti (hosting, domini, consulenze)
- **Administrative Staff**: Necessita di una vista chiara delle scadenze e facilità nella generazione solleciti

## Core Requirements
- Autenticazione JWT (email/password)
- Gestione clienti con anagrafica completa
- Catalogo servizi predefiniti
- Assegnazione servizi ai clienti con costo personalizzato e data scadenza
- Alert visivi per scadenze entro 15 giorni
- Calendario mensile a matrice (clienti x giorni)
- Generatore template solleciti
- Tema scuro

## What's Been Implemented (January 2, 2026)

### Backend (FastAPI + MongoDB)
- ✅ Auth: JWT registration/login/me
- ✅ Customers CRUD
- ✅ Service Catalog CRUD
- ✅ Customer Services CRUD
- ✅ Alerts API (scadenze entro 15 giorni)
- ✅ Dashboard Stats API
- ✅ Monthly Calendar API (matrice clienti x giorni)
- ✅ Template Generator API

### Frontend (React + Shadcn UI)
- ✅ Login/Register pages con tema dark
- ✅ Dashboard con stats e avvisi
- ✅ Gestione Clienti (CRUD)
- ✅ Catalogo Servizi (CRUD)
- ✅ Scheda Cliente con dropdown servizi dal catalogo
- ✅ Calendario mensile a matrice
- ✅ Dialog dettaglio scadenze con breakdown
- ✅ Pagina Avvisi (Scaduti, Urgenti, In Arrivo)
- ✅ Generatore Template con copia/download

## Prioritized Backlog

### P0 - Done
- Core authentication
- CRUD operations
- Calendar matrix view
- Alerts system
- Template generator

### P1 - Next
- Persistenza stato pagamento
- Filtri avanzati su calendario
- Export dati (CSV/Excel)

### P2 - Future
- Email automatiche (integrazione SendGrid/Resend)
- Dashboard con grafici
- Notifiche push/browser
- Multi-utente (team)

## Next Tasks
1. Aggiungere validazione più robusta sui form
2. Implementare ricerca avanzata clienti
3. Aggiungere paginazione liste lunghe
4. Considerare integrazione email per invio automatico template
