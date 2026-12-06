export type SourceType =
  | 'official'          // 1. 官方资料
  | 'user_provided'     // 2. 用户提供资料
  | 'third_party'       // 3. 第三方公开资料
  | 'historical_test'   // 4. 历史测试记录
  | 'independent_test'  // 5. 本站独立测试
  | 'unverified';       // 6. 待核实信息

export type EvidenceStatus = 'verified' | 'partially_verified' | 'historical' | 'unverified' | 'draft';

export interface SourceRecord {
  sourceName: string;
  sourceUrl: string;
  sourceType: SourceType;
  collectedAt: string;
  verifiedAt: string | null;
  dataPeriod: string;
  evidenceStatus: EvidenceStatus;
  notes: string;
}

export interface BrandPlan {
  planName: string;
  billingCycle: 'monthly' | 'quarterly' | 'semiannual' | 'annual' | 'one_time';
  priceCny: number | null;
  trafficGb: number | null;
  trafficLabel?: string;
  trafficCycle: string;
  deviceLimit: string;
  speedLimit: string;
  rateMultiplierNote: string;
  isFeatured?: boolean;
  notes: string;
}

export interface PerformanceRecord {
  testStatus: 'not_tested' | 'historical' | 'verified';
  testDate: string | null;
  testEnvironment: string;
  peakHourStability: string;
  medianLatencyMs: number | null;
  packetLossRate: string;
  limitations: string;
  summary: string;
}

export interface AirportBrand {
  brandId: string;
  brandName: string;
  slug: string;
  aliases: string[];
  description: string;
  brandPosition: string;
  rankingReason: string;
  commercialPriority: number | null;
  isSponsored: boolean;
  couponCode: string;
  featuredPlanNote: string;
  reviewUrl: string;
  plans: BrandPlan[];
  monthlyPrice: number | null;
  annualPrice: number | null;
  traffic: string;
  trafficCycle: string;
  routes: string[];
  protocols: string[];
  nodeRegions: string[];
  platforms: string[];
  ipTypes: string[];
  streamingSupport: string[];
  aiCompatibility: string[];
  performance: PerformanceRecord;
  affiliateUrl: string;
  officialWebsite: string;
  sourceRecords: SourceRecord[];
  verificationStatus: 'published' | 'draft' | 'pending_verification';
  lastUpdated: string;
}

export const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  official: '官方资料',
  user_provided: '用户提供资料',
  third_party: '第三方公开资料',
  historical_test: '历史测试记录',
  independent_test: '本站独立测试',
  unverified: '待核实信息',
};

export const VERIFICATION_STATUS_LABELS: Record<AirportBrand['verificationStatus'], string> = {
  published: '已收录公开',
  draft: '待配置草稿 (Draft)',
  pending_verification: '待核实',
};
