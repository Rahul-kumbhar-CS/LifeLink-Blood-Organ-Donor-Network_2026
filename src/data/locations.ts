export interface DistrictLocation {
  name: string;
  lat: number;
  lng: number;
  taluks: string[];
}

export interface StateLocation {
  name: string;
  districts: DistrictLocation[];
}

export const INDIA_LOCATIONS: StateLocation[] = [
  {
    name: 'Karnataka',
    districts: [
      { name: 'Bengaluru Rural', lat: 13.2846, lng: 77.6078, taluks: ['Devanahalli', 'Doddaballapura', 'Hosakote', 'Nelamangala'] },
      { name: 'Bengaluru Urban', lat: 12.9716, lng: 77.5946, taluks: ['Anekal', 'Bengaluru East', 'Bengaluru North', 'Bengaluru South', 'Yelahanka'] },
      { name: 'Mysuru', lat: 12.2958, lng: 76.6394, taluks: ['Hunsur', 'Krishnarajanagara', 'Nanjangud', 'Periyapatna', 'T. Narasipura'] },
      { name: 'Mandya', lat: 12.5218, lng: 76.8951, taluks: ['Krishnarajapet', 'Maddur', 'Malavalli', 'Nagamangala', 'Pandavapura', 'Srirangapatna'] },
      { name: 'Tumakuru', lat: 13.3379, lng: 77.1173, taluks: ['Chikkanayakanahalli', 'Gubbi', 'Koratagere', 'Kunigal', 'Madhugiri', 'Sira', 'Tiptur'] },
      { name: 'Hassan', lat: 13.0072, lng: 76.0962, taluks: ['Alur', 'Arkalgud', 'Arsikere', 'Belur', 'Channarayapatna', 'Holenarasipura', 'Sakleshpur'] },
      { name: 'Dakshina Kannada', lat: 12.9141, lng: 74.856, taluks: ['Bantwal', 'Belthangady', 'Mangaluru', 'Puttur', 'Sullia'] },
      { name: 'Udupi', lat: 13.3409, lng: 74.7421, taluks: ['Brahmavar', 'Byndoor', 'Karkala', 'Kundapura', 'Udupi'] },
      { name: 'Belagavi', lat: 15.8497, lng: 74.4977, taluks: ['Athani', 'Bailhongal', 'Chikkodi', 'Gokak', 'Khanapur', 'Ramdurg', 'Saundatti'] },
      { name: 'Dharwad', lat: 15.4589, lng: 75.0078, taluks: ['Hubballi', 'Kalghatgi', 'Kundgol', 'Navalgund'] },
      { name: 'Kalaburagi', lat: 17.3297, lng: 76.8343, taluks: ['Afzalpur', 'Aland', 'Chincholi', 'Chittapur', 'Jevargi', 'Sedam'] },
      { name: 'Ballari', lat: 15.1394, lng: 76.9214, taluks: ['Ballari', 'Kurugodu', 'Sandur', 'Siruguppa'] },
      { name: 'Shivamogga', lat: 13.9299, lng: 75.5681, taluks: ['Bhadravati', 'Hosanagara', 'Sagara', 'Shikaripura', 'Soraba', 'Thirthahalli'] },
      { name: 'Kolar', lat: 13.1367, lng: 78.1292, taluks: ['Bangarapet', 'Kolar', 'Malur', 'Mulbagal', 'Srinivaspur'] },
      { name: 'Ramanagara', lat: 12.715, lng: 77.2813, taluks: ['Channapatna', 'Harohalli', 'Kanakapura', 'Magadi', 'Ramanagara'] },
      { name: 'Chikkamagaluru', lat: 13.3161, lng: 75.772, taluks: ['Ajjampura', 'Kadur', 'Koppa', 'Mudigere', 'Sringeri', 'Tarikere'] },
    ],
  },
  {
    name: 'Maharashtra',
    districts: [
      { name: 'Pune', lat: 18.5204, lng: 73.8567, taluks: ['Baramati', 'Bhor', 'Indapur', 'Junnar', 'Maval', 'Shirur'] },
      { name: 'Kolhapur', lat: 16.705, lng: 74.2433, taluks: ['Ajra', 'Gadhinglaj', 'Karveer', 'Panhala', 'Shirol'] },
      { name: 'Satara', lat: 17.6805, lng: 74.0183, taluks: ['Karad', 'Mahabaleshwar', 'Phaltan', 'Wai'] },
      { name: 'Nagpur', lat: 21.1458, lng: 79.0882, taluks: ['Hingna', 'Kamptee', 'Ramtek', 'Umred'] },
    ],
  },
  {
    name: 'Tamil Nadu',
    districts: [
      { name: 'Coimbatore', lat: 11.0168, lng: 76.9558, taluks: ['Mettupalayam', 'Pollachi', 'Sulur', 'Valparai'] },
      { name: 'Krishnagiri', lat: 12.5186, lng: 78.2137, taluks: ['Denkanikottai', 'Hosur', 'Krishnagiri', 'Pochampalli'] },
      { name: 'Madurai', lat: 9.9252, lng: 78.1198, taluks: ['Melur', 'Thirumangalam', 'Usilampatti', 'Vadipatti'] },
    ],
  },
  {
    name: 'Kerala',
    districts: [
      { name: 'Wayanad', lat: 11.6854, lng: 76.132, taluks: ['Mananthavady', 'Sulthan Bathery', 'Vythiri'] },
      { name: 'Kasaragod', lat: 12.4996, lng: 74.9869, taluks: ['Hosdurg', 'Kasaragod', 'Manjeshwaram', 'Vellarikundu'] },
      { name: 'Ernakulam', lat: 9.9816, lng: 76.2999, taluks: ['Aluva', 'Kochi', 'Muvattupuzha', 'Paravur'] },
    ],
  },
  {
    name: 'Andhra Pradesh',
    districts: [
      { name: 'Anantapur', lat: 14.6819, lng: 77.6006, taluks: ['Dharmavaram', 'Guntakal', 'Hindupur', 'Kadiri'] },
      { name: 'Chittoor', lat: 13.2172, lng: 79.1003, taluks: ['Kuppam', 'Madanapalle', 'Palamaner', 'Tirupati'] },
    ],
  },
  {
    name: 'Telangana',
    districts: [
      { name: 'Hyderabad', lat: 17.385, lng: 78.4867, taluks: ['Charminar', 'Golconda', 'Secunderabad'] },
      { name: 'Nalgonda', lat: 17.0575, lng: 79.2671, taluks: ['Devarakonda', 'Miryalaguda', 'Nalgonda'] },
    ],
  },
];

