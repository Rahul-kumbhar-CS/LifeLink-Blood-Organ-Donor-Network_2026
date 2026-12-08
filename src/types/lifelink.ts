export type Language = 'en' | 'kn';

export type PageRoute =
  | 'home'
  | 'find-blood'
  | 'become-donor'
  | 'emergency'
  | 'organ-donation'
  | 'hospital-portal'
  | 'hospital-register'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'auth'
  | 'dashboard'
  | 'admin';

export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export const ALL_BLOOD_GROUPS: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: 'user' | 'donor' | 'admin';
  preferred_language: Language;
  state: string | null;
  district: string | null;
  village_city: string | null;
  created_at: string;
}

export interface PublicDonorCard {
  id: string;
  display_name: string;
  blood_group: BloodGroup;
  state: string;
  district: string;
  village_city: string;
  latitude: number | null;
  longitude: number | null;
  is_available: boolean;
  whatsapp_consent: boolean;
  verification_status: 'pending' | 'approved' | 'rejected' | 'suspended';
  last_donated_at: string | null;
  created_at: string;
}

export interface OwnDonorProfile extends PublicDonorCard {
  user_id: string;
  full_name: string;
  age: number;
  gender: string | null;
  mobile_number: string;
  email: string;
  phone_share_consent: boolean;
  data_consent: boolean;
  is_reported: boolean;
  report_reason: string | null;
}

export interface DonorResponseRecord {
  id: string;
  request_id: string;
  donor_id: string;
  responder_user_id: string;
  message: string | null;
  consent_to_share_contact: boolean;
  status: 'pledged' | 'connected' | 'completed' | 'declined';
  created_at: string;
}

export interface BloodRequestRecord {
  id: string;
  requester_user_id: string | null;
  patient_name: string;
  required_blood_group: BloodGroup;
  units_requested: number;
  hospital_name: string;
  hospital_location: string;
  state: string;
  district: string;
  village_city: string | null;
  required_date: string;
  emergency_priority: 'critical' | 'urgent' | 'normal';
  contact_person_name: string;
  contact_number: string;
  contact_masked?: boolean;
  additional_info: string | null;
  status: 'active' | 'fulfilled' | 'closed' | 'expired';
  is_reported?: boolean;
  report_reason?: string | null;
  created_at: string;
  response_count?: number;
  has_responded?: boolean;
  is_owner?: boolean;
  responses?: DonorResponseRecord[];
}

export interface PlatformStats {
  registeredDonors: number;
  activeDonors: number;
  totalRequests: number;
  activeRequests: number;
  fulfilledRequests: number;
  successfulConnections: number;
  organInterests: number;
  bloodGroupCounts: Record<BloodGroup, number>;
}

export interface IncomingContactRequest {
  id: string;
  donor_id: string;
  requester_user_id: string;
  requester_name: string;
  requester_email: string | null;
  requester_phone: string | null;
  subject: string | null;
  message: string;
  donor_approved: boolean;
  status: 'pending' | 'approved' | 'declined' | 'resolved';
  created_at: string;
}

export interface OutgoingContactRequest {
  id: string;
  donor_id: string;
  subject: string | null;
  message: string;
  donor_approved: boolean;
  status: 'pending' | 'approved' | 'declined' | 'resolved';
  created_at: string;
  donor_display_name: string;
  donor_blood_group: string;
  donor_location: string;
  phone_share_consent: boolean;
  whatsapp_consent: boolean;
  has_valid_phone: boolean;
  can_call: boolean;
  revealed_phone: string | null;
  whatsapp_link: string | null;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export type HospitalType =
  | 'government'
  | 'private'
  | 'trust_ngo'
  | 'blood_bank'
  | 'medical_college'
  | 'phc_chc';

export type HospitalVerificationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface HospitalRecord {
  id: string;
  created_by: string;
  hospital_name: string;
  registration_number: string;
  hospital_type: HospitalType;
  address: string;
  city: string;
  district: string;
  state: string;
  pin_code: string;
  official_email: string;
  contact_number: string;
  authorized_rep_name: string;
  authorized_rep_designation: string;
  verification_status: HospitalVerificationStatus;
  can_publish_inventory: boolean;
  verification_notes: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface HospitalStaffRecord {
  id: string;
  hospital_id: string;
  user_id: string;
  full_name: string;
  designation: string;
  staff_role: 'hospital_admin' | 'blood_bank_officer' | 'coordinator';
  is_active: boolean;
  created_at: string;
}

export interface PublicVerifiedHospital {
  id: string;
  hospital_name: string;
  hospital_type: HospitalType;
  city: string;
  district: string;
  state: string;
  verification_status: 'approved';
  can_publish_inventory: boolean;
  created_at: string;
}

export interface HospitalInventorySummaryItem {
  blood_group: BloodGroup;
  units_available: number | null;
  status: 'locked' | 'not_configured';
}

export interface HospitalNotification {
  id: string;
  severity: 'info' | 'warning' | 'success' | 'critical';
  title: string;
  message: string;
  created_at: string;
}

