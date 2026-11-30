import {
  calculateCartTotal,
  updateOrderStatus,
  validateCustomerInput,
  type CartItem,
  type Order,
} from './domain/order.js';
import {
  createProduct,
  calculateLineTotal,
  type Product,
} from './domain/product.js';
import {
  isCreditCardPayment,
  maskCardNumber,
  processPayment,
  type PaymentDetails,
} from './domain/payment.js';
import { formatUah } from './utils/format.js';

function printProduct(product: Product): void {
  const availability = product.inStock ? 'так' : 'ні';
  const [cpu, ramGb] = product.specs;
  const power =
    product.powerWatts === undefined
      ? ''
      : `, Потужність: ${product.powerWatts} Вт`;

  console.log(
    `- Створено товар #${product.id}: [${product.title}] - ${formatUah(product.price)} (В наявності: ${availability})`,
  );
  console.log(
    `  Специфікації: CPU: ${cpu}, RAM: ${ramGb} ГБ, Гарантія: ${product.warrantyMonths} міс.${power}`,
  );
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function main(): Promise<void> {
  console.log('=== СИСТЕМА ОБРОБКИ ЗАМОВЛЕНЬ (E-COMMERCE CORE) ===');

  // ---------- Рівень 1: каталог товарів ----------
  console.log('\n[Каталог товарів]');

  const laptop = createProduct({
    id: 1,
    title: 'Ноутбук Pro 16',
    price: 45000,
    description: '16-дюймовий ноутбук для розробки та графіки',
    tags: ['ноутбук', 'apple', 'pro'],
    inStock: true,
    warrantyMonths: 24,
    powerWatts: 140,
    specs: ['Apple M3 Max', 36],
  });

  const mouse = createProduct({
    id: 2,
    title: 'Бездротова миша MX Master 3S',
    price: 1200,
    tags: ['аксесуари', 'миша'],
    inStock: true,
    warrantyMonths: 12,
    powerWatts: 2,
    specs: ['ARM Cortex-M0+', 1],
  });

  const miniPc = createProduct({
    id: 3,
    title: 'Міні-ПК NUC 13 Pro',
    price: 21500,
    description: 'Компактний настільний комп’ютер',
    tags: ['пк', 'mini'],
    inStock: false,
    warrantyMonths: 36,
    powerWatts: 120,
    specs: ['Intel Core i7-1360P', 16],
  });

  printProduct(laptop);
  printProduct(mouse);
  printProduct(miniPc);

  // ---------- Рівень 2: кошик і замовлення ----------
  console.log('\n[Формування кошика]');

  const cart: CartItem[] = [
    { product: laptop, quantity: 1 },
    { product: mouse, quantity: 2 },
  ];

  cart.forEach((item, index) => {
    const lineTotal = calculateLineTotal(item.product.price, item.quantity);
    console.log(
      `${index + 1}. ${item.product.title} x ${item.quantity} = ${formatUah(lineTotal)}`,
    );
  });

  const orderTotal = calculateCartTotal(cart);
  console.log(`Загальна вартість замовлення: ${formatUah(orderTotal)}`);

  console.log('\n[Валідація даних клієнта]');
  const customerEmail = validateCustomerInput('  Customer@Example.com  ');
  console.log(`Прийнято email: ${customerEmail}`);

  const invalidInputs: unknown[] = [42, '   ', 'customer.example.com'];
  invalidInputs.forEach((input) => {
    try {
      validateCustomerInput(input);
    } catch (error: unknown) {
      const label = typeof input === 'string' ? `"${input}"` : String(input);
      const message =
        error instanceof Error
          ? `${error.constructor.name}: ${error.message}`
          : String(error);
      console.log(`Відхилено ${label} -> ${message}`);
    }
  });

  console.log('\n[Створення замовлення]');
  const orderId = `ord-${Math.floor(10000 + Math.random() * 90000)}-${Math.random().toString(36).slice(2, 5)}`;
  const createdAt = new Date();

  let order: Order = {
    orderId,
    customerEmail,
    items: cart,
    status: 'pending',
    delivery: 'courier',
    createdAt,
    updatedAt: createdAt,
  };

  console.log(`Замовлення ID: ${order.orderId}`);
  console.log(`Клієнт: ${order.customerEmail}`);
  console.log(`Доставка: ${order.delivery}`);
  console.log(`Початковий статус: ${order.status}`);
  console.log(`Час створення: ${order.createdAt.toISOString()}`);

  console.log('\n[Зміна життєвого циклу]');
  const transitions: Order['status'][] = ['processing', 'shipped', 'delivered'];

  for (const nextStatus of transitions) {
    const previousStatus = order.status;
    order = updateOrderStatus(order, nextStatus);
    console.log(
      `Оновлення статусу: ${previousStatus} -> ${order.status} (Оновлено: ${order.updatedAt.toISOString()})`,
    );
    await delay(1100);
  }

  try {
    updateOrderStatus(order, 'processing');
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.log(`Очікувана відмова: ${message}`);
  }

  // ---------- Рівень 3: оплата ----------
  console.log('\n[Процесинг платежу]');

  const payments: PaymentDetails[] = [
    {
      type: 'card',
      cardNumber: '4242 4242 4242 8821',
      cardHolder: 'BOHDAN BARTKO',
      cvv: '123',
    },
    { type: 'cash', cashAmountToPay: 50000 },
    {
      type: 'online_service',
      serviceName: 'ApplePay',
      transactionRef: 'AP-2026-8842',
    },
  ];

  payments.forEach((payment) => {
    const method = isCreditCardPayment(payment)
      ? 'card'
      : payment.type;
    console.log(`Метод оплати: ${method}`);
    console.log(`Маскування: ${maskCardNumber(payment)}`);
    console.log(`Результат: ${processPayment(payment, orderTotal)}`);
  });

  console.log('\n=== ОБРОБКУ ЗАВЕРШЕНО ===');
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Критична помилка: ${message}`);
  process.exitCode = 1;
});
