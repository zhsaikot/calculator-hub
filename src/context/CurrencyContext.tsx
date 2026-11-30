import React, { createContext, useContext, useEffect, useState } from 'react';

export type CurrencyCode =
  | 'USD'
  | 'BDT'
  | 'EUR'
  | 'GBP'
  | 'INR'
  | 'SAR'
  | 'AED'
  | 'CAD'
  | 'AUD'
  | 'JPY'
  | 'MYR'
  | 'SGD';

export interface CurrencyOption {
  code: CurrencyCode;
  symbol: string;
  name: string;
}

export const SUPPORTED_CURRENCIES: CurrencyOption[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'SAR', symbol: '﷼', name: 'Saudi Riyal' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar' },
];

interface CurrencyContextType {
  currency: CurrencyOption;
  currencies: CurrencyOption[];
  setCurrencyCode: (code: CurrencyCode) => void;
  setCurrencyBySymbol: (symbol: string) => void;
  formatMoney: (amount: number) => string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

const STORAGE_KEY = 'calchub_currency';

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currencyCode, setCurrencyCodeState] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as CurrencyCode | null;
      if (saved && SUPPORTED_CURRENCIES.some(c => c.code === saved)) {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'USD';
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, currencyCode);
    } catch {
      // Ignore storage errors
    }
  }, [currencyCode]);

  const currency =
    SUPPORTED_CURRENCIES.find(c => c.code === currencyCode) || SUPPORTED_CURRENCIES[0];

  const setCurrencyCode = (code: CurrencyCode) => {
    if (SUPPORTED_CURRENCIES.some(c => c.code === code)) {
      setCurrencyCodeState(code);
    }
  };

  const setCurrencyBySymbol = (symbol: string) => {
    const found = SUPPORTED_CURRENCIES.find(c => c.symbol === symbol);
    if (found) {
      setCurrencyCodeState(found.code);
    }
  };

  const formatMoney = (amount: number) => `${currency.symbol}${amount.toLocaleString()}`;

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        currencies: SUPPORTED_CURRENCIES,
        setCurrencyCode,
        setCurrencyBySymbol,
        formatMoney,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error('useCurrency must be used within CurrencyProvider');
  return context;
};
