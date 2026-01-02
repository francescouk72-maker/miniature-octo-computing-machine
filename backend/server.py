from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'scadenziario-secret-key-2024')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Create the main app
app = FastAPI(title="Scadenziario API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# ==================== MODELS ====================

# User Models
class UserBase(BaseModel):
    email: EmailStr
    name: str

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(UserBase):
    model_config = ConfigDict(extra="ignore")
    id: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# Company Models (owner company)
class CompanyBase(BaseModel):
    name: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = None  # telefono fisso
    mobile: Optional[str] = None  # cellulare
    address: Optional[str] = None
    city: Optional[str] = None
    cap: Optional[str] = None
    piva: Optional[str] = None
    codice_fiscale: Optional[str] = None
    website: Optional[str] = None
    logo_url: Optional[str] = None
    notes: Optional[str] = None

class CompanyUpdate(CompanyBase):
    name: Optional[str] = None

class CompanyResponse(CompanyBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    created_at: str
    updated_at: str

# Customer Models
class CustomerBase(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    cap: Optional[str] = None
    piva: Optional[str] = None
    codice_fiscale: Optional[str] = None
    website: Optional[str] = None
    notes: Optional[str] = None

class CustomerCreate(CustomerBase):
    pass

class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    cap: Optional[str] = None
    piva: Optional[str] = None
    codice_fiscale: Optional[str] = None
    website: Optional[str] = None
    notes: Optional[str] = None

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    created_at: str
    updated_at: str

# Service Catalog Models (predefined services)
class ServiceCatalogBase(BaseModel):
    name: str
    description: Optional[str] = None
    default_price: Optional[float] = None

class ServiceCatalogCreate(ServiceCatalogBase):
    pass

class ServiceCatalogUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    default_price: Optional[float] = None

class ServiceCatalogResponse(ServiceCatalogBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    created_at: str

# Service Models (customer-specific services)
class ServiceBase(BaseModel):
    name: str
    description: Optional[str] = None
    amount: float
    due_date: str  # ISO date string
    recurring: bool = False
    recurring_months: Optional[int] = None  # e.g., 12 for yearly
    status: str = "pending"  # pending, paid, overdue
    catalog_id: Optional[str] = None  # link to catalog

class ServiceCreate(ServiceBase):
    customer_id: str

class ServiceUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    amount: Optional[float] = None
    due_date: Optional[str] = None
    recurring: Optional[bool] = None
    recurring_months: Optional[int] = None
    status: Optional[str] = None
    catalog_id: Optional[str] = None

class ServiceResponse(ServiceBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    customer_id: str
    user_id: str
    created_at: str
    updated_at: str

# Alert Model
class AlertResponse(BaseModel):
    service: ServiceResponse
    customer: CustomerResponse
    days_until_due: int

# Template Model
class TemplateRequest(BaseModel):
    customer_id: str

class TemplateResponse(BaseModel):
    customer_name: str
    customer_email: str
    services: List[dict]
    total_amount: float
    template_text: str
    template_html: str
    company: Optional[dict] = None

# ==================== AUTH HELPERS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="Utente non trovato")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token scaduto")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token non valido")

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email già registrata")
    
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "name": user_data.name,
        "password_hash": hash_password(user_data.password),
        "created_at": now,
        "updated_at": now
    }
    
    await db.users.insert_one(user_doc)
    
    token = create_token(user_id, user_data.email)
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(id=user_id, email=user_data.email, name=user_data.name)
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Credenziali non valide")
    
    token = create_token(user["id"], user["email"])
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(id=user["id"], email=user["email"], name=user["name"])
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        name=current_user["name"]
    )

# ==================== CUSTOMER ROUTES ====================

@api_router.post("/customers", response_model=CustomerResponse)
async def create_customer(customer: CustomerCreate, current_user: dict = Depends(get_current_user)):
    customer_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    customer_doc = {
        "id": customer_id,
        "user_id": current_user["id"],
        **customer.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    await db.customers.insert_one(customer_doc)
    
    return CustomerResponse(**{k: v for k, v in customer_doc.items() if k != "_id"})

@api_router.get("/customers", response_model=List[CustomerResponse])
async def get_customers(current_user: dict = Depends(get_current_user)):
    customers = await db.customers.find(
        {"user_id": current_user["id"]},
        {"_id": 0}
    ).sort("name", 1).to_list(1000)
    return [CustomerResponse(**c) for c in customers]

@api_router.get("/customers/{customer_id}", response_model=CustomerResponse)
async def get_customer(customer_id: str, current_user: dict = Depends(get_current_user)):
    customer = await db.customers.find_one(
        {"id": customer_id, "user_id": current_user["id"]},
        {"_id": 0}
    )
    if not customer:
        raise HTTPException(status_code=404, detail="Cliente non trovato")
    return CustomerResponse(**customer)

@api_router.put("/customers/{customer_id}", response_model=CustomerResponse)
async def update_customer(customer_id: str, update: CustomerUpdate, current_user: dict = Depends(get_current_user)):
    customer = await db.customers.find_one(
        {"id": customer_id, "user_id": current_user["id"]}
    )
    if not customer:
        raise HTTPException(status_code=404, detail="Cliente non trovato")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.customers.update_one(
        {"id": customer_id},
        {"$set": update_data}
    )
    
    updated = await db.customers.find_one({"id": customer_id}, {"_id": 0})
    return CustomerResponse(**updated)

@api_router.delete("/customers/{customer_id}")
async def delete_customer(customer_id: str, current_user: dict = Depends(get_current_user)):
    customer = await db.customers.find_one(
        {"id": customer_id, "user_id": current_user["id"]}
    )
    if not customer:
        raise HTTPException(status_code=404, detail="Cliente non trovato")
    
    # Delete associated services
    await db.services.delete_many({"customer_id": customer_id})
    await db.customers.delete_one({"id": customer_id})
    
    return {"message": "Cliente eliminato con successo"}

# ==================== COMPANY ROUTES ====================

@api_router.get("/company", response_model=Optional[CompanyResponse])
async def get_company(current_user: dict = Depends(get_current_user)):
    """Get user's company info"""
    company = await db.companies.find_one(
        {"user_id": current_user["id"]},
        {"_id": 0}
    )
    if not company:
        return None
    return CompanyResponse(**company)

@api_router.put("/company", response_model=CompanyResponse)
async def update_company(company_data: CompanyUpdate, current_user: dict = Depends(get_current_user)):
    """Create or update user's company info"""
    existing = await db.companies.find_one({"user_id": current_user["id"]})
    now = datetime.now(timezone.utc).isoformat()
    
    if existing:
        # Update existing
        update_data = {k: v for k, v in company_data.model_dump().items() if v is not None}
        update_data["updated_at"] = now
        
        await db.companies.update_one(
            {"user_id": current_user["id"]},
            {"$set": update_data}
        )
        
        updated = await db.companies.find_one({"user_id": current_user["id"]}, {"_id": 0})
        return CompanyResponse(**updated)
    else:
        # Create new
        company_id = str(uuid.uuid4())
        company_doc = {
            "id": company_id,
            "user_id": current_user["id"],
            **company_data.model_dump(),
            "created_at": now,
            "updated_at": now
        }
        
        await db.companies.insert_one(company_doc)
        return CompanyResponse(**{k: v for k, v in company_doc.items() if k != "_id"})

# ==================== SERVICE CATALOG ROUTES ====================

@api_router.post("/catalog", response_model=ServiceCatalogResponse)
async def create_catalog_service(service: ServiceCatalogCreate, current_user: dict = Depends(get_current_user)):
    service_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    service_doc = {
        "id": service_id,
        "user_id": current_user["id"],
        **service.model_dump(),
        "created_at": now
    }
    
    await db.service_catalog.insert_one(service_doc)
    return ServiceCatalogResponse(**{k: v for k, v in service_doc.items() if k != "_id"})

@api_router.get("/catalog", response_model=List[ServiceCatalogResponse])
async def get_catalog_services(current_user: dict = Depends(get_current_user)):
    services = await db.service_catalog.find(
        {"user_id": current_user["id"]},
        {"_id": 0}
    ).sort("name", 1).to_list(1000)
    return [ServiceCatalogResponse(**s) for s in services]

@api_router.get("/catalog/{service_id}", response_model=ServiceCatalogResponse)
async def get_catalog_service(service_id: str, current_user: dict = Depends(get_current_user)):
    service = await db.service_catalog.find_one(
        {"id": service_id, "user_id": current_user["id"]},
        {"_id": 0}
    )
    if not service:
        raise HTTPException(status_code=404, detail="Servizio non trovato")
    return ServiceCatalogResponse(**service)

@api_router.put("/catalog/{service_id}", response_model=ServiceCatalogResponse)
async def update_catalog_service(service_id: str, update: ServiceCatalogUpdate, current_user: dict = Depends(get_current_user)):
    service = await db.service_catalog.find_one(
        {"id": service_id, "user_id": current_user["id"]}
    )
    if not service:
        raise HTTPException(status_code=404, detail="Servizio non trovato")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    
    await db.service_catalog.update_one(
        {"id": service_id},
        {"$set": update_data}
    )
    
    updated = await db.service_catalog.find_one({"id": service_id}, {"_id": 0})
    return ServiceCatalogResponse(**updated)

@api_router.delete("/catalog/{service_id}")
async def delete_catalog_service(service_id: str, current_user: dict = Depends(get_current_user)):
    service = await db.service_catalog.find_one(
        {"id": service_id, "user_id": current_user["id"]}
    )
    if not service:
        raise HTTPException(status_code=404, detail="Servizio non trovato")
    
    await db.service_catalog.delete_one({"id": service_id})
    return {"message": "Servizio eliminato con successo"}

# ==================== SERVICE ROUTES ====================

@api_router.post("/services", response_model=ServiceResponse)
async def create_service(service: ServiceCreate, current_user: dict = Depends(get_current_user)):
    # Verify customer belongs to user
    customer = await db.customers.find_one(
        {"id": service.customer_id, "user_id": current_user["id"]}
    )
    if not customer:
        raise HTTPException(status_code=404, detail="Cliente non trovato")
    
    service_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    service_doc = {
        "id": service_id,
        "user_id": current_user["id"],
        **service.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    await db.services.insert_one(service_doc)
    
    return ServiceResponse(**{k: v for k, v in service_doc.items() if k != "_id"})

@api_router.get("/services", response_model=List[ServiceResponse])
async def get_services(customer_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {"user_id": current_user["id"]}
    if customer_id:
        query["customer_id"] = customer_id
    
    services = await db.services.find(query, {"_id": 0}).sort("due_date", 1).to_list(1000)
    return [ServiceResponse(**s) for s in services]

@api_router.get("/services/{service_id}", response_model=ServiceResponse)
async def get_service(service_id: str, current_user: dict = Depends(get_current_user)):
    service = await db.services.find_one(
        {"id": service_id, "user_id": current_user["id"]},
        {"_id": 0}
    )
    if not service:
        raise HTTPException(status_code=404, detail="Servizio non trovato")
    return ServiceResponse(**service)

@api_router.put("/services/{service_id}", response_model=ServiceResponse)
async def update_service(service_id: str, update: ServiceUpdate, current_user: dict = Depends(get_current_user)):
    service = await db.services.find_one(
        {"id": service_id, "user_id": current_user["id"]}
    )
    if not service:
        raise HTTPException(status_code=404, detail="Servizio non trovato")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.services.update_one(
        {"id": service_id},
        {"$set": update_data}
    )
    
    updated = await db.services.find_one({"id": service_id}, {"_id": 0})
    return ServiceResponse(**updated)

@api_router.delete("/services/{service_id}")
async def delete_service(service_id: str, current_user: dict = Depends(get_current_user)):
    service = await db.services.find_one(
        {"id": service_id, "user_id": current_user["id"]}
    )
    if not service:
        raise HTTPException(status_code=404, detail="Servizio non trovato")
    
    await db.services.delete_one({"id": service_id})
    return {"message": "Servizio eliminato con successo"}

# ==================== ALERTS & DASHBOARD ====================

@api_router.get("/alerts", response_model=List[AlertResponse])
async def get_alerts(current_user: dict = Depends(get_current_user)):
    """Get services expiring within 15 days"""
    today = datetime.now(timezone.utc).date()
    alert_date = today + timedelta(days=15)
    
    # Get all pending services
    services = await db.services.find(
        {"user_id": current_user["id"], "status": {"$in": ["pending", "overdue"]}},
        {"_id": 0}
    ).to_list(1000)
    
    alerts = []
    for service in services:
        try:
            due_date = datetime.fromisoformat(service["due_date"].replace("Z", "+00:00")).date()
            days_until = (due_date - today).days
            
            if days_until <= 15:
                customer = await db.customers.find_one(
                    {"id": service["customer_id"]},
                    {"_id": 0}
                )
                if customer:
                    alerts.append(AlertResponse(
                        service=ServiceResponse(**service),
                        customer=CustomerResponse(**customer),
                        days_until_due=days_until
                    ))
        except (ValueError, KeyError):
            continue
    
    # Sort by days until due (most urgent first)
    alerts.sort(key=lambda x: x.days_until_due)
    return alerts

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    """Get dashboard statistics"""
    today = datetime.now(timezone.utc).date()
    
    # Count customers
    total_customers = await db.customers.count_documents({"user_id": current_user["id"]})
    
    # Get all services
    services = await db.services.find(
        {"user_id": current_user["id"]},
        {"_id": 0}
    ).to_list(1000)
    
    total_services = len(services)
    pending_amount = 0
    overdue_count = 0
    expiring_soon = 0
    
    for service in services:
        if service["status"] == "pending":
            pending_amount += service["amount"]
            try:
                due_date = datetime.fromisoformat(service["due_date"].replace("Z", "+00:00")).date()
                days_until = (due_date - today).days
                if days_until < 0:
                    overdue_count += 1
                elif days_until <= 15:
                    expiring_soon += 1
            except (ValueError, KeyError):
                continue
    
    return {
        "total_customers": total_customers,
        "total_services": total_services,
        "pending_amount": pending_amount,
        "overdue_count": overdue_count,
        "expiring_soon": expiring_soon
    }

@api_router.get("/calendar/monthly")
async def get_monthly_calendar(year: int, month: int, current_user: dict = Depends(get_current_user)):
    """Get calendar data for monthly matrix view"""
    from calendar import monthrange
    
    # Get all customers
    customers = await db.customers.find(
        {"user_id": current_user["id"]},
        {"_id": 0}
    ).sort("name", 1).to_list(1000)
    
    # Get all services for this month
    first_day = f"{year}-{month:02d}-01"
    last_day_num = monthrange(year, month)[1]
    last_day = f"{year}-{month:02d}-{last_day_num:02d}"
    
    services = await db.services.find(
        {
            "user_id": current_user["id"],
            "due_date": {"$gte": first_day, "$lte": last_day}
        },
        {"_id": 0}
    ).to_list(1000)
    
    # Build matrix data: customer_id -> day -> services
    matrix = {}
    for customer in customers:
        matrix[customer["id"]] = {
            "customer": customer,
            "days": {}
        }
    
    for service in services:
        customer_id = service["customer_id"]
        if customer_id in matrix:
            day = int(service["due_date"][8:10])  # Extract day from YYYY-MM-DD
            if day not in matrix[customer_id]["days"]:
                matrix[customer_id]["days"][day] = []
            matrix[customer_id]["days"][day].append(service)
    
    return {
        "year": year,
        "month": month,
        "days_in_month": last_day_num,
        "customers": list(matrix.values())
    }

# ==================== TEMPLATE GENERATOR ====================

@api_router.post("/template/generate", response_model=TemplateResponse)
async def generate_template(request: TemplateRequest, current_user: dict = Depends(get_current_user)):
    """Generate payment reminder template for a customer"""
    customer = await db.customers.find_one(
        {"id": request.customer_id, "user_id": current_user["id"]},
        {"_id": 0}
    )
    if not customer:
        raise HTTPException(status_code=404, detail="Cliente non trovato")
    
    # Get company info
    company = await db.companies.find_one(
        {"user_id": current_user["id"]},
        {"_id": 0}
    )
    
    # Get pending services for this customer
    today = datetime.now(timezone.utc).date()
    alert_date = today + timedelta(days=15)
    
    services = await db.services.find(
        {
            "customer_id": request.customer_id,
            "user_id": current_user["id"],
            "status": {"$in": ["pending", "overdue"]}
        },
        {"_id": 0}
    ).to_list(1000)
    
    # Filter services expiring within 15 days
    expiring_services = []
    for service in services:
        try:
            due_date = datetime.fromisoformat(service["due_date"].replace("Z", "+00:00")).date()
            if due_date <= alert_date:
                expiring_services.append({
                    "name": service["name"],
                    "description": service.get("description", ""),
                    "amount": service["amount"],
                    "due_date": service["due_date"]
                })
        except (ValueError, KeyError):
            continue
    
    total_amount = sum(s["amount"] for s in expiring_services)
    
    # Generate template text
    services_list = "\n".join([
        f"  - {s['name']}: €{s['amount']:.2f} (scadenza: {s['due_date'][:10]})"
        for s in expiring_services
    ])
    
    # Company header for text
    company_header = ""
    if company:
        company_header = f"""{company.get('name', '')}
{company.get('address', '')} - {company.get('cap', '')} {company.get('city', '')}
"""
        if company.get('phone'):
            company_header += f"Tel: {company['phone']} "
        if company.get('mobile'):
            company_header += f"Cell: {company['mobile']}"
        company_header += "\n"
        if company.get('email'):
            company_header += f"Email: {company['email']}\n"
        if company.get('website'):
            company_header += f"Web: {company['website']}\n"
        if company.get('piva'):
            company_header += f"P.IVA: {company['piva']}\n"
        company_header += "\n" + "="*50 + "\n\n"
    
    template_text = f"""{company_header}Gentile {customer['name']},

Le ricordiamo che i seguenti servizi sono in scadenza:

{services_list}

TOTALE DOVUTO: €{total_amount:.2f}

La preghiamo di provvedere al pagamento entro la data di scadenza indicata.

Per qualsiasi informazione, non esiti a contattarci.

Cordiali saluti"""
    
    if company:
        template_text += f"\n{company.get('name', '')}"
    
    # Generate HTML template
    logo_html = ""
    if company and company.get('logo_url'):
        logo_html = f'<img src="{company["logo_url"]}" alt="Logo" style="max-height: 80px; max-width: 200px; margin-bottom: 10px;">'
    
    company_html = ""
    if company:
        company_html = f"""
        <div style="border-bottom: 2px solid #22c55e; padding-bottom: 20px; margin-bottom: 20px;">
            {logo_html}
            <h2 style="margin: 0; color: #1a1a1a;">{company.get('name', '')}</h2>
            <p style="margin: 5px 0; color: #666;">
                {company.get('address', '')} - {company.get('cap', '')} {company.get('city', '')}
            </p>
            <p style="margin: 5px 0; color: #666;">
                {f"Tel: {company['phone']}" if company.get('phone') else ''} 
                {f" | Cell: {company['mobile']}" if company.get('mobile') else ''}
            </p>
            <p style="margin: 5px 0; color: #666;">
                {f"Email: {company['email']}" if company.get('email') else ''} 
                {f" | Web: {company['website']}" if company.get('website') else ''}
            </p>
            {f"<p style='margin: 5px 0; color: #666;'>P.IVA: {company['piva']}</p>" if company.get('piva') else ''}
        </div>
        """
    
    services_html = "".join([
        f"""<tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee;">{s['name']}</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">{s['due_date'][:10]}</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right; font-weight: bold;">€{s['amount']:.2f}</td>
        </tr>"""
        for s in expiring_services
    ])
    
    template_html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <style>
            body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }}
            .header {{ background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px; }}
            .total {{ background: #22c55e; color: white; padding: 15px; border-radius: 8px; text-align: center; margin: 20px 0; }}
            table {{ width: 100%; border-collapse: collapse; }}
            th {{ background: #f1f5f9; padding: 10px; text-align: left; }}
        </style>
    </head>
    <body>
        <div class="header">
            {company_html}
        </div>
        
        <p>Gentile <strong>{customer['name']}</strong>,</p>
        
        <p>Le ricordiamo che i seguenti servizi sono in scadenza:</p>
        
        <table>
            <thead>
                <tr>
                    <th>Servizio</th>
                    <th style="text-align: right;">Scadenza</th>
                    <th style="text-align: right;">Importo</th>
                </tr>
            </thead>
            <tbody>
                {services_html}
            </tbody>
        </table>
        
        <div class="total">
            <strong>TOTALE DOVUTO: €{total_amount:.2f}</strong>
        </div>
        
        <p>La preghiamo di provvedere al pagamento entro la data di scadenza indicata.</p>
        
        <p>Per qualsiasi informazione, non esiti a contattarci.</p>
        
        <p>Cordiali saluti,<br>
        {f"<strong>{company['name']}</strong>" if company else ''}</p>
    </body>
    </html>
    """
    
    return TemplateResponse(
        customer_name=customer["name"],
        customer_email=customer["email"],
        services=expiring_services,
        total_amount=total_amount,
        template_text=template_text,
        template_html=template_html,
        company=company
    )

@api_router.get("/template/preview/{customer_id}", response_model=TemplateResponse)
async def preview_template(customer_id: str, current_user: dict = Depends(get_current_user)):
    """Preview template for a customer (GET version)"""
    return await generate_template(TemplateRequest(customer_id=customer_id), current_user)

# ==================== HEALTH CHECK ====================

@api_router.get("/")
async def root():
    return {"message": "Scadenziario API is running"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
