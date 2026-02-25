export interface Product {
  id: string;
  name: string;
  category: string;
  brand: string;
  price: number;
  rating: number;
  tags: string[];
  stock: number;
}

export interface RankedProduct extends Product {
  score: number;
  scoreBreakdown: {
    keywordMatchCount: number;
    ratingScore: number;
    priceProximityScore: number;
    totalScore: number;
    explanation: string;
  };
}
