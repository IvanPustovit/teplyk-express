'use client'

import { useState, useEffect } from "react"
import { useQuery } from "@tanstack/react-query"
import { useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { ProductCard } from "@/components/product-card"
import { OrderModal } from "@/components/order-modal"
import { Search, Filter, Grid, List } from "lucide-react"
import type { Product, Category } from "@/lib/types"
import styles from './catalog.module.css'

export default function CatalogPage() {
  const searchParams = useSearchParams()
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("")
  const [priceFrom, setPriceFrom] = useState("")
  const [priceTo, setPriceTo] = useState("")
  const [deliveryTime, setDeliveryTime] = useState("")
  const [sortBy, setSortBy] = useState("popular")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false)
  const [cartItems, setCartItems] = useState<Array<{ productId: string; quantity: number }>>([])

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
    queryFn: async () => {
      const response = await fetch('/api/categories')
      return response.json()
    }
  })

  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: [
      "/api/products",
      selectedCategory,
      searchTerm,
      priceFrom,
      priceTo,
    ],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (selectedCategory) params.append('categoryId', selectedCategory)
      if (searchTerm) params.append('search', searchTerm)
      if (priceFrom) params.append('minPrice', priceFrom)
      if (priceTo) params.append('maxPrice', priceTo)
      
      const response = await fetch(`/api/products?${params}`)
      return response.json()
    }
  })

  // Get category from URL params
  useEffect(() => {
    const categoryParam = searchParams.get('category')
    if (categoryParam) {
      setSelectedCategory(categoryParam)
    }
  }, [searchParams])

  const handleAddToCart = (productId: string) => {
    setCartItems(prev => {
      const existing = prev.find(item => item.productId === productId)
      if (existing) {
        return prev.map(item =>
          item.productId === productId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }
      return [...prev, { productId, quantity: 1 }]
    })
  }

  const handleOrderClick = () => {
    if (cartItems.length === 0) {
      // Add first product for demo
      if (products.length > 0) {
        const first = products[0] as any
        const pid = first?.id ?? first?._id
        if (pid) {
          setCartItems([{ productId: String(pid), quantity: 1 }])
        }
      }
    }
    setIsOrderModalOpen(true)
  }

  const filteredProducts = products.filter(product => {
    if (deliveryTime && product.deliveryTime > parseInt(deliveryTime)) {
      return false
    }
    return true
  })

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    switch (sortBy) {
      case "price_asc":
        return parseFloat(a.price) - parseFloat(b.price)
      case "price_desc":
        return parseFloat(b.price) - parseFloat(a.price)
      case "rating":
        return parseFloat(b.rating || "0") - parseFloat(a.rating || "0")
      default:
        return 0
    }
  })

  if (isLoading) {
    return (
      <div className={styles.loadingWrap}>
        <div className={styles.loadingText}>
          <div className={styles.spinner}></div>
          <p>Завантаження каталогу...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.inner}>
          {/* Filters Sidebar */}
          <div className={styles.sidebar}>
            <div className={styles.sticky}>
              <h3 className={styles.filtersTitle}>
                <Filter className={styles.filtersIcon} />
                Фільтри
              </h3>

              {/* Search */}
              <div className={styles.block}>
                <Label className={styles.label}>Пошук</Label>
                <div className={styles.searchWrap}>
                  <Search className={styles.searchIcon} />
                  <Input
                    placeholder="Пошук товарів..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={styles.searchInput}
                  />
                </div>
              </div>

              {/* Category Filter */}
              <div className={styles.block}>
                <Label className={styles.label}>Категорія</Label>
                <Select value={selectedCategory} onValueChange={(v) => setSelectedCategory(v === 'all' ? '' : v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Всі категорії" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Всі категорії</SelectItem>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.nameUk}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Price Range */}
              <div className={styles.block}>
                <Label className={styles.label}>Ціна (₴)</Label>
                <div className={styles.priceInputs}>
                  <Input
                    type="number"
                    placeholder="Від"
                    value={priceFrom}
                    onChange={(e) => setPriceFrom(e.target.value)}
                  />
                  <Input
                    type="number"
                    placeholder="До"
                    value={priceTo}
                    onChange={(e) => setPriceTo(e.target.value)}
                  />
                </div>
              </div>

              {/* Delivery Time */}
              <div className={styles.block}>
                <Label className={styles.label}>Час доставки</Label>
                <RadioGroup value={deliveryTime} onValueChange={setDeliveryTime}>
                  <div>
                    <RadioGroupItem value="30" id="30min" />
                    <Label htmlFor="30min">До 30 хв</Label>
                  </div>
                  <div>
                    <RadioGroupItem value="60" id="60min" />
                    <Label htmlFor="60min">До 1 години</Label>
                  </div>
                  <div>
                    <RadioGroupItem value="120" id="120min" />
                    <Label htmlFor="120min">До 2 годин</Label>
                  </div>
                </RadioGroup>
              </div>
            </div>
          </div>

          {/* Products Grid */}
          <div className={styles.main}>
            <div className={styles.toolbar}>
              <div>
                <h2>Каталог товарів та послуг</h2>
                <p>Знайдено {sortedProducts.length} товарів</p>
              </div>
              <div className={styles.viewSwitch}>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="popular">За популярністю</SelectItem>
                    <SelectItem value="price_asc">За ціною (зростання)</SelectItem>
                    <SelectItem value="price_desc">За ціною (спадання)</SelectItem>
                    <SelectItem value="rating">За рейтингом</SelectItem>
                  </SelectContent>
                </Select>
                <div>
                  <Button
                    variant={viewMode === "grid" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("grid")}
                  >
                    <Grid />
                  </Button>
                  <Button
                    variant={viewMode === "list" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("list")}
                  >
                    <List />
                  </Button>
                </div>
              </div>
            </div>

            {sortedProducts.length === 0 ? (
              <div className="text-center" style={{ padding: 48 }}>
                <p>За вашим запитом товарів не знайдено</p>
                <p>Спробуйте змінити фільтри пошуку</p>
              </div>
            ) : (
              <div className={viewMode === "grid" ? styles.grid : styles.list}>
                {sortedProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    category={categories.find(c => c.id === product.categoryId)}
                    onAddToCart={handleAddToCart}
                  />
                ))}
              </div>
            )}

            {cartItems.length > 0 && (
              <div className={styles.orderCta}>
                <Button onClick={handleOrderClick}>
                  Замовити ({cartItems.reduce((sum, item) => sum + item.quantity, 0)})
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      <OrderModal
        isOpen={isOrderModalOpen}
        onClose={() => setIsOrderModalOpen(false)}
        cartItems={cartItems}
      />
    </div>
  )
}