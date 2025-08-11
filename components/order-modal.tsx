'use client'

import { useEffect, useRef, useState } from "react"
import { useRouter } from 'next/navigation'
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import { Textarea } from "./ui/textarea"
import { RadioGroup, RadioGroupItem } from "./ui/radio-group"
import { Label } from "./ui/label"
// removed Select import: city is now a free-text input
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "./ui/form"
import { useToast } from "../hooks/use-toast"
import { X, Check } from "lucide-react"
import styles from './order-modal.module.css'

const orderSchema = z.object({
  firstName: z.string().trim().min(1, "Вкажіть імʼя"),
  lastName: z.string().trim().min(1, "Вкажіть прізвище"),
  phone: z.string().trim().min(1, "Вкажіть телефон"),
  email: z
    .string()
    .trim()
    .email("Некоректний email")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  city: z.string().trim().min(1, "Вкажіть місто"),
  street: z.string().trim().min(1, "Вкажіть вулицю"),
  building: z.string().trim().min(1, "Вкажіть будинок"),
  apartment: z.string().trim().optional(),
  entrance: z.string().trim().optional(),
  floor: z.string().trim().optional(),
  addressComment: z.string().trim().optional(),
  deliveryType: z.enum(["asap", "scheduled"], { errorMap: () => ({ message: "Оберіть тип доставки" }) }),
  scheduledDate: z.string().optional(),
  scheduledTime: z.string().optional(),
  paymentMethod: z.enum(["cash", "card", "online"], { errorMap: () => ({ message: "Оберіть метод оплати" }) }),
  settlementId: z.string().trim().optional(),
  comment: z.string().trim().optional(),
}).superRefine((val, ctx) => {
  if (val.deliveryType === "scheduled") {
    if (!String(val.scheduledDate || "").trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["scheduledDate"], message: "Вкажіть дату доставки" })
    }
    if (!String(val.scheduledTime || "").trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["scheduledTime"], message: "Вкажіть час доставки" })
    }
  }
})

type OrderFormData = z.infer<typeof orderSchema>

interface OrderModalProps {
  isOpen: boolean
  onClose: () => void
  cartItems?: Array<{ productId: string; quantity: number }>
}

