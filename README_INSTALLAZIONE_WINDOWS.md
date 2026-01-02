# Scadenziario - Guida Installazione Windows 11

## Requisiti di Sistema
- Windows 11 (64-bit)
- 4 GB RAM minimo
- 2 GB spazio disco libero
- Connessione internet (solo per l'installazione iniziale)

---

## PASSO 1: Installare Python 3.12

1. Vai su **https://www.python.org/downloads/**
2. Clicca su **"Download Python 3.12.x"**
3. Esegui il file scaricato
4. **IMPORTANTE**: Spunta ✅ **"Add Python to PATH"** nella prima schermata
5. Clicca **"Install Now"**
6. Attendi il completamento e clicca **"Close"**

### Verifica installazione:
Apri **Prompt dei comandi** (cerca "cmd" nel menu Start) e digita:
```
python --version
```
Dovrebbe mostrare: `Python 3.12.x`

---

## PASSO 2: Installare Node.js 20 LTS

1. Vai su **https://nodejs.org/**
2. Clicca su **"Download Node.js (LTS)"** - versione 20.x
3. Esegui il file `.msi` scaricato
4. Clicca **"Next"** su tutte le schermate (impostazioni predefinite)
5. Clicca **"Install"** e poi **"Finish"**

### Verifica installazione:
Nel Prompt dei comandi digita:
```
node --version
npm --version
```
Dovrebbe mostrare: `v20.x.x` e `10.x.x`

---

## PASSO 3: Installare MongoDB Community Edition

1. Vai su **https://www.mongodb.com/try/download/community**
2. Seleziona:
   - Version: **7.0.x (current)**
   - Platform: **Windows x64**
   - Package: **msi**
3. Clicca **"Download"**
4. Esegui il file `.msi` scaricato
5. Clicca **"Next"**
6. Accetta i termini e clicca **"Next"**
7. Seleziona **"Complete"** installation
8. **IMPORTANTE**: Lascia spuntato ✅ **"Install MongoDB as a Service"**
9. **IMPORTANTE**: Lascia spuntato ✅ **"Install MongoDB Compass"** (interfaccia grafica)
10. Clicca **"Install"** e attendi
11. Clicca **"Finish"**

### Verifica installazione:
MongoDB si avvia automaticamente come servizio Windows. Per verificare:
1. Premi `Win + R`
2. Digita `services.msc` e premi Invio
3. Cerca **"MongoDB Server"** - deve essere in stato **"In esecuzione"**

---

## PASSO 4: Scaricare il Progetto

### Opzione A - Da GitHub (se hai esportato):
1. Apri **Prompt dei comandi**
2. Naviga dove vuoi salvare il progetto:
   ```
   cd C:\Users\TuoNome\Documents
   ```
3. Clona il repository:
   ```
   git clone https://github.com/TuoUsername/scadenziario.git
   cd scadenziario
   ```

### Opzione B - Download ZIP:
1. Vai sul repository GitHub
2. Clicca **"Code"** → **"Download ZIP"**
3. Estrai lo ZIP in `C:\Users\TuoNome\Documents\scadenziario`

---

## PASSO 5: Configurare il Progetto

### 5.1 Configurare il Backend

1. Apri **Prompt dei comandi**
2. Naviga nella cartella backend:
   ```
   cd C:\Users\TuoNome\Documents\scadenziario\backend
   ```
3. Crea un ambiente virtuale Python:
   ```
   python -m venv venv
   ```
4. Attiva l'ambiente virtuale:
   ```
   venv\Scripts\activate
   ```
5. Installa le dipendenze:
   ```
   pip install -r requirements.txt
   ```
6. Crea il file `.env` (o modifica quello esistente):
   ```
   notepad .env
   ```
   Contenuto:
   ```
   MONGO_URL=mongodb://localhost:27017
   DB_NAME=scadenziario
   JWT_SECRET=una-chiave-segreta-molto-lunga-e-sicura-12345
   CORS_ORIGINS=http://localhost:3000
   ```
   Salva e chiudi.

### 5.2 Configurare il Frontend

1. Apri un **nuovo** Prompt dei comandi
2. Naviga nella cartella frontend:
   ```
   cd C:\Users\TuoNome\Documents\scadenziario\frontend
   ```
3. Installa le dipendenze:
   ```
   npm install
   ```
   (oppure `yarn install` se hai Yarn)
4. Crea/modifica il file `.env`:
   ```
   notepad .env
   ```
   Contenuto:
   ```
   REACT_APP_BACKEND_URL=http://localhost:8001
   ```
   Salva e chiudi.

---

## PASSO 6: Avviare l'Applicazione

### Metodo Facile - Usa lo script batch:
1. Vai nella cartella del progetto
2. Doppio click su **`avvia-scadenziario.bat`**
3. Si apriranno due finestre (backend e frontend)
4. Attendi che il frontend mostri "Compiled successfully"
5. Apri il browser su **http://localhost:3000**

### Metodo Manuale:

**Finestra 1 - Backend:**
```
cd C:\Users\TuoNome\Documents\scadenziario\backend
venv\Scripts\activate
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

**Finestra 2 - Frontend:**
```
cd C:\Users\TuoNome\Documents\scadenziario\frontend
npm start
```

---

## PASSO 7: Usare l'Applicazione

1. Apri il browser (Chrome, Edge, Firefox)
2. Vai su **http://localhost:3000**
3. Registra un nuovo account
4. Inizia a usare lo Scadenziario!

---

## Fermare l'Applicazione

- Chiudi le finestre del Prompt dei comandi
- Oppure premi `Ctrl + C` in ogni finestra

---

## Risoluzione Problemi

### "Python non riconosciuto"
→ Reinstalla Python e assicurati di spuntare "Add to PATH"

### "npm non riconosciuto"
→ Riavvia il computer dopo l'installazione di Node.js

### "MongoDB connection failed"
→ Verifica che il servizio MongoDB sia in esecuzione:
   - `Win + R` → `services.msc` → cerca "MongoDB Server"
   - Se fermo, click destro → "Avvia"

### "Port 8001 already in use"
→ Chiudi altre applicazioni o cambia porta nel file `.env`

### Errore CORS
→ Assicurati che `CORS_ORIGINS` nel backend `.env` contenga `http://localhost:3000`

---

## Backup dei Dati

I dati sono salvati in MongoDB. Per backup:
1. Apri **MongoDB Compass**
2. Connettiti a `localhost:27017`
3. Seleziona database `scadenziario`
4. Usa **"Export Collection"** per ogni collezione

---

## Supporto

Per problemi o domande, consulta la documentazione o apri un issue su GitHub.
