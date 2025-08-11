'use client'

import { useState } from "react"
import { Button } from "./ui/button"
import { Badge } from "./ui/badge"
import { Clock, Star, Plus, Check } from "lucide-react"
import type { Product, Category } from "@/lib/types"
import styles from './product-card.module.css'

interface ProductCardProps {
  product: Product
  category?: Category
  onAddToCart?: (productId: string) => void
}

export function ProductCard({ product, category, onAddToCart }: ProductCardProps) {
  const [isAdded, setIsAdded] = useState(false)

  const handleAddToCart = () => {
    if (onAddToCart) {
      const pid = (product as any).id ?? (product as any)._id
      onAddToCart(String(pid))
      setIsAdded(true)
      setTimeout(() => setIsAdded(false), 2000)
    }
  }

  const categoryColors: Record<string, string> = {
    orange: styles.badgeOrange,
    green: styles.badgeGreen,
    red: styles.badgeRed,
    blue: styles.badgeBlue,
  }

  return (
    <div className={styles.card}>
      <img
        src={product.imageUrl || "/placeholder-image.jpg"}
        alt={product.nameUk}
        className={styles.image}
      />
      <div className={styles.content}>
        <div className={styles.header}>
          {category && (
            <Badge className={`${styles.categoryBadge} ${categoryColors[category.color || 'blue'] || styles.badgeGray}`}>
              {category.nameUk}
            </Badge>
          )}
          <div className={styles.meta}>
            <Clock className={styles.metaIcon} />
            <span>{product.deliveryTime} хв</span>
          </div>
        </div>
        
        <h3 className={styles.title}>{product.nameUk}</h3>
        <p className={styles.partner}>Партнер</p>
        <p className={styles.description}>{product.description}</p>
        
        <div className={styles.footer}>
          <div className={styles.priceWrap}>
            <span className={styles.price}>{product.price} ₴</span>
            <div className={styles.ratingWrap}>
              <Star className={styles.ratingIcon} />
              <span>{product.rating}</span>
            </div>
          </div>
          <Button
            onClick={handleAddToCart}
            className={isAdded ? styles.addedBtn : ''}
            disabled={!product.isAvailable}
          >
            {isAdded ? (
              <>
                <Check className={`${styles.iconSmall} ${styles.iconMargin}`} />
                Додано
              </>
            ) : (
              <>
                <Plus className={`${styles.iconSmall} ${styles.iconMargin}`} />
                Додати
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}