export function OrderModal({ isOpen, onClose, cartItems = [] }: OrderModalProps) {
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const [totalAmount] = useState(480) // Mock total for now
  const router = useRouter()

  const form = useForm<OrderFormData>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      deliveryType: "asap",
      paymentMethod: "cash",
    },
  })

  // Settlements autocomplete state
  const [settResults, setSettResults] = useState<Array<any>>([])
  const [settLoading, setSettLoading] = useState(false)
  const [selectedSettlement, setSelectedSettlement] = useState<any | null>(null)
  const fetchTimer = useRef<NodeJS.Timeout | null>(null)

  const cityValue = form.watch('city')
  useEffect(() => {
    // Clear selection when user edits city manually
    setSelectedSettlement(null)
    form.setValue('settlementId', undefined)
    const q = String(cityValue || '').trim()
    if (fetchTimer.current) clearTimeout(fetchTimer.current)
    if (!q || q.length < 2) {
      setSettResults([])
      return
    }
    fetchTimer.current = setTimeout(async () => {
      setSettLoading(true)
      try {
        const res = await fetch(`/api/settlements?q=${encodeURIComponent(q)}&limit=8`, { cache: 'no-store' })
        const json = await res.json().catch(() => ({}))
        if (res.ok) setSettResults(Array.isArray(json.items) ? json.items : [])
        else setSettResults([])
      } catch {
        setSettResults([])
      } finally {
        setSettLoading(false)
      }
    }, 250)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cityValue])

  const createOrderMutation = useMutation({
    mutationFn: async (data: OrderFormData & { items: Array<{ productId: string; quantity: number }> }) => {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await response.json().catch(() => ({}))
      if (!response.ok) {
        const lines: string[] = []
        if (json?.message) lines.push(String(json.message))
        if (Array.isArray(json?.errors)) {
          for (const er of json.errors) if (er?.message) lines.push(String(er.message))
        }
        throw new Error(lines.join('\n') || 'Не вдалося створити замовлення')
      }
      return json
    },
    onSuccess: (order) => {
      toast({
        title: "Замовлення створено!",
        description: `Номер замовлення: ${order.orderNumber}`,
      })
      try {
        const phone = String((form.getValues()?.phone) || '')
        const qs = new URLSearchParams({ orderNumber: String(order.orderNumber || ''), ...(phone ? { phone } : {}) })
        router.push(`/order/success?${qs.toString()}`)
      } catch {}
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] })
      onClose()
      form.reset()
    },
    onError: (err: any) => {
      toast({
        title: "Помилка",
        description: String(err?.message || 'Не вдалося створити замовлення'),
        variant: "destructive",
      })
    },
  })

  const onSubmit = (data: OrderFormData) => {
    if (!cartItems?.length) {
      toast({ title: "Додайте товари", description: "Додайте принаймні один товар до кошика", variant: "destructive" })
      return
    }
    createOrderMutation.mutate({
      ...data,
      items: cartItems,
    })
  }

  // city is now entered manually

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={styles.dialogContent}>
        <DialogHeader>
          <DialogTitle className={styles.dialogTitleRow}>
            Оформити замовлення
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className={styles.form}>
            {/* Contact Information */}
            <div>
              <h3 className={styles.sectionTitle}>1. Контактні дані</h3>
              <div className={styles.grid2}>
                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ім'я *</FormLabel>
                      <FormControl>
                        <Input placeholder="Введіть ваше ім'я" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Прізвище *</FormLabel>
                      <FormControl>
                        <Input placeholder="Введіть ваше прізвище" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Телефон *</FormLabel>
                      <FormControl>
                        <Input placeholder="+380 XX XXX XX XX" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input placeholder="your@email.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Delivery Address */}
            <div>
              <h3 className={styles.sectionTitle}>2. Адреса доставки</h3>
              <div className={styles.spaceY4}>
                <FormField
                  control={form.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Населений пункт *</FormLabel>
                      <FormControl>
                        <div style={{ position: 'relative' }}>
                          <Input
                            placeholder="Введіть населений пункт"
                            {...field}
                            onChange={(e) => {
                              setSelectedSettlement(null)
                              form.setValue('settlementId', undefined)
                              field.onChange(e)
                            }}
                          />
                          {Boolean(settResults.length) && (
                            <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 20, background: 'var(--background)', border: '1px solid var(--border)', borderRadius: 8, marginTop: 4, maxHeight: 220, overflowY: 'auto' }}>
                              {settResults.map((s: any) => (
                                <button
                                  type="button"
                                  key={String(s._id || s.id)}
                                  onClick={() => {
                                    const name = s.nameUk || s.name || ''
                                    form.setValue('city', name, { shouldValidate: true })
                                    form.setValue('settlementId', String(s._id || s.id))
                                    setSelectedSettlement(s)
                                    setSettResults([])
                                  }}
                                  style={{ width: '100%', textAlign: 'left', padding: '8px 10px', border: 'none', background: 'transparent', cursor: 'pointer' }}
                                >
                                  <div style={{ fontSize: 14 }}>{s.nameUk || s.name}</div>
                                  <div style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>Доставка: {Number(s.deliveryFee ?? 0).toFixed(2)} ₴ • Відстань: {Number(s.distanceKm ?? 0).toFixed(1)} км</div>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </FormControl>
                      <FormMessage />
                      {selectedSettlement && (
                        <div style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>
                          Обрано: {selectedSettlement.nameUk || selectedSettlement.name} • Доставка {Number(selectedSettlement.deliveryFee ?? 0).toFixed(2)} ₴ • Відстань {Number(selectedSettlement.distanceKm ?? 0).toFixed(1)} км
                        </div>
                      )}
                    </FormItem>
                  )}
                />
                <div className={styles.grid3}>
                  <div className={styles.mdColSpan2}>
                    <FormField
                      control={form.control}
                      name="street"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Вулиця *</FormLabel>
                          <FormControl>
                            <Input placeholder="Назва вулиці" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="building"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Будинок *</FormLabel>
                        <FormControl>
                          <Input placeholder="№ будинку" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className={styles.grid3}>
                  <FormField
                    control={form.control}
                    name="apartment"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Квартира</FormLabel>
                        <FormControl>
                          <Input placeholder="№ квартири" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="entrance"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Під'їзд</FormLabel>
                        <FormControl>
                          <Input placeholder="№ під'їзду" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="floor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Поверх</FormLabel>
                        <FormControl>
                          <Input placeholder="№ поверху" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="addressComment"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Коментар до адреси</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Додаткова інформація для кур'єра" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Delivery Options */}
            <div>
              <h3 className={styles.sectionTitle}>3. Варіанти доставки та оплати</h3>
              <div className={styles.spaceY4}>
                <FormField
                  control={form.control}
                  name="deliveryType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Час доставки</FormLabel>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          className={styles.spaceY2}
                        >
                          <div className={styles.radioCard}>
                            <RadioGroupItem value="asap" id="asap" />
                            <Label htmlFor="asap" className={styles.labelInline}>
                              <div className={styles.fontMedium}>Якнайшвидше</div>
                              <div className={styles.textMutedSm}>Доставимо протягом 30-60 хвилин</div>
                            </Label>
                          </div>
                          <div className={styles.radioCard}>
                            <RadioGroupItem value="scheduled" id="scheduled" />
                            <Label htmlFor="scheduled" className={styles.labelInline}>
                              <div className={styles.fontMedium}>Запланована доставка</div>
                              <div className={styles.textMutedSm}>Оберіть зручний час</div>
                              {form.watch("deliveryType") === "scheduled" && (
                                <div className={styles.mt2Grid2}>
                                  <FormField
                                    control={form.control}
                                    name="scheduledDate"
                                    render={({ field }) => (
                                      <Input type="date" {...field} />
                                    )}
                                  />
                                  <FormField
                                    control={form.control}
                                    name="scheduledTime"
                                    render={({ field }) => (
                                      <Input type="time" {...field} />
                                    )}
                                  />
                                </div>
                              )}
                            </Label>
                          </div>
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="paymentMethod"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Спосіб оплати</FormLabel>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          className={styles.spaceY2}
                        >
                          <div className={styles.radioCard}>
                            <RadioGroupItem value="cash" id="cash" />
                            <Label htmlFor="cash" className={styles.labelInline}>
                              Готівкою при отриманні
                            </Label>
                          </div>
                          <div className={styles.radioCard}>
                            <RadioGroupItem value="card" id="card" />
                            <Label htmlFor="card" className={styles.labelInline}>
                              Карткою кур'єру
                            </Label>
                          </div>
                          <div className={styles.radioCard}>
                            <RadioGroupItem value="online" id="online" />
                            <Label htmlFor="online" className={styles.labelInline}>
                              Онлайн оплата
                            </Label>
                          </div>
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="comment"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Коментар до замовлення</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Додаткові побажання або інформація" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Order Summary */}
            <div className={styles.summary}>
              <h4 className={styles.fontMedium}>Підсумок замовлення</h4>
              <div className={styles.spaceY2}>
                <div className={styles.rowBetween}>
                  <span>Вартість товарів:</span>
                  <span>450 ₴</span>
                </div>
                <div className={styles.rowBetween}>
                  <span>Доставка:</span>
                  <span>30 ₴</span>
                </div>
                <div className={styles.totalRow}>
                  <span>Загалом:</span>
                  <span>{totalAmount} ₴</span>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="secondary"
              className={styles.submitBtn}
              disabled={createOrderMutation.isPending}
            >
              {createOrderMutation.isPending ? (
                "Обробка..."
              ) : (
                <>
                  <Check className={`${styles.iconSmall} ${styles.iconMr2}`} />
                  Підтвердити замовлення
                </>
              )}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}