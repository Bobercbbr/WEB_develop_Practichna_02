# Практична робота № 2. Базові засоби системи типів TypeScript

**Виконав:** Бартко Богдан Романович  
**Курс:** 4  
**Група:** КН 43  
**Дисципліна:** WEB-розробка  
**Рік:** 2026

## Мета роботи

- Опанувати синтаксис та базові інструменти типізації TypeScript, налаштувати проєкт із суворим режимом компіляції.
- Навчитися моделювати предметні області за допомогою примітивів, кортежів, псевдонімів типів та інтерфейсів.
- Засвоїти комбінування типів через об'єднання та перетини.
- Опанувати звуження типів, розпізнавані об'єднання, користувацькі захисники типу та вичерпну перевірку через тип `never`.

## Варіант

Варіант 1 - електроніка та гаджети. Товар має гарантійний термін, необов'язкову потужність і кортеж із процесором та обсягом оперативної пам'яті. Доступні способи доставки: `courier`, `post_locker`, `store_pickup`.

## Середовище виконання

| Компонент | Версія |
|---|---|
| Операційна система | Windows 10 Pro 22H2 (10.0.19045) |
| Node.js | 22.23.4 |
| npm | 12.2.3 |
| TypeScript | 7.0.2 |
| tsx | 4.23.15 |
| Visual Studio Code | 1.147.0 |
| Git | 2.56.1 |

## Структура проєкту

```text
ts-ecommerce-core/
├── src/
│   ├── domain/
│   │   ├── product.ts      # товар, кортеж характеристик, фабрика
│   │   ├── order.ts        # статуси, кошик, замовлення, валідація
│   │   └── payment.ts      # способи оплати, type guard, процесинг
│   ├── utils/
│   │   └── format.ts       # форматування сум
│   └── index.ts            # демонстраційний сценарій
├── screenshots/
├── package.json
├── tsconfig.json
└── README.md
```

## Хід виконання

### Рівень 1. Структура проєкту та моделювання сутностей

#### 1.1. Ініціалізація та суворий режим компіляції

Проєкт ініціалізовано командами:

```bash
npm init -y
npm install -D typescript tsx @types/node
```

У `tsconfig.json` увімкнено сувору перевірку та сучасну модульну систему:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noEmit": true
  },
  "include": ["src/**/*.ts"]
}
```

У `package.json` додано команди `start` (`tsx src/index.ts`) і `build` (`tsc --noEmit`). Прапорець `noEmit` залишає перевірку типів без створення проміжних `.js` файлів, а `strict` разом із `noUncheckedIndexedAccess` не дає звертатися до можливо відсутніх значень.

#### 1.2. Базові типи та товар варіанта 1

Ідентифікатор сутності описано об'єднанням числа та рядка, а товар - через базовий інтерфейс і розширення:

```ts
export type EntityId = string | number;

export interface BaseProduct {
  readonly id: EntityId;
  title: string;
  price: number;
  description?: string;
  tags: string[];
  inStock: boolean;
}

export type DeviceSpecs = [cpu: string, ramGb: number];

export interface Product extends BaseProduct {
  warrantyMonths: number;
  powerWatts?: number;
  specs: DeviceSpecs;
}
```

`readonly id` забороняє змінювати ідентифікатор після створення, `description?` і `powerWatts?` є необов'язковими, а `specs` - кортежем із двох елементів різних типів. Звичайний масив `Array<string | number>` тут не підходить, бо він не фіксує порядок і кількість значень.

#### 1.3. Фабрика товару та розрахунок позиції

Фабрика приймає типізований об'єкт, перевіряє поля та повертає готовий `Product`:

```ts
export type NewProduct = Omit<Product, 'id'> & { id?: EntityId };

export function createProduct(productData: NewProduct): Product {
  // перевірки назви, ціни, тегів, гарантії, потужності та кортежу specs
  return {
    ...rest,
    id: id ?? nextProductId(),
    title: rest.title.trim(),
  };
}

export function calculateLineTotal(
  price: number,
  quantity: number,
  discountPercent = 0,
): number {
  // ціна, кількість і знижка валідуються до обчислення
  const total = price * quantity * (1 - discountPercent / 100);
  return Math.round(total * 100) / 100;
}
```

`calculateLineTotal` використовує параметр за замовчуванням `discountPercent = 0`, перевіряє від'ємні ціну й кількість та діапазон знижки 0-100. Некоректні дані завершуються `Error`, а не тихо повертають `NaN`.

![Головний сценарій у src/index.ts: створення товарів і формування кошика](screenshots/01-code-index.png)

На скріншоті видно `main()`, створення ноутбука з кортежем `specs` і змінну `cart`. Панель Problems унизу показує 0 помилок.

### Рівень 2. Гнучка типізація та безпечне опрацювання

#### 2.1. Статуси, доставка та перетин типів

Життєвий цикл замовлення обмежено літеральним об'єднанням, а повна модель зібрана перетином бізнес-полів і аудит-міток:

```ts
export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type DeliveryMethod = 'courier' | 'post_locker' | 'store_pickup';

