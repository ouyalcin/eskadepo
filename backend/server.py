from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Secret
JWT_SECRET = os.environ.get('JWT_SECRET', 'super-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# ==================== MODELS ====================

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    password_hash: str
    role: str = "user"  # user, admin, operator, manager
    contact: Optional[str] = None
    remaining_leave_days: int = 15
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    username: str
    password: str
    role: str = "user"
    contact: Optional[str] = None

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    id: str
    username: str
    role: str
    contact: Optional[str] = None
    remaining_leave_days: int

class ChangePassword(BaseModel):
    old_password: str
    new_password: str

class ProductionRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    request_number: str
    date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    requested_by: str
    product_name: str
    quantity: int
    material: Optional[str] = None
    deadline: str
    customer_name: str
    priority: str = "normal"  # normal, urgent, critical
    notes: Optional[str] = None
    status: str = "pending"  # pending, approved, rejected, in_progress, completed, on_hold
    approved_by: Optional[str] = None
    approval_date: Optional[datetime] = None
    machine: Optional[str] = None
    operator: Optional[str] = None
    start_date: Optional[datetime] = None
    completed_quantity: Optional[int] = None
    waste_quantity: Optional[int] = None
    completion_notes: Optional[str] = None

class ProductionRequestCreate(BaseModel):
    product_name: str
    quantity: int
    material: Optional[str] = None
    deadline: str
    customer_name: str
    priority: str = "normal"
    notes: Optional[str] = None

class ProductStock(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    product_code: str
    brand: str
    quantity: int
    color: Optional[str] = None
    unit_value: float
    total_value: float
    last_updated: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ProductStockCreate(BaseModel):
    product_code: str
    brand: str
    quantity: int
    color: Optional[str] = None
    unit_value: float

class MaterialStock(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    material_code: str
    brand: str
    quantity: int
    color: Optional[str] = None
    unit_value: float
    total_value: float
    minimum_stock: int = 100
    last_updated: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MaterialStockCreate(BaseModel):
    material_code: str
    brand: str
    quantity: int
    color: Optional[str] = None
    unit_value: float
    minimum_stock: int = 100

class StockMovement(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    stock_type: str  # product or material
    stock_id: str
    movement_type: str  # giris, cikis, numune-giris, numune-cikis, iade-giris, iade-cikis
    company: str
    quantity: int
    color: Optional[str] = None
    date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    user: str

class StockMovementCreate(BaseModel):
    stock_type: str
    stock_id: str
    movement_type: str
    company: str
    quantity: int
    color: Optional[str] = None

class VehicleMaintenance(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    vehicle_plate: str
    driver: str
    driver_contact: str
    kasko_renewal_date: str
    insurance_renewal_date: str
    inspection_renewal_date: str
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class VehicleMaintenanceCreate(BaseModel):
    vehicle_plate: str
    driver: str
    driver_contact: str
    kasko_renewal_date: str
    insurance_renewal_date: str
    inspection_renewal_date: str
    notes: Optional[str] = None

class LeaveRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user: str
    leave_type: str
    start_date: str
    end_date: str
    days_count: int
    notes: Optional[str] = None
    status: str = "pending"  # pending, approved, rejected
    request_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    approved_by: Optional[str] = None
    approval_date: Optional[datetime] = None

class LeaveRequestCreate(BaseModel):
    leave_type: str
    start_date: str
    end_date: str
    days_count: int
    notes: Optional[str] = None

class ShipmentVehicle(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    vehicle_plate: str
    driver: str
    driver_contact: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ShipmentVehicleCreate(BaseModel):
    vehicle_plate: str
    driver: str
    driver_contact: str

class Shipment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    shipment_number: str
    vehicle_id: str
    vehicle_plate: str
    products: List[dict]  # [{product_code, quantity, product_name}]
    delivery_company: str
    delivery_address: str
    order_owner: str
    contact: str
    loading_order: int  # Yükleme sırası
    status: str = "pending"  # pending, loading, loaded, delivered
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    created_by: str

class ShipmentCreate(BaseModel):
    vehicle_id: str
    products: List[dict]
    delivery_company: str
    delivery_address: str
    order_owner: str
    contact: str
    loading_order: int

class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user: str
    type: str  # warning, info, alert
    message: str
    read: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MachineRecord(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    machine_name: str
    record_type: str  # maintenance, breakdown, repair
    description: str
    downtime_hours: Optional[float] = None
    cost: Optional[float] = None
    date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    technician: Optional[str] = None

class MachineRecordCreate(BaseModel):
    machine_name: str
    record_type: str
    description: str
    downtime_hours: Optional[float] = None
    cost: Optional[float] = None
    technician: Optional[str] = None

class Shift(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    shift_name: str  # morning, afternoon, night
    date: str
    operator: str
    machine: str
    production_count: int
    waste_count: int
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ShiftCreate(BaseModel):
    shift_name: str
    date: str
    operator: str
    machine: str
    production_count: int
    waste_count: int
    notes: Optional[str] = None

# ==================== HELPER FUNCTIONS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_jwt_token(user_id: str, username: str) -> str:
    payload = {
        "user_id": user_id,
        "username": username,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except:
        raise HTTPException(status_code=401, detail="Invalid authentication token")

# ==================== ROUTES ====================

@api_router.get("/")
async def root():
    return {"message": "Endüstriyel Otomasyon API"}

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"username": credentials.username}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Kullanıcı adı veya şifre hatalı")
    
    if not verify_password(credentials.password, user['password_hash']):
        raise HTTPException(status_code=401, detail="Kullanıcı adı veya şifre hatalı")
    
    token = create_jwt_token(user['id'], user['username'])
    
    return {
        "token": token,
        "user": {
            "id": user['id'],
            "username": user['username'],
            "role": user['role'],
            "contact": user.get('contact'),
            "remaining_leave_days": user.get('remaining_leave_days', 15)
        }
    }

@api_router.post("/auth/change-password")
async def change_password(data: ChangePassword, current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0})
    
    if not verify_password(data.old_password, user['password_hash']):
        raise HTTPException(status_code=400, detail="Eski şifre hatalı")
    
    new_hash = hash_password(data.new_password)
    await db.users.update_one(
        {"id": current_user['user_id']},
        {"$set": {"password_hash": new_hash}}
    )
    
    return {"message": "Şifre başarıyla değiştirildi"}

# ==================== USER ROUTES ====================

@api_router.get("/users", response_model=List[UserResponse])
async def get_users(current_user: dict = Depends(get_current_user)):
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return users

@api_router.post("/users", response_model=UserResponse)
async def create_user(user_data: UserCreate, current_user: dict = Depends(get_current_user)):
    # Check if username exists
    existing = await db.users.find_one({"username": user_data.username})
    if existing:
        raise HTTPException(status_code=400, detail="Bu kullanıcı adı zaten mevcut")
    
    user = User(
        username=user_data.username,
        password_hash=hash_password(user_data.password),
        role=user_data.role,
        contact=user_data.contact
    )
    
    doc = user.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.users.insert_one(doc)
    
    return UserResponse(
        id=user.id,
        username=user.username,
        role=user.role,
        contact=user.contact,
        remaining_leave_days=user.remaining_leave_days
    )

# ==================== PRODUCTION REQUEST ROUTES ====================

@api_router.get("/production-requests", response_model=List[ProductionRequest])
async def get_production_requests(current_user: dict = Depends(get_current_user)):
    requests = await db.production_requests.find({}, {"_id": 0}).to_list(1000)
    for req in requests:
        if isinstance(req.get('date'), str):
            req['date'] = datetime.fromisoformat(req['date'])
        if req.get('approval_date') and isinstance(req['approval_date'], str):
            req['approval_date'] = datetime.fromisoformat(req['approval_date'])
        if req.get('start_date') and isinstance(req['start_date'], str):
            req['start_date'] = datetime.fromisoformat(req['start_date'])
    return requests

@api_router.post("/production-requests", response_model=ProductionRequest)
async def create_production_request(data: ProductionRequestCreate, current_user: dict = Depends(get_current_user)):
    # Generate request number
    count = await db.production_requests.count_documents({})
    request_number = f"ÜT-{count + 1:05d}"
    
    request = ProductionRequest(
        request_number=request_number,
        requested_by=current_user['username'],
        **data.model_dump()
    )
    
    doc = request.model_dump()
    doc['date'] = doc['date'].isoformat()
    
    await db.production_requests.insert_one(doc)
    return request

@api_router.put("/production-requests/{request_id}")
async def update_production_request(request_id: str, updates: dict, current_user: dict = Depends(get_current_user)):
    await db.production_requests.update_one(
        {"id": request_id},
        {"$set": updates}
    )
    return {"message": "Talep güncellendi"}

@api_router.delete("/production-requests/{request_id}")
async def delete_production_request(request_id: str, current_user: dict = Depends(get_current_user)):
    await db.production_requests.delete_one({"id": request_id})
    return {"message": "Talep silindi"}

# ==================== PRODUCT STOCK ROUTES ====================

@api_router.get("/product-stock", response_model=List[ProductStock])
async def get_product_stock(current_user: dict = Depends(get_current_user)):
    products = await db.product_stock.find({}, {"_id": 0}).to_list(1000)
    for product in products:
        if isinstance(product.get('last_updated'), str):
            product['last_updated'] = datetime.fromisoformat(product['last_updated'])
    return products

@api_router.post("/product-stock", response_model=ProductStock)
async def create_product_stock(data: ProductStockCreate, current_user: dict = Depends(get_current_user)):
    product = ProductStock(
        **data.model_dump(),
        total_value=data.quantity * data.unit_value
    )
    
    doc = product.model_dump()
    doc['last_updated'] = doc['last_updated'].isoformat()
    
    await db.product_stock.insert_one(doc)
    return product

@api_router.put("/product-stock/{product_id}")
async def update_product_stock(product_id: str, updates: dict, current_user: dict = Depends(get_current_user)):
    if 'quantity' in updates or 'unit_value' in updates:
        product = await db.product_stock.find_one({"id": product_id}, {"_id": 0})
        quantity = updates.get('quantity', product['quantity'])
        unit_value = updates.get('unit_value', product['unit_value'])
        updates['total_value'] = quantity * unit_value
        updates['last_updated'] = datetime.now(timezone.utc).isoformat()
    
    await db.product_stock.update_one(
        {"id": product_id},
        {"$set": updates}
    )
    return {"message": "Ürün stok güncellendi"}

@api_router.delete("/product-stock/{product_id}")
async def delete_product_stock(product_id: str, current_user: dict = Depends(get_current_user)):
    await db.product_stock.delete_one({"id": product_id})
    return {"message": "Ürün silindi"}

# ==================== MATERIAL STOCK ROUTES ====================

@api_router.get("/material-stock", response_model=List[MaterialStock])
async def get_material_stock(current_user: dict = Depends(get_current_user)):
    materials = await db.material_stock.find({}, {"_id": 0}).to_list(1000)
    for material in materials:
        if isinstance(material.get('last_updated'), str):
            material['last_updated'] = datetime.fromisoformat(material['last_updated'])
    return materials

@api_router.post("/material-stock", response_model=MaterialStock)
async def create_material_stock(data: MaterialStockCreate, current_user: dict = Depends(get_current_user)):
    material = MaterialStock(
        **data.model_dump(),
        total_value=data.quantity * data.unit_value
    )
    
    doc = material.model_dump()
    doc['last_updated'] = doc['last_updated'].isoformat()
    
    await db.material_stock.insert_one(doc)
    
    # Check minimum stock and create notification
    if material.quantity < material.minimum_stock:
        notification = Notification(
            user="admin",
            type="warning",
            message=f"⚠️ Hammadde stok uyarısı: {material.material_code} - {material.brand} minimum seviyenin altında!"
        )
        notif_doc = notification.model_dump()
        notif_doc['created_at'] = notif_doc['created_at'].isoformat()
        await db.notifications.insert_one(notif_doc)
    
    return material

@api_router.put("/material-stock/{material_id}")
async def update_material_stock(material_id: str, updates: dict, current_user: dict = Depends(get_current_user)):
    if 'quantity' in updates or 'unit_value' in updates:
        material = await db.material_stock.find_one({"id": material_id}, {"_id": 0})
        quantity = updates.get('quantity', material['quantity'])
        unit_value = updates.get('unit_value', material['unit_value'])
        updates['total_value'] = quantity * unit_value
        updates['last_updated'] = datetime.now(timezone.utc).isoformat()
        
        # Check minimum stock
        if quantity < material.get('minimum_stock', 100):
            notification = Notification(
                user="admin",
                type="warning",
                message=f"⚠️ Hammadde stok uyarısı: {material['material_code']} - {material['brand']} minimum seviyenin altında!"
            )
            notif_doc = notification.model_dump()
            notif_doc['created_at'] = notif_doc['created_at'].isoformat()
            await db.notifications.insert_one(notif_doc)
    
    await db.material_stock.update_one(
        {"id": material_id},
        {"$set": updates}
    )
    return {"message": "Hammadde stok güncellendi"}

@api_router.delete("/material-stock/{material_id}")
async def delete_material_stock(material_id: str, current_user: dict = Depends(get_current_user)):
    await db.material_stock.delete_one({"id": material_id})
    return {"message": "Hammadde silindi"}

# ==================== STOCK MOVEMENT ROUTES ====================

@api_router.get("/stock-movements")
async def get_stock_movements(stock_id: str = None, current_user: dict = Depends(get_current_user)):
    query = {"stock_id": stock_id} if stock_id else {}
    movements = await db.stock_movements.find(query, {"_id": 0}).to_list(1000)
    for movement in movements:
        if isinstance(movement.get('date'), str):
            movement['date'] = datetime.fromisoformat(movement['date'])
    return movements

@api_router.post("/stock-movements", response_model=StockMovement)
async def create_stock_movement(data: StockMovementCreate, current_user: dict = Depends(get_current_user)):
    movement = StockMovement(
        **data.model_dump(),
        user=current_user['username']
    )
    
    doc = movement.model_dump()
    doc['date'] = doc['date'].isoformat()
    
    await db.stock_movements.insert_one(doc)
    
    # Update stock quantity
    collection = db.product_stock if data.stock_type == "product" else db.material_stock
    stock = await collection.find_one({"id": data.stock_id}, {"_id": 0})
    
    if stock:
        new_quantity = stock['quantity']
        if 'giris' in data.movement_type:
            new_quantity += data.quantity
        else:
            new_quantity -= data.quantity
        
        await collection.update_one(
            {"id": data.stock_id},
            {"$set": {
                "quantity": new_quantity,
                "total_value": new_quantity * stock['unit_value'],
                "last_updated": datetime.now(timezone.utc).isoformat()
            }}
        )
    
    return movement

# ==================== VEHICLE MAINTENANCE ROUTES ====================

@api_router.get("/vehicle-maintenance", response_model=List[VehicleMaintenance])
async def get_vehicle_maintenance(current_user: dict = Depends(get_current_user)):
    records = await db.vehicle_maintenance.find({}, {"_id": 0}).to_list(1000)
    for record in records:
        if isinstance(record.get('created_at'), str):
            record['created_at'] = datetime.fromisoformat(record['created_at'])
    return records

@api_router.post("/vehicle-maintenance", response_model=VehicleMaintenance)
async def create_vehicle_maintenance(data: VehicleMaintenanceCreate, current_user: dict = Depends(get_current_user)):
    vehicle = VehicleMaintenance(**data.model_dump())
    
    doc = vehicle.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.vehicle_maintenance.insert_one(doc)
    
    # Check for upcoming renewals and create notifications
    today = datetime.now()
    for field, label in [
        ('kasko_renewal_date', 'Kasko'),
        ('insurance_renewal_date', 'Sigorta'),
        ('inspection_renewal_date', 'Muayene')
    ]:
        renewal_date = datetime.strptime(data.model_dump()[field], '%Y-%m-%d')
        days_until = (renewal_date - today).days
        
        if days_until <= 30:
            notification = Notification(
                user="admin",
                type="alert",
                message=f"🚗 {label} yenileme uyarısı: {data.vehicle_plate} - {days_until} gün kaldı!"
            )
            notif_doc = notification.model_dump()
            notif_doc['created_at'] = notif_doc['created_at'].isoformat()
            await db.notifications.insert_one(notif_doc)
    
    return vehicle

@api_router.put("/vehicle-maintenance/{vehicle_id}")
async def update_vehicle_maintenance(vehicle_id: str, updates: dict, current_user: dict = Depends(get_current_user)):
    await db.vehicle_maintenance.update_one(
        {"id": vehicle_id},
        {"$set": updates}
    )
    return {"message": "Araç kaydı güncellendi"}

@api_router.delete("/vehicle-maintenance/{vehicle_id}")
async def delete_vehicle_maintenance(vehicle_id: str, current_user: dict = Depends(get_current_user)):
    await db.vehicle_maintenance.delete_one({"id": vehicle_id})
    return {"message": "Araç kaydı silindi"}

# ==================== LEAVE REQUEST ROUTES ====================

@api_router.get("/leave-requests", response_model=List[LeaveRequest])
async def get_leave_requests(current_user: dict = Depends(get_current_user)):
    requests = await db.leave_requests.find({}, {"_id": 0}).to_list(1000)
    for req in requests:
        if isinstance(req.get('request_date'), str):
            req['request_date'] = datetime.fromisoformat(req['request_date'])
        if req.get('approval_date') and isinstance(req['approval_date'], str):
            req['approval_date'] = datetime.fromisoformat(req['approval_date'])
    return requests

@api_router.post("/leave-requests", response_model=LeaveRequest)
async def create_leave_request(data: LeaveRequestCreate, current_user: dict = Depends(get_current_user)):
    leave = LeaveRequest(
        user=current_user['username'],
        **data.model_dump()
    )
    
    doc = leave.model_dump()
    doc['request_date'] = doc['request_date'].isoformat()
    
    await db.leave_requests.insert_one(doc)
    return leave

@api_router.put("/leave-requests/{request_id}")
async def update_leave_request(request_id: str, updates: dict, current_user: dict = Depends(get_current_user)):
    if 'status' in updates and updates['status'] == 'approved':
        updates['approved_by'] = current_user['username']
        updates['approval_date'] = datetime.now(timezone.utc).isoformat()
        
        # Update user's remaining leave days
        leave = await db.leave_requests.find_one({"id": request_id}, {"_id": 0})
        user = await db.users.find_one({"username": leave['user']}, {"_id": 0})
        new_days = user.get('remaining_leave_days', 15) - leave['days_count']
        await db.users.update_one(
            {"username": leave['user']},
            {"$set": {"remaining_leave_days": max(0, new_days)}}
        )
    
    await db.leave_requests.update_one(
        {"id": request_id},
        {"$set": updates}
    )
    return {"message": "İzin talebi güncellendi"}

@api_router.delete("/leave-requests/{request_id}")
async def delete_leave_request(request_id: str, current_user: dict = Depends(get_current_user)):
    await db.leave_requests.delete_one({"id": request_id})
    return {"message": "İzin talebi silindi"}

# ==================== SHIPMENT VEHICLE ROUTES ====================

@api_router.get("/shipment-vehicles", response_model=List[ShipmentVehicle])
async def get_shipment_vehicles(current_user: dict = Depends(get_current_user)):
    vehicles = await db.shipment_vehicles.find({}, {"_id": 0}).to_list(1000)
    for vehicle in vehicles:
        if isinstance(vehicle.get('created_at'), str):
            vehicle['created_at'] = datetime.fromisoformat(vehicle['created_at'])
    return vehicles

@api_router.post("/shipment-vehicles", response_model=ShipmentVehicle)
async def create_shipment_vehicle(data: ShipmentVehicleCreate, current_user: dict = Depends(get_current_user)):
    vehicle = ShipmentVehicle(**data.model_dump())
    
    doc = vehicle.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.shipment_vehicles.insert_one(doc)
    return vehicle

@api_router.delete("/shipment-vehicles/{vehicle_id}")
async def delete_shipment_vehicle(vehicle_id: str, current_user: dict = Depends(get_current_user)):
    await db.shipment_vehicles.delete_one({"id": vehicle_id})
    return {"message": "Sevkiyat aracı silindi"}

# ==================== SHIPMENT ROUTES ====================

@api_router.get("/shipments", response_model=List[Shipment])
async def get_shipments(current_user: dict = Depends(get_current_user)):
    shipments = await db.shipments.find({}, {"_id": 0}).to_list(1000)
    for shipment in shipments:
        if isinstance(shipment.get('created_at'), str):
            shipment['created_at'] = datetime.fromisoformat(shipment['created_at'])
    return shipments

@api_router.post("/shipments", response_model=Shipment)
async def create_shipment(data: ShipmentCreate, current_user: dict = Depends(get_current_user)):
    # Get vehicle info
    vehicle = await db.shipment_vehicles.find_one({"id": data.vehicle_id}, {"_id": 0})
    
    # Generate shipment number
    count = await db.shipments.count_documents({})
    shipment_number = f"SEV-{count + 1:05d}"
    
    shipment = Shipment(
        shipment_number=shipment_number,
        vehicle_plate=vehicle['vehicle_plate'],
        created_by=current_user['username'],
        **data.model_dump()
    )
    
    doc = shipment.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.shipments.insert_one(doc)
    return shipment

@api_router.put("/shipments/{shipment_id}")
async def update_shipment(shipment_id: str, updates: dict, current_user: dict = Depends(get_current_user)):
    await db.shipments.update_one(
        {"id": shipment_id},
        {"$set": updates}
    )
    return {"message": "Sevkiyat güncellendi"}

@api_router.delete("/shipments/{shipment_id}")
async def delete_shipment(shipment_id: str, current_user: dict = Depends(get_current_user)):
    await db.shipments.delete_one({"id": shipment_id})
    return {"message": "Sevkiyat silindi"}

# ==================== NOTIFICATION ROUTES ====================

@api_router.get("/notifications", response_model=List[Notification])
async def get_notifications(current_user: dict = Depends(get_current_user)):
    notifications = await db.notifications.find(
        {"user": {"$in": [current_user['username'], "admin"]}},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    for notif in notifications:
        if isinstance(notif.get('created_at'), str):
            notif['created_at'] = datetime.fromisoformat(notif['created_at'])
    
    return notifications

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    await db.notifications.update_one(
        {"id": notification_id},
        {"$set": {"read": True}}
    )
    return {"message": "Bildirim okundu olarak işaretlendi"}

@api_router.delete("/notifications/clear")
async def clear_notifications(current_user: dict = Depends(get_current_user)):
    await db.notifications.delete_many({"user": current_user['username']})
    return {"message": "Tüm bildirimler temizlendi"}

# ==================== MACHINE RECORD ROUTES ====================

@api_router.get("/machine-records", response_model=List[MachineRecord])
async def get_machine_records(current_user: dict = Depends(get_current_user)):
    records = await db.machine_records.find({}, {"_id": 0}).to_list(1000)
    for record in records:
        if isinstance(record.get('date'), str):
            record['date'] = datetime.fromisoformat(record['date'])
    return records

@api_router.post("/machine-records", response_model=MachineRecord)
async def create_machine_record(data: MachineRecordCreate, current_user: dict = Depends(get_current_user)):
    record = MachineRecord(**data.model_dump())
    
    doc = record.model_dump()
    doc['date'] = doc['date'].isoformat()
    
    await db.machine_records.insert_one(doc)
    return record

# ==================== SHIFT ROUTES ====================

@api_router.get("/shifts", response_model=List[Shift])
async def get_shifts(current_user: dict = Depends(get_current_user)):
    shifts = await db.shifts.find({}, {"_id": 0}).to_list(1000)
    for shift in shifts:
        if isinstance(shift.get('created_at'), str):
            shift['created_at'] = datetime.fromisoformat(shift['created_at'])
    return shifts

@api_router.post("/shifts", response_model=Shift)
async def create_shift(data: ShiftCreate, current_user: dict = Depends(get_current_user)):
    shift = Shift(**data.model_dump())
    
    doc = shift.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.shifts.insert_one(doc)
    return shift

# ==================== REPORTS ROUTES ====================

@api_router.get("/reports/production")
async def get_production_report(
    start_date: str = None,
    end_date: str = None,
    status: str = None,
    priority: str = None,
    machine: str = None,
    operator: str = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    
    if status:
        query['status'] = status
    if priority:
        query['priority'] = priority
    if machine:
        query['machine'] = machine
    if operator:
        query['operator'] = operator
    
    requests = await db.production_requests.find(query, {"_id": 0}).to_list(1000)
    
    # Filter by date if provided
    if start_date or end_date:
        filtered = []
        for req in requests:
            req_date = datetime.fromisoformat(req['date']) if isinstance(req['date'], str) else req['date']
            if start_date and req_date < datetime.fromisoformat(start_date):
                continue
            if end_date and req_date > datetime.fromisoformat(end_date):
                continue
            filtered.append(req)
        requests = filtered
    
    return requests

@api_router.get("/reports/product-details/{product_code}")
async def get_product_details_report(product_code: str, current_user: dict = Depends(get_current_user)):
    # Get product stock info
    product = await db.product_stock.find_one({"product_code": product_code}, {"_id": 0})
    
    # Get stock movements
    movements = await db.stock_movements.find(
        {"stock_id": product['id'] if product else "", "stock_type": "product"},
        {"_id": 0}
    ).to_list(1000)
    
    # Get production requests for this product
    production = await db.production_requests.find(
        {"product_name": product_code},
        {"_id": 0}
    ).to_list(1000)
    
    # Get shipments
    shipments = await db.shipments.find({}, {"_id": 0}).to_list(1000)
    product_shipments = [s for s in shipments if any(p['product_code'] == product_code for p in s['products'])]
    
    return {
        "product": product,
        "movements": movements,
        "production": production,
        "shipments": product_shipments,
        "total_produced": sum(p.get('completed_quantity', 0) for p in production if p.get('status') == 'completed'),
        "total_shipped": sum(sum(p['quantity'] for p in s['products'] if p['product_code'] == product_code) for s in product_shipments)
    }

# ==================== INITIAL DATA SETUP ====================

@api_router.post("/init-data")
async def initialize_data():
    """Initialize system with default users"""
    # Check if users already exist
    count = await db.users.count_documents({})
    if count > 0:
        return {"message": "Data already initialized"}
    
    # Default users from the HTML file
    default_users = [
        {"username": "Ayşe Deniz", "password": "1234", "role": "user"},
        {"username": "Kadir Yalçın", "password": "1234", "role": "user"},
        {"username": "Elanur Yalçın", "password": "1234", "role": "user"},
        {"username": "Oğuzhan Yalçın", "password": "1234", "role": "admin"},
        {"username": "Dinçer Yalçın", "password": "1234", "role": "user"},
        {"username": "Mesut Yalçın", "password": "1234", "role": "user"},
        {"username": "Usta", "password": "1234", "role": "operator"},
        {"username": "Operatör 1", "password": "1234", "role": "operator"},
        {"username": "Operatör 2", "password": "1234", "role": "operator"},
        {"username": "İbrahim Civelek", "password": "1234", "role": "driver"},
        {"username": "Hamza Sanameli", "password": "1234", "role": "driver"},
    ]
    
    for user_data in default_users:
        user = User(
            username=user_data['username'],
            password_hash=hash_password(user_data['password']),
            role=user_data['role']
        )
        doc = user.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        await db.users.insert_one(doc)
    
    return {"message": "Default users created successfully"}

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
