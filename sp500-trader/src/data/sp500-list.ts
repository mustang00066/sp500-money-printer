/**
 * S&P 500 Companies List
 * Categorized by sector for sector rotation analysis
 */

export interface SP500Stock {
  symbol: string;
  name: string;
  sector: string;
  industry: string;
  marketCap?: number;
  avgVolume?: number;
  beta?: number;
}

export const SP500_SECTORS = [
  'Technology',
  'Healthcare',
  'Financials',
  'Consumer Discretionary',
  'Communication Services',
  'Industrials',
  'Consumer Staples',
  'Energy',
  'Utilities',
  'Real Estate',
  'Materials',
] as const;

export type Sector = typeof SP500_SECTORS[number];

// Top S&P 500 stocks by market cap and liquidity
// These are the most tradeable for day trading
export const SP500_STOCKS: SP500Stock[] = [
  // Technology - Best for day trading due to volatility
  { symbol: 'AAPL', name: 'Apple Inc.', sector: 'Technology', industry: 'Consumer Electronics' },
  { symbol: 'MSFT', name: 'Microsoft Corporation', sector: 'Technology', industry: 'Software' },
  { symbol: 'NVDA', name: 'NVIDIA Corporation', sector: 'Technology', industry: 'Semiconductors' },
  { symbol: 'GOOGL', name: 'Alphabet Inc. Class A', sector: 'Communication Services', industry: 'Internet' },
  { symbol: 'GOOG', name: 'Alphabet Inc. Class C', sector: 'Communication Services', industry: 'Internet' },
  { symbol: 'META', name: 'Meta Platforms Inc.', sector: 'Communication Services', industry: 'Social Media' },
  { symbol: 'AVGO', name: 'Broadcom Inc.', sector: 'Technology', industry: 'Semiconductors' },
  { symbol: 'TSLA', name: 'Tesla Inc.', sector: 'Consumer Discretionary', industry: 'Auto Manufacturing' },
  { symbol: 'AMD', name: 'Advanced Micro Devices', sector: 'Technology', industry: 'Semiconductors' },
  { symbol: 'CRM', name: 'Salesforce Inc.', sector: 'Technology', industry: 'Software' },
  { symbol: 'ADBE', name: 'Adobe Inc.', sector: 'Technology', industry: 'Software' },
  { symbol: 'ORCL', name: 'Oracle Corporation', sector: 'Technology', industry: 'Software' },
  { symbol: 'INTC', name: 'Intel Corporation', sector: 'Technology', industry: 'Semiconductors' },
  { symbol: 'QCOM', name: 'Qualcomm Inc.', sector: 'Technology', industry: 'Semiconductors' },
  { symbol: 'IBM', name: 'IBM Corporation', sector: 'Technology', industry: 'IT Services' },
  { symbol: 'NOW', name: 'ServiceNow Inc.', sector: 'Technology', industry: 'Software' },
  { symbol: 'INTU', name: 'Intuit Inc.', sector: 'Technology', industry: 'Software' },
  { symbol: 'MU', name: 'Micron Technology', sector: 'Technology', industry: 'Semiconductors' },
  { symbol: 'AMAT', name: 'Applied Materials', sector: 'Technology', industry: 'Semiconductor Equipment' },
  { symbol: 'LRCX', name: 'Lam Research', sector: 'Technology', industry: 'Semiconductor Equipment' },
  { symbol: 'SNPS', name: 'Synopsys Inc.', sector: 'Technology', industry: 'Software' },
  { symbol: 'CDNS', name: 'Cadence Design Systems', sector: 'Technology', industry: 'Software' },
  { symbol: 'KLAC', name: 'KLA Corporation', sector: 'Technology', industry: 'Semiconductor Equipment' },
  { symbol: 'MRVL', name: 'Marvell Technology', sector: 'Technology', industry: 'Semiconductors' },
  { symbol: 'FTNT', name: 'Fortinet Inc.', sector: 'Technology', industry: 'Cybersecurity' },

  // Healthcare - Good volatility on FDA news
  { symbol: 'LLY', name: 'Eli Lilly and Company', sector: 'Healthcare', industry: 'Pharmaceuticals' },
  { symbol: 'UNH', name: 'UnitedHealth Group', sector: 'Healthcare', industry: 'Healthcare Plans' },
  { symbol: 'JNJ', name: 'Johnson & Johnson', sector: 'Healthcare', industry: 'Pharmaceuticals' },
  { symbol: 'MRK', name: 'Merck & Co.', sector: 'Healthcare', industry: 'Pharmaceuticals' },
  { symbol: 'ABBV', name: 'AbbVie Inc.', sector: 'Healthcare', industry: 'Pharmaceuticals' },
  { symbol: 'PFE', name: 'Pfizer Inc.', sector: 'Healthcare', industry: 'Pharmaceuticals' },
  { symbol: 'TMO', name: 'Thermo Fisher Scientific', sector: 'Healthcare', industry: 'Life Sciences' },
  { symbol: 'ABT', name: 'Abbott Laboratories', sector: 'Healthcare', industry: 'Medical Devices' },
  { symbol: 'DHR', name: 'Danaher Corporation', sector: 'Healthcare', industry: 'Diagnostics' },
  { symbol: 'AMGN', name: 'Amgen Inc.', sector: 'Healthcare', industry: 'Biotechnology' },
  { symbol: 'BMY', name: 'Bristol-Myers Squibb', sector: 'Healthcare', industry: 'Pharmaceuticals' },
  { symbol: 'ISRG', name: 'Intuitive Surgical', sector: 'Healthcare', industry: 'Medical Devices' },
  { symbol: 'GILD', name: 'Gilead Sciences', sector: 'Healthcare', industry: 'Biotechnology' },
  { symbol: 'VRTX', name: 'Vertex Pharmaceuticals', sector: 'Healthcare', industry: 'Biotechnology' },
  { symbol: 'REGN', name: 'Regeneron Pharmaceuticals', sector: 'Healthcare', industry: 'Biotechnology' },

  // Financials
  { symbol: 'BRK.B', name: 'Berkshire Hathaway Class B', sector: 'Financials', industry: 'Diversified' },
  { symbol: 'JPM', name: 'JPMorgan Chase & Co.', sector: 'Financials', industry: 'Banks' },
  { symbol: 'V', name: 'Visa Inc.', sector: 'Financials', industry: 'Payments' },
  { symbol: 'MA', name: 'Mastercard Inc.', sector: 'Financials', industry: 'Payments' },
  { symbol: 'BAC', name: 'Bank of America', sector: 'Financials', industry: 'Banks' },
  { symbol: 'WFC', name: 'Wells Fargo & Company', sector: 'Financials', industry: 'Banks' },
  { symbol: 'GS', name: 'Goldman Sachs Group', sector: 'Financials', industry: 'Investment Banking' },
  { symbol: 'MS', name: 'Morgan Stanley', sector: 'Financials', industry: 'Investment Banking' },
  { symbol: 'SPGI', name: 'S&P Global Inc.', sector: 'Financials', industry: 'Financial Data' },
  { symbol: 'BLK', name: 'BlackRock Inc.', sector: 'Financials', industry: 'Asset Management' },
  { symbol: 'AXP', name: 'American Express', sector: 'Financials', industry: 'Credit Services' },
  { symbol: 'C', name: 'Citigroup Inc.', sector: 'Financials', industry: 'Banks' },
  { symbol: 'SCHW', name: 'Charles Schwab', sector: 'Financials', industry: 'Brokerage' },
  { symbol: 'CME', name: 'CME Group', sector: 'Financials', industry: 'Exchanges' },
  { symbol: 'ICE', name: 'Intercontinental Exchange', sector: 'Financials', industry: 'Exchanges' },

  // Consumer Discretionary
  { symbol: 'AMZN', name: 'Amazon.com Inc.', sector: 'Consumer Discretionary', industry: 'E-Commerce' },
  { symbol: 'HD', name: 'The Home Depot', sector: 'Consumer Discretionary', industry: 'Home Improvement' },
  { symbol: 'MCD', name: "McDonald's Corporation", sector: 'Consumer Discretionary', industry: 'Restaurants' },
  { symbol: 'NKE', name: 'Nike Inc.', sector: 'Consumer Discretionary', industry: 'Apparel' },
  { symbol: 'LOW', name: "Lowe's Companies", sector: 'Consumer Discretionary', industry: 'Home Improvement' },
  { symbol: 'SBUX', name: 'Starbucks Corporation', sector: 'Consumer Discretionary', industry: 'Restaurants' },
  { symbol: 'TJX', name: 'TJX Companies', sector: 'Consumer Discretionary', industry: 'Retail' },
  { symbol: 'BKNG', name: 'Booking Holdings', sector: 'Consumer Discretionary', industry: 'Travel' },
  { symbol: 'CMG', name: 'Chipotle Mexican Grill', sector: 'Consumer Discretionary', industry: 'Restaurants' },
  { symbol: 'ORLY', name: "O'Reilly Automotive", sector: 'Consumer Discretionary', industry: 'Auto Parts' },
  { symbol: 'MAR', name: 'Marriott International', sector: 'Consumer Discretionary', industry: 'Hotels' },
  { symbol: 'GM', name: 'General Motors', sector: 'Consumer Discretionary', industry: 'Auto Manufacturing' },
  { symbol: 'F', name: 'Ford Motor Company', sector: 'Consumer Discretionary', industry: 'Auto Manufacturing' },
  { symbol: 'ROST', name: 'Ross Stores', sector: 'Consumer Discretionary', industry: 'Retail' },
  { symbol: 'DHI', name: 'D.R. Horton', sector: 'Consumer Discretionary', industry: 'Homebuilding' },

  // Communication Services
  { symbol: 'NFLX', name: 'Netflix Inc.', sector: 'Communication Services', industry: 'Streaming' },
  { symbol: 'DIS', name: 'The Walt Disney Company', sector: 'Communication Services', industry: 'Entertainment' },
  { symbol: 'CMCSA', name: 'Comcast Corporation', sector: 'Communication Services', industry: 'Cable' },
  { symbol: 'VZ', name: 'Verizon Communications', sector: 'Communication Services', industry: 'Telecom' },
  { symbol: 'T', name: 'AT&T Inc.', sector: 'Communication Services', industry: 'Telecom' },
  { symbol: 'TMUS', name: 'T-Mobile US', sector: 'Communication Services', industry: 'Telecom' },
  { symbol: 'CHTR', name: 'Charter Communications', sector: 'Communication Services', industry: 'Cable' },
  { symbol: 'EA', name: 'Electronic Arts', sector: 'Communication Services', industry: 'Gaming' },
  { symbol: 'TTWO', name: 'Take-Two Interactive', sector: 'Communication Services', industry: 'Gaming' },
  { symbol: 'WBD', name: 'Warner Bros. Discovery', sector: 'Communication Services', industry: 'Entertainment' },

  // Industrials
  { symbol: 'GE', name: 'GE Aerospace', sector: 'Industrials', industry: 'Aerospace' },
  { symbol: 'CAT', name: 'Caterpillar Inc.', sector: 'Industrials', industry: 'Machinery' },
  { symbol: 'RTX', name: 'RTX Corporation', sector: 'Industrials', industry: 'Aerospace' },
  { symbol: 'HON', name: 'Honeywell International', sector: 'Industrials', industry: 'Conglomerate' },
  { symbol: 'UNP', name: 'Union Pacific', sector: 'Industrials', industry: 'Railroads' },
  { symbol: 'UPS', name: 'United Parcel Service', sector: 'Industrials', industry: 'Logistics' },
  { symbol: 'BA', name: 'Boeing Company', sector: 'Industrials', industry: 'Aerospace' },
  { symbol: 'DE', name: 'Deere & Company', sector: 'Industrials', industry: 'Machinery' },
  { symbol: 'LMT', name: 'Lockheed Martin', sector: 'Industrials', industry: 'Defense' },
  { symbol: 'ADP', name: 'Automatic Data Processing', sector: 'Industrials', industry: 'HR Services' },
  { symbol: 'MMM', name: '3M Company', sector: 'Industrials', industry: 'Conglomerate' },
  { symbol: 'FDX', name: 'FedEx Corporation', sector: 'Industrials', industry: 'Logistics' },
  { symbol: 'GD', name: 'General Dynamics', sector: 'Industrials', industry: 'Defense' },
  { symbol: 'NOC', name: 'Northrop Grumman', sector: 'Industrials', industry: 'Defense' },
  { symbol: 'CSX', name: 'CSX Corporation', sector: 'Industrials', industry: 'Railroads' },

  // Consumer Staples
  { symbol: 'PG', name: 'Procter & Gamble', sector: 'Consumer Staples', industry: 'Household Products' },
  { symbol: 'KO', name: 'Coca-Cola Company', sector: 'Consumer Staples', industry: 'Beverages' },
  { symbol: 'PEP', name: 'PepsiCo Inc.', sector: 'Consumer Staples', industry: 'Beverages' },
  { symbol: 'COST', name: 'Costco Wholesale', sector: 'Consumer Staples', industry: 'Retail' },
  { symbol: 'WMT', name: 'Walmart Inc.', sector: 'Consumer Staples', industry: 'Retail' },
  { symbol: 'PM', name: 'Philip Morris International', sector: 'Consumer Staples', industry: 'Tobacco' },
  { symbol: 'MO', name: 'Altria Group', sector: 'Consumer Staples', industry: 'Tobacco' },
  { symbol: 'MDLZ', name: 'Mondelez International', sector: 'Consumer Staples', industry: 'Food' },
  { symbol: 'CL', name: 'Colgate-Palmolive', sector: 'Consumer Staples', industry: 'Household Products' },
  { symbol: 'KMB', name: 'Kimberly-Clark', sector: 'Consumer Staples', industry: 'Household Products' },
  { symbol: 'GIS', name: 'General Mills', sector: 'Consumer Staples', industry: 'Food' },
  { symbol: 'KHC', name: 'Kraft Heinz Company', sector: 'Consumer Staples', industry: 'Food' },
  { symbol: 'SYY', name: 'Sysco Corporation', sector: 'Consumer Staples', industry: 'Food Distribution' },
  { symbol: 'TGT', name: 'Target Corporation', sector: 'Consumer Staples', industry: 'Retail' },
  { symbol: 'STZ', name: 'Constellation Brands', sector: 'Consumer Staples', industry: 'Beverages' },

  // Energy
  { symbol: 'XOM', name: 'Exxon Mobil', sector: 'Energy', industry: 'Oil & Gas' },
  { symbol: 'CVX', name: 'Chevron Corporation', sector: 'Energy', industry: 'Oil & Gas' },
  { symbol: 'COP', name: 'ConocoPhillips', sector: 'Energy', industry: 'Oil & Gas' },
  { symbol: 'EOG', name: 'EOG Resources', sector: 'Energy', industry: 'Oil & Gas' },
  { symbol: 'SLB', name: 'Schlumberger', sector: 'Energy', industry: 'Oil Services' },
  { symbol: 'MPC', name: 'Marathon Petroleum', sector: 'Energy', industry: 'Refining' },
  { symbol: 'PSX', name: 'Phillips 66', sector: 'Energy', industry: 'Refining' },
  { symbol: 'VLO', name: 'Valero Energy', sector: 'Energy', industry: 'Refining' },
  { symbol: 'OXY', name: 'Occidental Petroleum', sector: 'Energy', industry: 'Oil & Gas' },
  { symbol: 'HAL', name: 'Halliburton Company', sector: 'Energy', industry: 'Oil Services' },

  // Utilities
  { symbol: 'NEE', name: 'NextEra Energy', sector: 'Utilities', industry: 'Electric Utilities' },
  { symbol: 'DUK', name: 'Duke Energy', sector: 'Utilities', industry: 'Electric Utilities' },
  { symbol: 'SO', name: 'Southern Company', sector: 'Utilities', industry: 'Electric Utilities' },
  { symbol: 'D', name: 'Dominion Energy', sector: 'Utilities', industry: 'Electric Utilities' },
  { symbol: 'AEP', name: 'American Electric Power', sector: 'Utilities', industry: 'Electric Utilities' },
  { symbol: 'EXC', name: 'Exelon Corporation', sector: 'Utilities', industry: 'Electric Utilities' },
  { symbol: 'SRE', name: 'Sempra', sector: 'Utilities', industry: 'Multi-Utilities' },
  { symbol: 'XEL', name: 'Xcel Energy', sector: 'Utilities', industry: 'Electric Utilities' },
  { symbol: 'PCG', name: 'PG&E Corporation', sector: 'Utilities', industry: 'Electric Utilities' },
  { symbol: 'WEC', name: 'WEC Energy Group', sector: 'Utilities', industry: 'Electric Utilities' },

  // Real Estate
  { symbol: 'PLD', name: 'Prologis Inc.', sector: 'Real Estate', industry: 'Industrial REITs' },
  { symbol: 'AMT', name: 'American Tower', sector: 'Real Estate', industry: 'Telecom REITs' },
  { symbol: 'EQIX', name: 'Equinix Inc.', sector: 'Real Estate', industry: 'Data Center REITs' },
  { symbol: 'CCI', name: 'Crown Castle', sector: 'Real Estate', industry: 'Telecom REITs' },
  { symbol: 'PSA', name: 'Public Storage', sector: 'Real Estate', industry: 'Self-Storage REITs' },
  { symbol: 'SPG', name: 'Simon Property Group', sector: 'Real Estate', industry: 'Retail REITs' },
  { symbol: 'O', name: 'Realty Income', sector: 'Real Estate', industry: 'Retail REITs' },
  { symbol: 'DLR', name: 'Digital Realty Trust', sector: 'Real Estate', industry: 'Data Center REITs' },
  { symbol: 'WELL', name: 'Welltower Inc.', sector: 'Real Estate', industry: 'Healthcare REITs' },
  { symbol: 'AVB', name: 'AvalonBay Communities', sector: 'Real Estate', industry: 'Residential REITs' },

  // Materials
  { symbol: 'LIN', name: 'Linde plc', sector: 'Materials', industry: 'Industrial Gases' },
  { symbol: 'APD', name: 'Air Products and Chemicals', sector: 'Materials', industry: 'Industrial Gases' },
  { symbol: 'SHW', name: 'Sherwin-Williams', sector: 'Materials', industry: 'Specialty Chemicals' },
  { symbol: 'FCX', name: 'Freeport-McMoRan', sector: 'Materials', industry: 'Copper' },
  { symbol: 'ECL', name: 'Ecolab Inc.', sector: 'Materials', industry: 'Specialty Chemicals' },
  { symbol: 'NEM', name: 'Newmont Corporation', sector: 'Materials', industry: 'Gold' },
  { symbol: 'DOW', name: 'Dow Inc.', sector: 'Materials', industry: 'Chemicals' },
  { symbol: 'DD', name: 'DuPont de Nemours', sector: 'Materials', industry: 'Specialty Chemicals' },
  { symbol: 'NUE', name: 'Nucor Corporation', sector: 'Materials', industry: 'Steel' },
  { symbol: 'VMC', name: 'Vulcan Materials', sector: 'Materials', industry: 'Construction Materials' },
];