export interface CartItem {
  product: Product;
  quantity: number;
}

export type TimestampMetadata = {
  readonly createdAt: Date;
  updatedAt: Date;
};

export type Order = OrderCore & TimestampMetadata;
```

`OrderCore` містить `orderId`, `customerEmail`, `items`, `status` і `delivery`. Перетин `&` додає до них `createdAt` та `updatedAt`, тому замовлення одночасно має поля обох структур. Помилковий статус на кшталт `'paid'` компілятор не пропустить.

#### 2.2. Чиста зміна статусу

Функція повертає новий об'єкт і не мутує початковий:

```ts
const FINAL_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'cancelled',
  'delivered',
]);

export function updateOrderStatus(order: Order, newStatus: OrderStatus): Order {
  if (FINAL_STATUSES.has(order.status)) {
    throw new Error(
      `Замовлення ${order.orderId} має фінальний статус "${order.status}" - зміна неможлива`,
    );
  }

  return {
    ...order,
    status: newStatus,
    updatedAt: new Date(),
  };
}
```

Поля `createdAt` і `orderId` залишаються незмінними, `updatedAt` оновлюється. Перехід із `cancelled` або `delivered` завершується помилкою.

#### 2.3. Безпечна валідація зовнішніх даних

Payload із форми має тип `unknown`, тому перед викликом рядкових методів тип обов'язково звужується:

```ts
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
```

Для не рядка кидається `TypeError`, для порожнього або неправильного формату - `Error`. Під час запуску перевірено число `42`, рядок із пробілів і адресу без `@` - усі три значення відхилено з поясненням.

### Рівень 3. Discriminated Unions, Type Guards та Exhaustive Check

#### 3.1. Способи оплати

Три структури мають спільне літеральне поле `type`, за яким компілятор розрізняє варіанти:

```ts
export interface CreditCardPayment {
  type: 'card';
  cardNumber: string;
  cardHolder: string;
  cvv: string;
}

export interface CashOnDeliveryPayment {
  type: 'cash';
  cashAmountToPay: number;
}

export interface OnlineServicePayment {
  type: 'online_service';
  serviceName: 'ApplePay' | 'GooglePay';
  transactionRef: string;
}

export type PaymentDetails =
  | CreditCardPayment
  | CashOnDeliveryPayment
  | OnlineServicePayment;
```

![Опис способів оплати та розпізнаваного об'єднання](screenshots/04-code-payment.png)

#### 3.2. Захисник типу та маскування картки

Функція-предикат повертає `payment is CreditCardPayment`, тому після перевірки компілятор бачить поля саме карткового платежу:

```ts
export function isCreditCardPayment(
  payment: PaymentDetails,
): payment is CreditCardPayment {
  return payment.type === 'card';
}

export function maskCardNumber(payment: PaymentDetails): string {
  if (!isCreditCardPayment(payment)) {
    return 'Не вимагає маскування';
  }

  const digits = payment.cardNumber.replace(/\D/g, '');
  const lastFour = digits.slice(-4).padStart(4, '*');
  return `**** **** **** ${lastFour}`;
}
```

Для картки `4242 4242 4242 8821` отримуємо `**** **** **** 8821`. Готівка та онлайн-сервіс не маскуються, бо не містять номера картки.

![Розпізнаване об'єднання та предикат isCreditCardPayment](screenshots/05-code-typeguard.png)

#### 3.3. Процесинг із вичерпною перевіркою

`processPayment` обробляє кожен варіант, а гілка `default` фіксує вичерпність через `never`:

```ts
export function processPayment(
  payment: PaymentDetails,
  amount: number,
): string {
  switch (payment.type) {
    case 'card':
      return `Успішно списано ${formatUah(amount)} з картки платника ${payment.cardHolder}.`;

    case 'cash': {
      const change = payment.cashAmountToPay - amount;
      // перевірка нестачі готівки та розрахунок решти
    }

    case 'online_service':
      return `Успішна авторизація через ${payment.serviceName} (ref: ${payment.transactionRef}). Списано ${formatUah(amount)}.`;

    default: {
      const _exhaustiveCheck: never = payment;
      throw new Error(`Невідомий спосіб оплати: ${String(_exhaustiveCheck)}`);
    }
  }
}
```

Якщо до `PaymentDetails` додати четвертий варіант і не описати його в `switch`, присвоєння в `_exhaustiveCheck` перестане компілюватися. Це змушує одразу дописати обробку нового способу оплати.

![Гілка default із типом never у processPayment](screenshots/06-code-exhaustive.png)

### Перевірка збірки

Команда `npm run build` запускає `tsc --noEmit`:

```bash
npm run build
```

Компілятор завершився з кодом 0, жодного повідомлення про помилки не отримано. На скріншоті команду виконано з прапорцем `--silent`, щоб приховати службовий банер npm; запускається той самий скрипт `build`.

![Успішна перевірка типів без помилок](screenshots/02-build-clean.png)

### Демонстрація роботи

Запуск виконується командою `npm start`. У консолі отримано повний сценарій:

```text
=== СИСТЕМА ОБРОБКИ ЗАМОВЛЕНЬ (E-COMMERCE CORE) ===

