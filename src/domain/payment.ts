import { formatUah } from '../utils/format.js';

/** Оплата банківською карткою. */
export interface CreditCardPayment {
  type: 'card';
  cardNumber: string;
  cardHolder: string;
  cvv: string;
}

/** Оплата готівкою під час отримання. */
export interface CashOnDeliveryPayment {
  type: 'cash';
  cashAmountToPay: number;
}

/** Оплата через зовнішній платіжний сервіс. */
export interface OnlineServicePayment {
  type: 'online_service';
  serviceName: 'ApplePay' | 'GooglePay';
  transactionRef: string;
}

/** Розпізнаване об'єднання всіх способів оплати. */
export type PaymentDetails =
  | CreditCardPayment
  | CashOnDeliveryPayment
  | OnlineServicePayment;

/** Користувацький захисник типу для оплати карткою. */
export function isCreditCardPayment(
  payment: PaymentDetails,
): payment is CreditCardPayment {
  return payment.type === 'card';
}

/**
 * Маскує номер банківської картки, залишаючи лише чотири останні цифри.
 * Для інших способів оплати маскування не потрібне.
 */
export function maskCardNumber(payment: PaymentDetails): string {
  if (!isCreditCardPayment(payment)) {
    return 'Не вимагає маскування';
  }

  const digits = payment.cardNumber.replace(/\D/g, '');
  const lastFour = digits.slice(-4).padStart(4, '*');
  return `**** **** **** ${lastFour}`;
}

/**
 * Виконує платіж і повертає текстове підтвердження.
 * Гілка default гарантує вичерпну перевірку всіх варіантів PaymentDetails.
 */
export function processPayment(
  payment: PaymentDetails,
  amount: number,
): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Сума платежу має бути додатним числом');
  }

  switch (payment.type) {
    case 'card':
      return `Успішно списано ${formatUah(amount)} з картки платника ${payment.cardHolder}.`;

    case 'cash': {
      const change = payment.cashAmountToPay - amount;

      if (change < 0) {
        throw new Error(
          `Недостатньо готівки: потрібно ${formatUah(amount)}, отримано ${formatUah(payment.cashAmountToPay)}.`,
        );
      }

      return change > 0
        ? `Готівку прийнято. Підготовлено решту ${formatUah(change)} (отримано ${formatUah(payment.cashAmountToPay)}).`
        : `Готівку прийнято точною сумою ${formatUah(amount)}.`;
    }

    case 'online_service':
      return `Успішна авторизація через ${payment.serviceName} (ref: ${payment.transactionRef}). Списано ${formatUah(amount)}.`;

    default: {
      const _exhaustiveCheck: never = payment;
      throw new Error(
        `Невідомий спосіб оплати: ${String(_exhaustiveCheck)}`,
      );
    }
  }
}
