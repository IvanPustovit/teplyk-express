import { 
  type User, type InsertUser, 
  type Category, type InsertCategory,
  type Partner, type InsertPartner,
  type Product, type InsertProduct,
  type Order, type InsertOrder,
  type OrderItem, type InsertOrderItem,
  type OrderStatusHistory, type InsertOrderStatusHistory
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Categories
  getCategories(): Promise<Category[]>;
  createCategory(category: InsertCategory): Promise<Category>;

  // Partners
  getPartners(): Promise<Partner[]>;
  getPartnersByCategory(categoryId: string): Promise<Partner[]>;
  getPartner(id: string): Promise<Partner | undefined>;
  createPartner(partner: InsertPartner): Promise<Partner>;

  // Products
  getProducts(filters?: { categoryId?: string; partnerId?: string; search?: string; minPrice?: number; maxPrice?: number }): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;

  // Orders
  getOrder(id: string): Promise<Order | undefined>;
  getOrderByNumber(orderNumber: string): Promise<Order | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrderStatus(id: string, status: string): Promise<Order | undefined>;
  
  // Order Items
  getOrderItems(orderId: string): Promise<OrderItem[]>;
  createOrderItem(item: InsertOrderItem): Promise<OrderItem>;

  // Order Status History
  getOrderStatusHistory(orderId: string): Promise<OrderStatusHistory[]>;
  createOrderStatusHistory(history: InsertOrderStatusHistory): Promise<OrderStatusHistory>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private categories: Map<string, Category> = new Map();
  private partners: Map<string, Partner> = new Map();
  private products: Map<string, Product> = new Map();
  private orders: Map<string, Order> = new Map();
  private orderItems: Map<string, OrderItem> = new Map();
  private orderStatusHistory: Map<string, OrderStatusHistory> = new Map();

  constructor() {
    this.seedData();
  }

  private seedData() {
    // Seed categories
    const categories = [
      { id: randomUUID(), name: "Food & Drinks", nameUk: "Їжа та напої", description: "Restaurants and cafes", icon: "fas fa-utensils", color: "orange" },
      { id: randomUUID(), name: "Grocery", nameUk: "Продукти", description: "Fresh products and essentials", icon: "fas fa-shopping-basket", color: "green" },
      { id: randomUUID(), name: "Pharmacy", nameUk: "Аптеки", description: "Medicine and health products", icon: "fas fa-pills", color: "red" },
      { id: randomUUID(), name: "Services", nameUk: "Послуги", description: "Various services", icon: "fas fa-tools", color: "blue" },
    ];
    categories.forEach(cat => this.categories.set(cat.id, cat));

    // Seed partners
    const partners = [
      {
        id: randomUUID(),
        name: "Ukrainian Dishes Restaurant",
        nameUk: "Ресторан \"Українські страви\"",
        categoryId: categories[0].id,
        description: "Traditional Ukrainian cuisine with homemade dishes",
        address: "вул. Центральна, 10, смт Теплиця",
        phone: "+380 XX XXX XX XX",
        email: "info@ukrainian-dishes.com",
        rating: "4.8",
        isActive: true,
        deliveryTime: 35,
        imageUrl: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200",
        workingHours: "8:00 - 22:00",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        name: "Dobrobut Supermarket",
        nameUk: "Супермаркет \"Добробут\"",
        categoryId: categories[1].id,
        description: "Wide range of products and essentials",
        address: "вул. Шкільна, 5, смт Теплиця",
        phone: "+380 XX XXX XX XX",
        email: "info@dobrobut.com",
        rating: "4.6",
        isActive: true,
        deliveryTime: 50,
        imageUrl: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200",
        workingHours: "7:00 - 23:00",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        name: "Health+ Pharmacy",
        nameUk: "Аптека \"Здоров'я+\"",
        categoryId: categories[2].id,
        description: "Medicine, vitamins and health products",
        address: "вул. Миру, 12, смт Теплиця",
        phone: "+380 XX XXX XX XX",
        email: "info@health-plus.com",
        rating: "4.9",
        isActive: true,
        deliveryTime: 25,
        imageUrl: "https://images.unsplash.com/photo-1576602976047-174e57a47881?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=200",
        workingHours: "24/7",
        createdAt: new Date(),
      },
    ];
    partners.forEach(partner => this.partners.set(partner.id, partner));

    // Seed products
    const products = [
      {
        id: randomUUID(),
        name: "Traditional Borscht",
        nameUk: "Борщ традиційний",
        description: "Homemade borscht with fresh vegetables and meat",
        price: "120.00",
        categoryId: categories[0].id,
        partnerId: partners[0].id,
        imageUrl: "https://images.unsplash.com/photo-1547592166-23ac45744acd?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=250",
        isAvailable: true,
        rating: "4.8",
        deliveryTime: 30,
        unit: "порція",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        name: "Rye Bread",
        nameUk: "Хліб житній",
        description: "Fresh rye bread from local bakery",
        price: "25.00",
        categoryId: categories[1].id,
        partnerId: partners[1].id,
        imageUrl: "https://images.unsplash.com/photo-1509440159596-0249088772ff?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=250",
        isAvailable: true,
        rating: "4.9",
        deliveryTime: 45,
        unit: "шт",
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        name: "B-Complex Vitamins",
        nameUk: "Вітаміни групи B",
        description: "Vitamin complex to support immunity",
        price: "180.00",
        categoryId: categories[2].id,
        partnerId: partners[2].id,
        imageUrl: "https://images.unsplash.com/photo-1631549916768-4119b2e5f926?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=250",
        isAvailable: true,
        rating: "4.7",
        deliveryTime: 20,
        unit: "упак",
        createdAt: new Date(),
      },
    ];
    products.forEach(product => this.products.set(product.id, product));
  }

  // Users
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id, 
      createdAt: new Date() 
    };
    this.users.set(id, user);
    return user;
  }

  // Categories
  async getCategories(): Promise<Category[]> {
    return Array.from(this.categories.values());
  }

  async createCategory(insertCategory: InsertCategory): Promise<Category> {
    const id = randomUUID();
    const category: Category = { ...insertCategory, id };
    this.categories.set(id, category);
    return category;
  }

  // Partners
  async getPartners(): Promise<Partner[]> {
    return Array.from(this.partners.values()).filter(p => p.isActive);
  }

  async getPartnersByCategory(categoryId: string): Promise<Partner[]> {
    return Array.from(this.partners.values()).filter(p => p.categoryId === categoryId && p.isActive);
  }

  async getPartner(id: string): Promise<Partner | undefined> {
    return this.partners.get(id);
  }

  async createPartner(insertPartner: InsertPartner): Promise<Partner> {
    const id = randomUUID();
    const partner: Partner = { 
      ...insertPartner, 
      id, 
      createdAt: new Date() 
    };
    this.partners.set(id, partner);
    return partner;
  }

  // Products
  async getProducts(filters?: { categoryId?: string; partnerId?: string; search?: string; minPrice?: number; maxPrice?: number }): Promise<Product[]> {
    let products = Array.from(this.products.values()).filter(p => p.isAvailable);
    
    if (filters?.categoryId) {
      products = products.filter(p => p.categoryId === filters.categoryId);
    }
    
    if (filters?.partnerId) {
      products = products.filter(p => p.partnerId === filters.partnerId);
    }
    
    if (filters?.search) {
      const search = filters.search.toLowerCase();
      products = products.filter(p => 
        p.nameUk.toLowerCase().includes(search) || 
        p.name.toLowerCase().includes(search) ||
        (p.description && p.description.toLowerCase().includes(search))
      );
    }
    
    if (filters?.minPrice !== undefined) {
      products = products.filter(p => parseFloat(p.price) >= filters.minPrice!);
    }
    
    if (filters?.maxPrice !== undefined) {
      products = products.filter(p => parseFloat(p.price) <= filters.maxPrice!);
    }
    
    return products;
  }

  async getProduct(id: string): Promise<Product | undefined> {
    return this.products.get(id);
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    const id = randomUUID();
    const product: Product = { 
      ...insertProduct, 
      id, 
      createdAt: new Date() 
    };
    this.products.set(id, product);
    return product;
  }

  // Orders
  async getOrder(id: string): Promise<Order | undefined> {
    return this.orders.get(id);
  }

  async getOrderByNumber(orderNumber: string): Promise<Order | undefined> {
    return Array.from(this.orders.values()).find(order => order.orderNumber === orderNumber);
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const id = randomUUID();
    const orderNumber = `ТД-${String(Date.now()).slice(-6)}`;
    const order: Order = { 
      ...insertOrder, 
      id, 
      orderNumber,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.orders.set(id, order);
    
    // Create initial status history
    await this.createOrderStatusHistory({
      orderId: id,
      status: order.status,
      note: "Замовлення створено"
    });
    
    return order;
  }

  async updateOrderStatus(id: string, status: string): Promise<Order | undefined> {
    const order = this.orders.get(id);
    if (!order) return undefined;
    
    const updatedOrder = { ...order, status, updatedAt: new Date() };
    this.orders.set(id, updatedOrder);
    
    // Add to status history
    await this.createOrderStatusHistory({
      orderId: id,
      status,
      note: `Статус змінено на: ${status}`
    });
    
    return updatedOrder;
  }

  // Order Items
  async getOrderItems(orderId: string): Promise<OrderItem[]> {
    return Array.from(this.orderItems.values()).filter(item => item.orderId === orderId);
  }

  async createOrderItem(insertItem: InsertOrderItem): Promise<OrderItem> {
    const id = randomUUID();
    const item: OrderItem = { ...insertItem, id };
    this.orderItems.set(id, item);
    return item;
  }

  // Order Status History
  async getOrderStatusHistory(orderId: string): Promise<OrderStatusHistory[]> {
    return Array.from(this.orderStatusHistory.values())
      .filter(h => h.orderId === orderId)
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }

  async createOrderStatusHistory(insertHistory: InsertOrderStatusHistory): Promise<OrderStatusHistory> {
    const id = randomUUID();
    const history: OrderStatusHistory = { 
      ...insertHistory, 
      id, 
      timestamp: new Date() 
    };
    this.orderStatusHistory.set(id, history);
    return history;
  }
}

export const storage = new MemStorage();
