# Scadenziario - Product Requirements Document

## Original Problem Statement
Creare uno scadenziario per verificare tutti i servizi venduti ad ogni cliente con date di scadenza, alert 15 giorni in anticipo, e template automatico per solleciti con intestazione aziendale completa.

---

## User Personas
- **Business Owner/Freelancer**: Gestisce più clienti con servizi ricorrenti (hosting, domini, consulenze)
- **Administrative Staff**: Necessita di una vista chiara delle scadenze e facilità nella generazione solleciti

---

## Core Requirements
- ✅ Autenticazione JWT (email/password)
- ✅ Gestione clienti con anagrafica completa + sito web
- ✅ Catalogo servizi predefiniti
- ✅ Assegnazione servizi ai clienti con costo personalizzato e data scadenza
- ✅ Alert visivi per scadenze entro 15 giorni
- ✅ Calendario mensile a matrice (clienti x giorni)
- ✅ Generatore template solleciti con intestazione aziendale
- ✅ Impostazioni azienda titolare con logo
- ✅ Tema scuro

---

## Tech Stack
- **Backend**: FastAPI (Python) + MongoDB
- **Frontend**: React + Tailwind CSS + Shadcn UI
- **Auth**: JWT tokens
- **Database**: MongoDB

---

## What's Been Implemented (January 2, 2026)

### Backend (FastAPI + MongoDB)
| Feature | Status | Endpoint |
|---------|--------|----------|
| User Registration | ✅ | POST /api/auth/register |
| User Login | ✅ | POST /api/auth/login |
| Get Current User | ✅ | GET /api/auth/me |
| Company Settings | ✅ | GET/PUT /api/company |
| Service Catalog CRUD | ✅ | /api/catalog |
| Customers CRUD | ✅ | /api/customers |
| Customer Services CRUD | ✅ | /api/services |
| Dashboard Stats | ✅ | GET /api/dashboard/stats |
| Alerts (15 days) | ✅ | GET /api/alerts |
| Monthly Calendar | ✅ | GET /api/calendar/monthly |
| Template Generator | ✅ | POST /api/template/generate |

### Frontend (React + Shadcn UI)
| Page | Path | Features |
|------|------|----------|
| Login | /login | Email/password authentication |
| Register | /register | New user registration |
| Dashboard | /dashboard | Stats, alerts, quick actions |
| Clienti | /clienti | Customer list, search, CRUD |
| Dettaglio Cliente | /clienti/:id | Customer info, services list |
| Nuovo/Modifica Cliente | /clienti/nuovo | Full customer form with website |
| Catalogo Servizi | /servizi | Predefined services management |
| Scadenze | /scadenze | Monthly matrix calendar |
| Avvisi | /alerts | Expiring services (15 days) |
| Template | /template | Reminder generator (text/HTML) |
| Impostazioni | /impostazioni | Company settings with logo |

---

## Data Models

### User
```
- id: UUID
- email: string
- name: string
- password_hash: string
- created_at: datetime
```

### Company (Owner)
```
- id: UUID
- user_id: UUID
- name: string
- email: string
- phone: string (landline)
- mobile: string (cell)
- address: string
- city: string
- cap: string
- piva: string
- codice_fiscale: string
- website: string
- logo_url: string
- notes: string
```

### Customer
```
- id: UUID
- user_id: UUID
- name: string
- email: string
- phone: string
- address: string
- city: string
- cap: string
- piva: string
- codice_fiscale: string
- website: string
- notes: string
```

### Service Catalog
```
- id: UUID
- user_id: UUID
- name: string
- description: string
- default_price: float
```

### Service (Customer Assignment)
```
- id: UUID
- user_id: UUID
- customer_id: UUID
- catalog_id: UUID (optional)
- name: string
- description: string
- amount: float
- due_date: date
- status: enum (pending, paid, overdue)
- recurring: boolean
- recurring_months: int
```

---

## Key Features Detail

### 1. Monthly Calendar Matrix
- Rows: Customer names
- Columns: Days of month (1-31)
- Cells: Show service count and total amount
- Click cell → Dialog with service breakdown

### 2. Template Generator
- Company header with logo
- Full contact info (phone, mobile, email, website)
- Service list with amounts and due dates
- Total amount due
- Two formats: Plain text and HTML
- Copy to clipboard / Download file

### 3. Alerts System
- Services expiring within 15 days
- Grouped by: Overdue, Urgent (≤7 days), Upcoming
- Click to navigate to customer detail

---

## Prioritized Backlog

### P0 - Completed ✅
- Core authentication
- Company settings with logo
- CRUD operations (customers, services, catalog)
- Calendar matrix view
- Alerts system
- Template generator with company header

### P1 - Next
- Export data (CSV/Excel)
- Advanced filters on calendar
- Batch service status updates

### P2 - Future
- SendGrid email integration (automatic reminders)
- Dashboard analytics charts
- Browser push notifications
- Multi-user team support
- Recurring service auto-renewal

---

## Installation (Windows 11)

### Prerequisites
1. Python 3.10+
2. Node.js 18+
3. MongoDB 7.0

### Quick Start
1. Clone repository from GitHub
2. Run `setup-scadenziario.bat` (first time only)
3. Run `avvia-scadenziario.bat` to start
4. Open http://localhost:3000

### Batch Files Included
- `setup-scadenziario.bat` - Initial setup
- `avvia-scadenziario.bat` - Start application
- `chiudi-scadenziario.bat` - Stop application

---

## API Reference

### Authentication
```
POST /api/auth/register - Register new user
POST /api/auth/login - Login (returns JWT)
GET /api/auth/me - Get current user
```

### Company
```
GET /api/company - Get company settings
PUT /api/company - Update company settings
```

### Customers
```
GET /api/customers - List all customers
POST /api/customers - Create customer
GET /api/customers/:id - Get customer
PUT /api/customers/:id - Update customer
DELETE /api/customers/:id - Delete customer
```

### Service Catalog
```
GET /api/catalog - List catalog services
POST /api/catalog - Create catalog service
PUT /api/catalog/:id - Update catalog service
DELETE /api/catalog/:id - Delete catalog service
```

### Services
```
GET /api/services - List services (optional: ?customer_id=)
POST /api/services - Create service
PUT /api/services/:id - Update service
DELETE /api/services/:id - Delete service
```

### Dashboard & Alerts
```
GET /api/dashboard/stats - Get statistics
GET /api/alerts - Get services expiring in 15 days
GET /api/calendar/monthly?year=&month= - Get calendar data
```

### Template
```
POST /api/template/generate - Generate reminder template
GET /api/template/preview/:customer_id - Preview template
```

---

## License
MIT License

---

*Last updated: January 2, 2026*
