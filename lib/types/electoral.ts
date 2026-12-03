export type WardZone = "Zone A" | "Zone B" | "Zone C" | "Zone D";

export interface WardRecord {
  id: number;
  wardNo?: string;
  code: string;
  name: string;
  zone: WardZone;
  verifiedRoll: number;
  pendingBloAudit: number;
  totalElectors: number;
  boothsCount: number;
  amfCompliantBooths: number;
  gisMapped: boolean;
  slaCompliance: number;
  eroOfficer: string;
}

export interface AgeCohort {
  id: string;
  label: string;
  sublabel: string;
  count: number;
  percentage: number;
  barColor: string;
}

export interface VoterDistributionSegment {
  id: "loyal" | "opposition" | "neutral" | "others";
  label: string;
  percentage: number;
  color: string;
  labelColor: string;
  pillBg: string;
  pillText: string;
}

export type VoterCategory = "Loyal" | "Opposition" | "Neutral" | "Others";

export interface DeceasedRecordInfo {
  reportedDate: string;
  form7Ref: string;
  verifiedByBlo: string;
  remarks: string;
}

export interface VoterRecord {
  id: string;
  epicNo: string;
  fullName: string;
  relativeName: string;
  age: number;
  gender: "M" | "F" | "O";
  wardId: number;
  wardName: string;
  boothNo: string;
  boothName: string;
  status: "Verified" | "Pending BLO Audit" | "Form-8 Revision";
  voterCategory: VoterCategory;
  isDeceased?: boolean;
  deceasedInfo?: DeceasedRecordInfo;
  lastUpdated: string;
}

export interface PollingBooth {
  id: string;
  boothNo: string;
  name: string;
  wardId: number;
  wardName: string;
  zone: WardZone;
  electorCount: number;
  amfCompliant: boolean;
  rampAvailable: boolean;
  bloName: string;
  bloPhone: string;
  status: "Ready" | "Inspection Due";
}

export interface OperatorRecord {
  id: string;
  name: string;
  role: "ERO" | "AERO" | "BLO Supervisor" | "Data Operator";
  zone: WardZone;
  assignedWards: string;
  pendingQueue: number;
  slaRate: number;
  nodeStatus: "Online" | "Syncing" | "Offline";
}

export interface Form6Submission {
  fullName: string;
  relativeName: string;
  age: number;
  gender: "M" | "F" | "O";
  wardId: number;
  address: string;
  mobile: string;
}

export interface WardAssignment {
  id: string;
  userName: string;
  userRole: string;
  wardId: number;
  wardLabel: string;
  boothRange: string;
  assignedOn: string;
  status: "Active" | "Pending";
}

export interface BoothAssignment {
  id: string;
  userName: string;
  userRole: string;
  boothNo: string;
  stationName: string;
  wardLabel: string;
  assignedOn: string;
  status: "Active" | "Inspection Due";
}