// High volatility stocks for day trading (sorted by typical daily range)
export const HIGH_VOLATILITY_STOCKS = [
  'TSLA', 'NVDA', 'AMD', 'META', 'NFLX', 'GOOGL', 'AMZN', 'AAPL', 'MSFT',
  'BA', 'CRM', 'BKNG', 'CMG', 'ISRG', 'MU', 'AVGO', 'NOW', 'ADBE', 'SQ',
];

// Most liquid stocks (highest average volume)
export const MOST_LIQUID_STOCKS = [
  'AAPL', 'TSLA', 'NVDA', 'AMD', 'F', 'BAC', 'AMZN', 'INTC', 'META', 'MSFT',
  'GOOGL', 'T', 'PFE', 'WFC', 'C', 'GM', 'JPM', 'CSCO', 'VZ', 'XOM',
];

// Get stocks by sector
export function getStocksBySector(sector: Sector): SP500Stock[] {
  return SP500_STOCKS.filter(stock => stock.sector === sector);
}

// Get all symbols
export function getAllSymbols(): string[] {
  return SP500_STOCKS.map(stock => stock.symbol);
}

// Get stock info by symbol
export function getStockInfo(symbol: string): SP500Stock | undefined {
  return SP500_STOCKS.find(stock => stock.symbol === symbol);
}
