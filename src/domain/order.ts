import type { Product } from './product.js';
import { calculateLineTotal } from './product.js';

/** Повний життєвий цикл замовлення. */
export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

/** Способи доставки для варіанта 1. */
export type DeliveryMethod = 'courier' | 'post_locker' | 'store_pickup';

/** Одна позиція кошика. */
export interface CartItem {
  product: Product;
  quantity: number;
}

/** Аудит-мітки, спільні для всіх збережених сутностей. */
export type TimestampMetadata = {
  readonly createdAt: Date;
  updatedAt: Date;
};

/** Основні поля замовлення без метаданих аудиту. */
export interface OrderCore {
  readonly orderId: string;
  customerEmail: string;
  items: CartItem[];
  status: OrderStatus;
  delivery: DeliveryMethod;
}

/** Повна модель замовлення: перетин бізнес-полів та аудит-міток. */
export type Order = OrderCore & TimestampMetadata;

/** Фінальні статуси, з яких перехід заборонений. */
const FINAL_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'cancelled',
  'delivered',
]);

/**
 * Повертає нове замовлення з оновленим статусом, не змінюючи оригінал.
 * Із фінальних статусів перехід неможливий.
 */
export function updateOrderStatus(order: Order, newStatus: OrderStatus): Order {
  if (FINAL_STATUSES.has(order.status)) {
    throw new Error(
      `Замовлення ${order.orderId} має фінальний статус "${order.status}" - зміна неможлива`,
    );
  }
  if (order.status === newStatus) {
    throw new Error(
      `Замовлення ${order.orderId} уже має статус "${newStatus}"`,
    );
  }

  return {
    ...order,
    status: newStatus,
    updatedAt: new Date(),
  };
}

/** Сумарна вартість усіх позицій кошика. */
export function calculateCartTotal(items: CartItem[]): number {
  return items.reduce(
    (sum, item) => sum + calculateLineTotal(item.product.price, item.quantity),
    0,
  );
}

/**
 * Безпечно перевіряє email, отриманий із зовнішнього джерела.
 * unknown змушує спочатку перевірити тип, а вже потім працювати зі значенням.
 */
export function validateCustomerInput(input: unknown): string {
  if (typeof input !== 'string') {
    throw new TypeError(
      `Очікувався рядок із email, отримано тип ${typeof input}`,
    );
  }

  const cleaned = input.trim().toLowerCase();
  if (cleaned.length === 0) {
    throw new Error('Email не може бути порожнім');
  }

  const [localPart, domainPart] = cleaned.split('@');
  if (cleaned.indexOf('@') === -1 || !localPart || !domainPart) {
    throw new Error('Email має містити символ @ та непорожні частини адреси');
  }

  return cleaned;
}