export function getDistrictCoordinates(stateName: string, districtName: string): { lat: number; lng: number } | null {
  const st = INDIA_LOCATIONS.find((s) => s.name.toLowerCase() === stateName.toLowerCase());
  const dist = st?.districts.find((d) => d.name.toLowerCase() === districtName.toLowerCase());
  if (dist) return { lat: dist.lat, lng: dist.lng };
  for (const stateItem of INDIA_LOCATIONS) {
    const match = stateItem.districts.find((d) => d.name.toLowerCase() === districtName.toLowerCase());
    if (match) return { lat: match.lat, lng: match.lng };
  }
  return null;
}

export const SAMPLE_COMMUNITY_STORIES = [
  {
    id: 'story-1',
    name: 'Ramesh Gowda',
    role: 'Gram Panchayat Member, Maddur Taluk',
    before: 'During emergencies in nearby villages, families spent hours calling personal contacts to locate rare blood groups.',
    outcome: 'By keeping an updated local volunteer directory with verified privacy controls, families can coordinate directly with licensed district blood banks.',
  },
  {
    id: 'story-2',
    name: 'Dr. Kavitha Rao',
    role: 'Community Health Officer, Primary Health Centre',
    before: 'Rural citizens often lacked clear information on donor eligibility intervals and official organ donation procedures.',
    outcome: 'Bilingual English and Kannada guidance helps residents check basic eligibility and access the official Government NOTTO portal without confusion.',
  },
];
