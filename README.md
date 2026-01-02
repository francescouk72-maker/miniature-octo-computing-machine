# Scadenziario

Applicazione per la gestione delle scadenze dei servizi venduti ai clienti.

## Funzionalità

- **Autenticazione** - Login e registrazione utenti
- **Gestione Clienti** - Anagrafica completa (nome, email, telefono, indirizzo, P.IVA, CF)
- **Catalogo Servizi** - Crea servizi predefiniti con prezzo base
- **Assegnazione Servizi** - Associa servizi ai clienti con prezzo personalizzato e data scadenza
- **Calendario Scadenze** - Vista mensile a matrice (clienti x giorni)
- **Avvisi** - Alert per servizi in scadenza entro 15 giorni
- **Template Solleciti** - Genera template email con breakdown importi

## Tecnologie

- **Backend**: FastAPI (Python)
- **Frontend**: React + Tailwind CSS + Shadcn UI
- **Database**: MongoDB

---

## Installazione su Windows 11

### Prerequisiti

1. **Python 3.10+** - [Download](https://www.python.org/downloads/)
2. **Node.js 18+** - [Download](https://nodejs.org/)
3. **MongoDB 7.0** - [Download](https://www.mongodb.com/try/download/community)

### Setup Rapido

1. **Clona o scarica** il progetto
2. **Doppio click** su `setup-scadenziario.bat` (esegui come amministratore se necessario)
3. Attendi il completamento del setup
4. **Doppio click** su `avvia-scadenziario.bat`
5. L'applicazione si aprirà nel browser su `http://localhost:3000`

### File Batch Inclusi

| File | Descrizione |
|------|-------------|
| `setup-scadenziario.bat` | Configura l'ambiente (esegui solo la prima volta) |
| `avvia-scadenziario.bat` | Avvia l'applicazione |
| `chiudi-scadenziario.bat` | Arresta l'applicazione |

---

## Installazione Manuale

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

Crea `backend/.env`:
```
MONGO_URL=mongodb://localhost:27017
DB_NAME=scadenziario
JWT_SECRET=tua-chiave-segreta
CORS_ORIGINS=http://localhost:3000
```

Avvia:
```bash
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### Frontend

```bash
cd frontend
npm install
```

Crea `frontend/.env`:
```
REACT_APP_BACKEND_URL=http://localhost:8001
```

Avvia:
```bash
npm start
```

---

## Utilizzo

1. Apri `http://localhost:3000`
2. Registra un nuovo account
3. Crea servizi nel **Catalogo Servizi**
4. Aggiungi **Clienti**
5. Assegna servizi ai clienti con date di scadenza
6. Visualizza il **Calendario** per vedere tutte le scadenze
7. Controlla gli **Avvisi** per le scadenze imminenti
8. Genera **Template** per i solleciti di pagamento

---

## Struttura Progetto

```
scadenziario/
├── backend/
│   ├── server.py          # API FastAPI
│   ├── requirements.txt   # Dipendenze Python
│   └── .env               # Configurazione
├── frontend/
│   ├── src/
│   │   ├── pages/         # Pagine React
│   │   ├── components/    # Componenti UI
│   │   ├── lib/           # API client
│   │   └── context/       # Auth context
│   ├── package.json       # Dipendenze Node
│   └── .env               # Configurazione
├── setup-scadenziario.bat
├── avvia-scadenziario.bat
├── chiudi-scadenziario.bat
└── README.md
```

---

## API Endpoints

| Metodo | Endpoint | Descrizione |
|--------|----------|-------------|
| POST | `/api/auth/register` | Registrazione |
| POST | `/api/auth/login` | Login |
| GET | `/api/customers` | Lista clienti |
| POST | `/api/customers` | Crea cliente |
| GET | `/api/catalog` | Lista servizi catalogo |
| POST | `/api/catalog` | Crea servizio catalogo |
| GET | `/api/services` | Lista servizi assegnati |
| POST | `/api/services` | Assegna servizio |
| GET | `/api/alerts` | Scadenze entro 15 giorni |
| GET | `/api/calendar/monthly` | Dati calendario mensile |
| POST | `/api/template/generate` | Genera template sollecito |

---

## Licenza

MIT License
