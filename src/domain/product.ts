/** Ідентифікатор сутності може бути числом або рядком. */
export type EntityId = string | number;

/** Спільні поля будь-якого товару каталогу. */
export interface BaseProduct {
  readonly id: EntityId;
  title: string;
  price: number;
  description?: string;
  tags: string[];
  inStock: boolean;
}

/**
 * Характеристики електроніки за варіантом 1:
 * кортеж із семантичними мітками елементів.
 */
export type DeviceSpecs = [cpu: string, ramGb: number];

/** Товар магазину електроніки та гаджетів. */
export interface Product extends BaseProduct {
  warrantyMonths: number;
  powerWatts?: number;
  specs: DeviceSpecs;
}

/** Вхідні дані для створення товару: id може згенерувати фабрика. */
export type NewProduct = Omit<Product, 'id'> & { id?: EntityId };

let productSequence = 0;

function nextProductId(): string {
  productSequence += 1;
  return `prd-${String(productSequence).padStart(3, '0')}`;
}

/**
 * Створює товар каталогу, перевіряючи вхідні дані.
 * Повертає новий об'єкт типу Product із гарантовано валідними полями.
 */
export function createProduct(productData: NewProduct): Product {
  const { id, ...rest } = productData;

  if (rest.title.trim().length === 0) {
    throw new Error('Назва товару не може бути порожньою');
  }
  if (!Number.isFinite(rest.price) || rest.price < 0) {
    throw new Error('Ціна товару не може бути від’ємною');
  }
  if (!rest.tags.every((tag) => typeof tag === 'string' && tag.trim().length > 0)) {
    throw new Error('Теги товару мають бути непорожніми рядками');
  }
  if (!Number.isInteger(rest.warrantyMonths) || rest.warrantyMonths < 0) {
    throw new Error('Гарантійний термін має бути невід’ємним цілим числом місяців');
  }
  if (
    rest.powerWatts !== undefined &&
    (!Number.isFinite(rest.powerWatts) || rest.powerWatts < 0)
  ) {
    throw new Error('Споживана потужність не може бути від’ємною');
  }

  const [cpu, ramGb] = rest.specs;
  if (cpu.trim().length === 0) {
    throw new Error('У специфікаціях товару не вказано процесор');
  }
  if (!Number.isFinite(ramGb) || ramGb <= 0) {
    throw new Error('Обсяг оперативної пам’яті має бути додатним числом');
  }

  return {
    ...rest,
    id: id ?? nextProductId(),
    title: rest.title.trim(),
  };
}

/**
 * Розраховує вартість позиції кошика з урахуванням знижки.
 * Ціна, кількість і знижка валідуються до обчислення.
 */
export function calculateLineTotal(
  price: number,
  quantity: number,
  discountPercent = 0,
): number {
  if (!Number.isFinite(price) || price < 0) {
    throw new Error('Ціна не може бути від’ємною');
  }
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new Error('Кількість має бути невід’ємним цілим числом');
  }
  if (
    !Number.isFinite(discountPercent) ||
    discountPercent < 0 ||
    discountPercent > 100
  ) {
    throw new Error('Знижка має бути в межах від 0 до 100 відсотків');
  }

  const total = price * quantity * (1 - discountPercent / 100);
  return Math.round(total * 100) / 100;
}
