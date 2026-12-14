export type TravelerType = "SOLO" | "COUPLE" | "FAMILY" | "FRIENDS" | "BUSINESS";

export interface Review {
  id: number;
  authorDisplayName: string;
  authorCountry: string | null;
  travelerType: TravelerType;
  travelerTypeDisplayName: string;
  roomTypeName: string | null;
  stayedOn: string;
  overallRating: number;
  title: string;
  content: string;
}

export interface ReviewCategoryScore {
  code: string;
  label: string;
  score: number;
}

export interface ReviewRatingBucket {
  label: string;
  minimumRating: number;
  count: number;
  percentage: number;
}

export interface ReviewSummary {
  averageRating: number;
  reviewCount: number;
  categoryScores: ReviewCategoryScore[];
  ratingDistribution: ReviewRatingBucket[];
}