[Каталог товарів]
- Створено товар #1: [Ноутбук Pro 16] - 45 000 грн (В наявності: так)
  Специфікації: CPU: Apple M3 Max, RAM: 36 ГБ, Гарантія: 24 міс., Потужність: 140 Вт
- Створено товар #2: [Бездротова миша MX Master 3S] - 1 200 грн (В наявності: так)
  Специфікації: CPU: ARM Cortex-M0+, RAM: 1 ГБ, Гарантія: 12 міс., Потужність: 2 Вт
- Створено товар #3: [Міні-ПК NUC 13 Pro] - 21 500 грн (В наявності: ні)
  Специфікації: CPU: Intel Core i7-1360P, RAM: 16 ГБ, Гарантія: 36 міс., Потужність: 120 Вт

[Формування кошика]
1. Ноутбук Pro 16 x 1 = 45 000 грн
2. Бездротова миша MX Master 3S x 2 = 2 400 грн
Загальна вартість замовлення: 47 400 грн

[Валідація даних клієнта]
Прийнято email: customer@example.com
Відхилено 42 -> TypeError: Очікувався рядок із email, отримано тип number
Відхилено "   " -> Error: Email не може бути порожнім
Відхилено "customer.example.com" -> Error: Email має містити символ @ та непорожні частини адреси

[Створення замовлення]
Замовлення ID: ord-48452-y5d
Клієнт: customer@example.com
Доставка: courier
Початковий статус: pending
Час створення: 2026-11-30T15:03:50.935Z

[Зміна життєвого циклу]
Оновлення статусу: pending -> processing (Оновлено: 2026-11-30T15:03:50.936Z)
Оновлення статусу: processing -> shipped (Оновлено: 2026-11-30T15:03:52.041Z)
Оновлення статусу: shipped -> delivered (Оновлено: 2026-11-30T15:03:53.157Z)
Очікувана відмова: Замовлення ord-48452-y5d має фінальний статус "delivered" - зміна неможлива

[Процесинг платежу]
Метод оплати: card
Маскування: **** **** **** 8821
Результат: Успішно списано 47 400 грн з картки платника BOHDAN BARTKO.
Метод оплати: cash
Маскування: Не вимагає маскування
Результат: Готівку прийнято. Підготовлено решту 2 600 грн (отримано 50 000 грн).
Метод оплати: online_service
Маскування: Не вимагає маскування
Результат: Успішна авторизація через ApplePay (ref: AP-2026-8842). Списано 47 400 грн.

=== ОБРОБКУ ЗАВЕРШЕНО ===
```

![Повний вивід програми без помилок](screenshots/03-run-output.png)

Сценарій перевіряє всі три рівні одразу: каталог із трьох товарів, кошик на 47 400 грн, валідацію зовнішніх даних, три переходи статусу, відмову для фінального статусу та три різні способи оплати. Для кожного платежу окремо показано маскування й текстове підтвердження. На скріншоті також додано `--silent`, щоб приховати службові рядки npm; виконується той самий скрипт `start`.

## Інструкція запуску

Потрібен Node.js 18 або новіший. Перевірено на Node.js 22.23.4.

```bash
git clone https://github.com/Bobercbbr/WEB_develop_Practichna_02.git
cd WEB_develop_Practichna_02
npm ci
npm run build
npm start
```

`npm run build` виконує перевірку типів без генерації файлів, `npm start` запускає демонстраційний сценарій через `tsx`.

## Висновки

Під час роботи зібрано типізоване ядро інтернет-магазину без використання `any`. Базові інтерфейси та кортеж зафіксували структуру товару електроніки, а фабрика `createProduct` перевіряє дані до створення сутності.

Перетин `OrderCore & TimestampMetadata` дав змогу окремо описати бізнес-поля й аудит-мітки, не дублюючи їх. Чиста функція `updateOrderStatus` зберегла незмінність початкового замовлення та заблокувала вихід із фінальних статусів.

Тип `unknown` у `validateCustomerInput` змусив перевірити тип до виклику рядкових методів. Це помітно безпечніше за `any`, який вимкнув би перевірку компілятора.

Розпізнаване об'єднання способів оплати, предикат `isCreditCardPayment` і `never` у `switch` утворили замкнену систему: новий спосіб оплати не зможе залишитися необробленим, бо збірка впаде з помилкою типів. Суворий `tsconfig.json` і чиста перевірка `tsc --noEmit` підтвердили відсутність помилок.
